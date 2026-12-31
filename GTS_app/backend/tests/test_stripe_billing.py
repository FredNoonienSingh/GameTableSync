"""Unit & PostgreSQL integration tests for live Stripe checkout, subscription
upgrades/add-ons, auto-renew toggles, and webhook lifecycle handlers.
"""

from datetime import datetime, timedelta
from unittest.mock import MagicMock, patch


def _auth(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def _register_and_login(client, username: str, email: str):
    client.post(
        "/api/register",
        json={"username": username, "email": email, "password": "StripeTest123!"},
    )
    res = client.post("/api/login", json={"email": email, "password": "StripeTest123!"})
    assert res.status_code == 200
    body = res.get_json()
    return body["access_token"], body["user"]["id"]


def _stripe_env() -> dict[str, str]:
    return {
        "STRIPE_MOCK_MODE": "false",
        "STRIPE_SECRET_KEY": "sk_test_fake_ci_key",
        "STRIPE_WEBHOOK_SECRET": "whsec_test_fake_ci_secret",
        "STRIPE_AUTOMATIC_TAX": "true",
        "STRIPE_PRICE_TIER_1_MONTHLY": "price_t1_mo",
        "STRIPE_PRICE_TIER_1_YEARLY": "price_t1_yr",
        "STRIPE_PRICE_TIER_2_MONTHLY": "price_t2_mo",
        "STRIPE_PRICE_TIER_2_YEARLY": "price_t2_yr",
        "STRIPE_PRICE_TIER_3_MONTHLY": "price_t3_mo",
        "STRIPE_PRICE_TIER_3_YEARLY": "price_t3_yr",
        "STRIPE_PRICE_TIER_4_MONTHLY": "price_t4_mo",
        "STRIPE_PRICE_TIER_4_YEARLY": "price_t4_yr",
        "STRIPE_PRICE_TIER_4_EXTRA_STORE_MONTHLY": "price_t4_extra_mo",
        "STRIPE_PRICE_TIER_4_EXTRA_STORE_YEARLY": "price_t4_extra_yr",
    }


def test_stripe_price_resolution_rejects_placeholders_and_respects_cycle(monkeypatch):
    from endpoints.club import (
        _resolve_stripe_price_id,
        _resolve_tier_and_cycle_from_price_id,
    )

    # Without env overrides, placeholder price_replace_me_* in tiers.json must resolve to None
    for k in _stripe_env():
        monkeypatch.delenv(k, raising=False)
    assert _resolve_stripe_price_id("tier_2", "monthly") is None
    assert _resolve_stripe_price_id("tier_4", "yearly", extra_store=True) is None

    # With env overrides, monthly & yearly resolve independently and reverse-map cleanly
    for k, v in _stripe_env().items():
        monkeypatch.setenv(k, v)
    assert _resolve_stripe_price_id("tier_2", "monthly") == "price_t2_mo"
    assert _resolve_stripe_price_id("tier_2", "yearly") == "price_t2_yr"
    assert _resolve_stripe_price_id("tier_4", "yearly", extra_store=True) == "price_t4_extra_yr"
    assert _resolve_tier_and_cycle_from_price_id("price_t3_yr") == ("tier_3", "yearly")
    assert _resolve_tier_and_cycle_from_price_id("price_t1_mo") == ("tier_1", "monthly")


def test_live_checkout_builds_monthly_and_yearly_sessions_with_valid_urls(client, monkeypatch):
    token, user_id = _register_and_login(client, "StripeBuyer", "stripe-buyer@example.test")
    for k, v in _stripe_env().items():
        monkeypatch.setenv(k, v)

    fake_session = MagicMock()
    fake_session.url = "https://checkout.stripe.com/c/pay/cs_test_123"
    fake_session.id = "cs_test_123"

    with patch("endpoints.club.stripe.checkout.Session.create", return_value=fake_session) as mock_create:
        res = client.post(
            "/api/billing/checkout",
            headers=_auth(token),
            json={
                "tier": "tier_4",
                "billing_cycle": "yearly",
                "extra_stores": 2,
                "locale": "en",
            },
        )

    assert res.status_code == 200
    body = res.get_json()
    assert body["mock"] is False
    assert body["checkout_url"] == "https://checkout.stripe.com/c/pay/cs_test_123"

    kwargs = mock_create.call_args.kwargs
    assert kwargs["mode"] == "subscription"
    assert kwargs["line_items"] == [
        {"price": "price_t4_yr", "quantity": 1},
        {"price": "price_t4_extra_yr", "quantity": 2},
    ]
    assert "/en/club/licenses?checkout=success&session_id={CHECKOUT_SESSION_ID}" in kwargs["success_url"]
    assert "/en/license-checkout?tier=tier_4&cycle=yearly&canceled=1" in kwargs["cancel_url"]
    assert kwargs["billing_address_collection"] == "required"
    assert kwargs["tax_id_collection"] == {"enabled": True}
    assert kwargs["automatic_tax"] == {"enabled": True}
    assert kwargs["subscription_data"]["metadata"]["gts_user_id"] == user_id
    assert kwargs["subscription_data"]["metadata"]["billing_cycle"] == "yearly"


def test_live_upgrade_extra_slot_auto_renew_and_webhooks(flask_app, client, monkeypatch):
    from extensions import db
    from models.licence import ClubLicense, LicenseStatus, LicenseTier

    token, user_id = _register_and_login(client, "StripeOwner", "stripe-owner@example.test")
    for k, v in _stripe_env().items():
        monkeypatch.setenv(k, v)

    # 1. Webhook checkout.session.completed creates a live ClubLicense
    period_end_ts = int((datetime.utcnow() + timedelta(days=30)).timestamp())
    checkout_event = {
        "type": "checkout.session.completed",
        "data": {
            "object": {
                "id": "cs_live_001",
                "customer": "cus_live_001",
                "subscription": "sub_live_001",
                "metadata": {
                    "gts_user_id": user_id,
                    "tier": "tier_2",
                    "club_id": "",
                    "billing_cycle": "monthly",
                    "extra_stores": "0",
                },
            }
        },
    }
    sub_obj = {
        "id": "sub_live_001",
        "status": "active",
        "cancel_at_period_end": False,
        "current_period_end": period_end_ts,
        "items": {"data": [{"id": "si_base_001", "price": {"id": "price_t2_mo"}, "quantity": 1}]},
    }

    with (
        patch("endpoints.club.stripe.Webhook.construct_event", return_value=checkout_event),
        patch("endpoints.club.stripe.Subscription.retrieve", return_value=sub_obj),
    ):
        wh_res = client.post(
            "/api/billing/webhook",
            data=b"{}",
            headers={"Stripe-Signature": "t=1,v1=sig"},
        )
    assert wh_res.status_code == 200

    with flask_app.app_context():
        lic = ClubLicense.query.filter_by(stripe_subscription_id="sub_live_001").first()
        assert lic is not None
        assert lic.tier == LicenseTier.STRONGHOLD.value
        assert lic.cancel_at_period_end is False
        lic_id = lic.id

    # 2. Live upgrade calls stripe.Subscription.modify with proration before updating DB
    upgraded_sub = {
        **sub_obj,
        "items": {"data": [{"id": "si_base_001", "price": {"id": "price_t4_mo"}, "quantity": 1}]},
    }
    with (
        patch("endpoints.club.stripe.Subscription.retrieve", return_value=sub_obj),
        patch("endpoints.club.stripe.Subscription.modify", return_value=upgraded_sub) as mock_mod,
    ):
        up_res = client.put(
            f"/api/billing/licenses/{lic_id}/upgrade",
            headers=_auth(token),
            json={"tier": "tier_4"},
        )
    assert up_res.status_code == 200
    assert up_res.get_json()["license"]["tier"] == "tier_4"
    assert mock_mod.call_args.kwargs["items"] == [
        {"id": "si_base_001", "price": "price_t4_mo", "quantity": 1}
    ]
    assert mock_mod.call_args.kwargs["proration_behavior"] == "create_prorations"

    # 3. Live extra store slot calls stripe.Subscription.modify with addon price
    with (
        patch("endpoints.club.stripe.Subscription.retrieve", return_value=upgraded_sub),
        patch("endpoints.club.stripe.Subscription.modify", return_value=upgraded_sub) as mock_slot,
    ):
        slot_res = client.post(
            "/api/billing/licenses/add-slot",
            headers=_auth(token),
            json={"license_id": lic_id, "count": 2},
        )
    assert slot_res.status_code == 200
    assert slot_res.get_json()["license"]["extra_stores"] == 2
    assert mock_slot.call_args.kwargs["items"] == [{"price": "price_t4_extra_mo", "quantity": 2}]

    # 4. Pause & resume auto-renew via PUT /api/billing/licenses/<id>/auto-renew
    paused_sub = {**upgraded_sub, "cancel_at_period_end": True}
    with patch("endpoints.club.stripe.Subscription.modify", return_value=paused_sub) as mock_pause:
        pause_res = client.put(
            f"/api/billing/licenses/{lic_id}/auto-renew",
            headers=_auth(token),
            json={"auto_renew": False},
        )
    assert pause_res.status_code == 200
    assert pause_res.get_json()["license"]["cancel_at_period_end"] is True
    assert pause_res.get_json()["license"]["auto_renew"] is False
    assert mock_pause.call_args.kwargs["cancel_at_period_end"] is True

    # 5. Webhook invoice.payment_failed -> past_due; then invoice.paid -> active + extended period
    fail_event = {
        "type": "invoice.payment_failed",
        "data": {"object": {"subscription": "sub_live_001"}},
    }
    with patch("endpoints.club.stripe.Webhook.construct_event", return_value=fail_event):
        assert client.post("/api/billing/webhook", data=b"{}", headers={"Stripe-Signature": "sig"}).status_code == 200

    with flask_app.app_context():
        assert db.session.get(ClubLicense, lic_id).status == LicenseStatus.PAST_DUE.value

    renewed_end_ts = int((datetime.utcnow() + timedelta(days=60)).timestamp())
    paid_event = {
        "type": "invoice.paid",
        "data": {
            "object": {
                "subscription": "sub_live_001",
                "lines": {"data": [{"period": {"end": renewed_end_ts}}]},
            }
        },
    }
    with patch("endpoints.club.stripe.Webhook.construct_event", return_value=paid_event):
        assert client.post("/api/billing/webhook", data=b"{}", headers={"Stripe-Signature": "sig"}).status_code == 200

    with flask_app.app_context():
        refreshed = db.session.get(ClubLicense, lic_id)
        assert refreshed.status == LicenseStatus.ACTIVE.value
        assert refreshed.valid_until >= datetime.utcfromtimestamp(renewed_end_ts) - timedelta(seconds=2)

    # 6. Trial license cannot bypass Stripe via /upgrade in live mode
    with flask_app.app_context():
        trial = ClubLicense(
            owner_id=user_id,
            tier=LicenseTier.OUTPOST.value,
            status=LicenseStatus.ACTIVE.value,
            is_trial=True,
            valid_until=datetime.utcnow() + timedelta(days=14),
        )
        db.session.add(trial)
        db.session.commit()
        trial_id = trial.id

    trial_up = client.put(
        f"/api/billing/licenses/{trial_id}/upgrade",
        headers=_auth(token),
        json={"tier": "tier_3"},
    )
    assert trial_up.status_code == 400
