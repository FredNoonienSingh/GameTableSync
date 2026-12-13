from datetime import datetime
from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from extensions import db, limiter
from models import (
    Announcement,
    Campaign,
    CommentEntityType,
    CommentSource,
    Event,
    Game,
    MirroredComment,
    Tournament,
    User,
    VALID_COMMENT_ENTITY_TYPES,
)
from services.discord import (
    mirror_comment_delete_job,
    mirror_comment_edit_job,
    mirror_comment_to_discord_job,
)
from services.queue import enqueue_job
from .utils import is_app_admin, is_banned_from_club, is_club_keymaster

comments_bp = Blueprint("comments", __name__)

_ENTITY_MODEL_MAP = {
    CommentEntityType.GAME.value: Game,
    CommentEntityType.ANNOUNCEMENT.value: Announcement,
    CommentEntityType.EVENT.value: Event,
    CommentEntityType.TOURNAMENT.value: Tournament,
    CommentEntityType.CAMPAIGN.value: Campaign,
}


def resolve_comment_entity(entity_type: str, entity_id: str):
    model = _ENTITY_MODEL_MAP.get(entity_type)
    if not model:
        return None
    return db.session.get(model, entity_id)


def _entity_discord_target(entity) -> tuple[str | None, str | None, str | None]:
    """Returns (club_id, discord_guild_id, discord_thread_id) for any commentable entity."""
    club = getattr(entity, "club", None)
    club_id = getattr(entity, "club_id", None)
    guild_id = str(club.discord_guild_id) if (club and club.discord_guild_id) else None
    thread_id = getattr(entity, "discord_thread_id", None)
    return club_id, guild_id, (str(thread_id) if thread_id else None)


def serialize_comment(c: MirroredComment) -> dict:
    author_name = (
        c.user.display_name
        if c.user
        else (c.external_author_name or "Discord User")
    )
    author_avatar = (
        c.user.avatar_url
        if (c.user and c.user.avatar_url)
        else c.external_author_avatar
    )
    return {
        "id": c.id,
        "entity_type": c.entity_type,
        "entity_id": c.entity_id,
        "user_id": c.user_id,
        "author_name": author_name,
        "author_avatar": author_avatar,
        "source": c.source,
        "content": c.content,
        "attachments": c.attachments or [],
        "discord_message_id": c.discord_message_id,
        "created_at": c.created_at.isoformat() if c.created_at else None,
        "edited_at": c.edited_at.isoformat() if c.edited_at else None,
    }


@comments_bp.route("/api/comments/<string:entity_type>/<string:entity_id>", methods=["GET"])
def list_entity_comments(entity_type: str, entity_id: str):
    if entity_type not in VALID_COMMENT_ENTITY_TYPES:
        return jsonify({"msg": "Ungültiger Kommentar-Typ."}), 400

    entity = resolve_comment_entity(entity_type, entity_id)
    if not entity:
        return jsonify({"msg": "Eintrag nicht gefunden."}), 404

    rows = (
        MirroredComment.query.filter(
            MirroredComment.entity_type == entity_type,
            MirroredComment.entity_id == entity_id,
            MirroredComment.deleted_at.is_(None),
        )
        .order_by(MirroredComment.created_at.asc())
        .limit(200)
        .all()
    )
    _, guild_id, thread_id = _entity_discord_target(entity)
    return jsonify({
        "comments": [serialize_comment(c) for c in rows],
        "discord_linked": bool(guild_id and thread_id),
        "discord_thread_id": thread_id,
    }), 200


@comments_bp.route("/api/comments/<string:entity_type>/<string:entity_id>", methods=["POST"])
@limiter.limit("20 per minute")
@jwt_required()
def create_entity_comment(entity_type: str, entity_id: str):
    if entity_type not in VALID_COMMENT_ENTITY_TYPES:
        return jsonify({"msg": "Ungültiger Kommentar-Typ."}), 400

    user_id = get_jwt_identity()
    user = db.session.get(User, user_id)
    if not user:
        return jsonify({"msg": "Benutzer nicht gefunden."}), 404

    entity = resolve_comment_entity(entity_type, entity_id)
    if not entity:
        return jsonify({"msg": "Eintrag nicht gefunden."}), 404

    club_id, guild_id, thread_id = _entity_discord_target(entity)
    if club_id and is_banned_from_club(user.id, club_id):
        return jsonify({"msg": "Du bist in diesem Club gesperrt."}), 403

    data = request.get_json(silent=True) or {}
    content = (data.get("content") or "").strip()
    if not content:
        return jsonify({"msg": "Kommentar darf nicht leer sein."}), 400
    if len(content) > 2000:
        return jsonify({"msg": "Kommentar darf maximal 2000 Zeichen lang sein."}), 400

    comment = MirroredComment(
        entity_type=entity_type,
        entity_id=entity_id,
        user_id=user.id,
        content=content,
        source=CommentSource.GTS.value,
        discord_channel_id=thread_id,
    )
    db.session.add(comment)
    db.session.commit()

    if guild_id and thread_id:
        enqueue_job(
            mirror_comment_to_discord_job,
            comment.id,
            guild_id,
            thread_id,
            content,
            user.display_name,
            user.avatar_url,
        )

    return jsonify({"comment": serialize_comment(comment)}), 201


@comments_bp.route("/api/comments/<string:comment_id>", methods=["PATCH"])
@jwt_required()
def edit_entity_comment(comment_id: str):
    user_id = get_jwt_identity()
    comment = db.session.get(MirroredComment, comment_id)
    if not comment or comment.deleted_at is not None:
        return jsonify({"msg": "Kommentar nicht gefunden."}), 404
    if comment.user_id != user_id:
        return jsonify({"msg": "Du kannst nur deine eigenen Kommentare bearbeiten."}), 403

    data = request.get_json(silent=True) or {}
    content = (data.get("content") or "").strip()
    if not content or len(content) > 2000:
        return jsonify({"msg": "Ungültiger Kommentartext."}), 400

    comment.content = content
    comment.edited_at = datetime.utcnow()
    db.session.commit()

    entity = resolve_comment_entity(comment.entity_type, comment.entity_id)
    if entity and comment.discord_message_id:
        _, guild_id, thread_id = _entity_discord_target(entity)
        if guild_id and thread_id:
            enqueue_job(
                mirror_comment_edit_job,
                guild_id,
                thread_id,
                comment.discord_message_id,
                content,
            )

    return jsonify({"comment": serialize_comment(comment)}), 200


@comments_bp.route("/api/comments/<string:comment_id>", methods=["DELETE"])
@jwt_required()
def delete_entity_comment(comment_id: str):
    user_id = get_jwt_identity()
    comment = db.session.get(MirroredComment, comment_id)
    if not comment or comment.deleted_at is not None:
        return jsonify({"msg": "Kommentar nicht gefunden."}), 404

    entity = resolve_comment_entity(comment.entity_type, comment.entity_id)
    club_id, guild_id, thread_id = _entity_discord_target(entity) if entity else (None, None, None)

    can_delete = (
        comment.user_id == user_id
        or is_app_admin(user_id)
        or (club_id is not None and is_club_keymaster(user_id, club_id))
    )
    if not can_delete:
        return jsonify({"msg": "Keine Berechtigung zum Löschen."}), 403

    comment.deleted_at = datetime.utcnow()
    db.session.commit()

    if guild_id and thread_id and comment.discord_message_id:
        enqueue_job(
            mirror_comment_delete_job,
            guild_id,
            thread_id,
            comment.discord_message_id,
        )

    return jsonify({"msg": "Kommentar gelöscht.", "deleted": True}), 200
