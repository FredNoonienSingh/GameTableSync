import os
import hashlib
import tempfile
import threading
import requests
import boto3
from botocore.client import Config
from botocore.exceptions import ClientError

# Matches S3_ENDPOINT in docker-compose.yaml (with S3_ENDPOINT_URL fallback)
S3_ENDPOINT = (
    os.environ.get("S3_ENDPOINT")
    or os.environ.get("S3_ENDPOINT_URL")
    or "http://seaweedfs:8333"
)
S3_ACCESS_KEY = (os.environ.get("S3_ACCESS_KEY") or "").strip()
S3_SECRET_KEY = (os.environ.get("S3_SECRET_KEY") or "").strip()
S3_BUCKET_NAME = os.environ.get("S3_BUCKET_NAME", "gts-media")
S3_REGION = os.environ.get("S3_REGION", "us-east-1")

# By default, serve via "/api/media" so it works automatically through Next.js rewrites and Nginx
S3_PUBLIC_URL = os.environ.get("S3_PUBLIC_URL", "/api/media").rstrip("/")

_s3_client = None
_s3_lock = threading.Lock()
_bucket_verified = False


def get_s3_client():
    """Returns a shared, connection-pooled boto3 S3 client for SeaweedFS."""
    global _s3_client
    if _s3_client is not None:
        return _s3_client

    access_key = (os.environ.get("S3_ACCESS_KEY") or S3_ACCESS_KEY or "").strip()
    secret_key = (os.environ.get("S3_SECRET_KEY") or S3_SECRET_KEY or "").strip()
    if not access_key or not secret_key:
        raise RuntimeError(
            "S3_ACCESS_KEY and S3_SECRET_KEY must be configured in .env before accessing SeaweedFS."
        )

    with _s3_lock:
        if _s3_client is None:
            _s3_client = boto3.client(
                "s3",
                endpoint_url=S3_ENDPOINT,
                aws_access_key_id=access_key,
                aws_secret_access_key=secret_key,
                region_name=S3_REGION,
                config=Config(
                    signature_version="s3v4",
                    s3={"addressing_style": "path"},
                    connect_timeout=5,
                    read_timeout=15,
                    max_pool_connections=32,
                ),
            )
    return _s3_client


def ensure_bucket_exists(s3_client=None) -> bool:
    """Ensures the 'gts-media' bucket exists in SeaweedFS (cached after first success)."""
    global _bucket_verified
    if _bucket_verified:
        return True

    client = s3_client or get_s3_client()
    try:
        client.head_bucket(Bucket=S3_BUCKET_NAME)
        _bucket_verified = True
        return True
    except ClientError:
        try:
            client.create_bucket(Bucket=S3_BUCKET_NAME)
            _bucket_verified = True
            return True
        except Exception as e:
            print(f"WARN [SeaweedFS S3]: Could not create bucket '{S3_BUCKET_NAME}': {e}")
            return False


def upload_bytes_to_s3(data: bytes, object_key: str, content_type: str = "image/png") -> str | None:
    """Uploads raw bytes to SeaweedFS S3 and returns the public browser URL."""
    client = get_s3_client()
    ensure_bucket_exists(client)
    clean_key = object_key.lstrip("/")
    try:
        client.put_object(
            Bucket=S3_BUCKET_NAME,
            Key=clean_key,
            Body=data,
            ContentType=content_type,
            CacheControl="public, max-age=31536000",
        )
        return f"{S3_PUBLIC_URL}/{clean_key}"
    except Exception as e:
        print(f"ERROR [SeaweedFS S3]: Failed to upload '{clean_key}': {e}")
        return None


