"""
Lightweight geocoding via OpenStreetMap Nominatim.

- Best-effort only: every failure returns None, callers must cope with missing coords.
- Respects the Nominatim usage policy: identifying User-Agent, low volume, short timeouts.
  For production traffic set GEOCODER_URL to a self-hosted Nominatim / Photon instance.
"""
import os
import math
import requests

import sys


def log(msg):
    print(msg, file=sys.stderr, flush=True)

GEOCODER_URL = os.getenv("GEOCODER_URL", "https://nominatim.openstreetmap.org/search")
GEOCODER_USER_AGENT = os.getenv(
    "GEOCODER_USER_AGENT", "GameTableSync/1.0 (https://gametablesync.com)"
)
GEOCODER_TIMEOUT = float(os.getenv("GEOCODER_TIMEOUT", "4"))


def geocode_query(query: str, country_code: str | None = None) -> dict | None:
    """Resolves a free-text query (address, postal code, city) to {lat, lng, label}."""
    q = (query or "").strip()
    if not q:
        return None
    params = {"q": q, "format": "jsonv2", "limit": 1, "addressdetails": 0}
    if country_code:
        params["countrycodes"] = country_code.lower()[:2]
    try:
        resp = requests.get(
            GEOCODER_URL,
            params=params,
            headers={"User-Agent": GEOCODER_USER_AGENT, "Accept-Language": "de,en"},
            timeout=GEOCODER_TIMEOUT,
        )
        if resp.status_code != 200:
            log(f"WARN [Geocoding]: HTTP {resp.status_code} for '{q}'")
            return None
        results = resp.json() or []
        if not results:
            return None
        hit = results[0]
        return {
            "lat": float(hit["lat"]),
            "lng": float(hit["lon"]),
            "label": hit.get("display_name") or q,
        }
    except Exception as e:  # network errors, JSON errors, missing keys
        log(f"WARN [Geocoding]: lookup failed for '{q}': {e}")
        return None


def geocode_address(
    street: str | None,
    postal_code: str | None,
    city: str | None,
    country: str | None = "DE",
) -> tuple[float, float] | None:
    parts = [p.strip() for p in (street, postal_code, city) if p and p.strip()]
    if not parts:
        return None
    hit = geocode_query(", ".join(parts), country_code=country or None)
    if not hit and street:
        # Fall back to postal code + city if the street could not be resolved
        hit = geocode_query(
            ", ".join(p for p in (postal_code, city) if p), country_code=country or None
        )
    return (hit["lat"], hit["lng"]) if hit else None


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))
