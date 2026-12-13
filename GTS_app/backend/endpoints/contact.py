from flask import Blueprint, jsonify, request

from services.mailer import send_contact_email

contact_bp = Blueprint("contact", __name__)


@contact_bp.route("/api/contact", methods=["POST"])
def submit_contact_form():
    """Handles landing-page contact form submissions via the backend SMTP mailer."""
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip()
    subject = (data.get("subject") or "").strip()
    message = (data.get("message") or "").strip()

    if not email or not subject or not message:
        return jsonify({"error": "Missing required fields"}), 400

    if "@" not in email or len(email) > 254:
        return jsonify({"error": "Invalid email address"}), 400

    if len(subject) > 200 or len(message) > 5000:
        return jsonify({"error": "Input exceeds maximum allowed length"}), 400

    ok, err = send_contact_email(email, subject, message)
    if not ok:
        return jsonify({"error": err or "Internal Server Error"}), 500

    return jsonify({"success": True}), 200