def upload_stream_to_s3(
    file_stream,
    object_key: str,
    content_type: str = "image/png",
    max_bytes: int | None = None,
    chunk_size: int = 64 * 1024,
) -> tuple[str | None, str | None]:
    """
    Streams an uploaded file to SeaweedFS S3 using a spooled temp buffer (spills to disk
    above 1 MB so large uploads don't spike Gunicorn RAM) while enforcing `max_bytes`.

    Returns (s3_url, error_code) where error_code is None on success, "too_large" if
    max_bytes is exceeded, or "upload_failed" on S3 error.
    """
    client = get_s3_client()
    ensure_bucket_exists(client)
    clean_key = object_key.lstrip("/")

    total_read = 0
    with tempfile.SpooledTemporaryFile(max_size=1024 * 1024) as spooled:
        while True:
            chunk = file_stream.read(chunk_size)
            if not chunk:
                break
            total_read += len(chunk)
            if max_bytes is not None and total_read > max_bytes:
                return None, "too_large"
            spooled.write(chunk)

        spooled.seek(0)
        try:
            client.upload_fileobj(
                spooled,
                S3_BUCKET_NAME,
                clean_key,
                ExtraArgs={
                    "ContentType": content_type,
                    "CacheControl": "public, max-age=31536000",
                },
            )
            return f"{S3_PUBLIC_URL}/{clean_key}", None
        except Exception as e:
            print(f"ERROR [SeaweedFS S3]: Failed to stream upload '{clean_key}': {e}")
            return None, "upload_failed"


def get_object_from_s3(object_key: str) -> tuple[bytes | None, str | None]:
    """Fetches an object from SeaweedFS S3 into memory."""
    client = get_s3_client()
    clean_key = object_key.lstrip("/")
    try:
        resp = client.get_object(Bucket=S3_BUCKET_NAME, Key=clean_key)
        body = resp["Body"].read()
        content_type = resp.get("ContentType", "application/octet-stream")
        return body, content_type
    except Exception:
        return None, None


def stream_object_from_s3(
    object_key: str,
    chunk_size: int = 64 * 1024,
):
    """
    Streams an object from SeaweedFS S3 in chunks so `/api/media/<path>` doesn't
    buffer full images in Gunicorn RAM.
    Returns (generator, content_type, content_length) or (None, None, None).
    """
    client = get_s3_client()
    clean_key = object_key.lstrip("/")
    try:
        resp = client.get_object(Bucket=S3_BUCKET_NAME, Key=clean_key)
        body_stream = resp["Body"]
        content_type = resp.get("ContentType", "application/octet-stream")
        content_length = resp.get("ContentLength")

        def _generate():
            try:
                for chunk in body_stream.iter_chunks(chunk_size=chunk_size):
                    if chunk:
                        yield chunk
            finally:
                body_stream.close()

        return _generate(), content_type, content_length
    except Exception:
        return None, None, None


def mirror_remote_image_to_s3(source_url: str, key_prefix: str) -> str | None:
    """
    Downloads an external image (e.g., from Discord CDN) and stores it permanently in SeaweedFS.
    Falls back to the original source_url if SeaweedFS is temporarily unreachable.
    """
    if not source_url:
        return None

    try:
        resp = requests.get(source_url, timeout=8)
        if not resp.ok or not resp.content:
            return source_url

        content_type = resp.headers.get("Content-Type", "image/png").split(";")[0].strip()
        ext = "png"
        if "gif" in content_type or ".gif" in source_url:
            ext = "gif"
            content_type = "image/gif"
        elif "webp" in content_type or ".webp" in source_url:
            ext = "webp"
            content_type = "image/webp"
        elif "jpeg" in content_type or "jpg" in content_type:
            ext = "jpg"
            content_type = "image/jpeg"

        digest = hashlib.sha256(resp.content).hexdigest()[:12]
        object_key = f"{key_prefix.strip('/')}/{digest}.{ext}"

        s3_url = upload_bytes_to_s3(resp.content, object_key, content_type=content_type)
        return s3_url or source_url
    except Exception as e:
        print(f"WARN [SeaweedFS S3]: Mirroring failed for '{source_url}', falling back to CDN URL: {e}")
        return source_url
