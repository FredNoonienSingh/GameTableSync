# GameTableSync — Stripe Checkout, Auto-Renew & `.env` Setup Guide

This guide walks you step-by-step through configuring **Stripe** (Products, Prices, Customer Billing Portal, EU/German VAT & SEPA, Smart Retries, Webhooks) and your production **`GTS_app/.env`** file so GameTableSync subscriptions work end-to-end.

> **Important Security Rule:** Never commit real Stripe keys (`sk_live_...`, `whsec_...`) or `.env` files into Git. All Stripe secrets and Price IDs live strictly in `GTS_app/.env` on the server. Note that `demo-backend` in `docker-compose.yaml` is hard-locked to `STRIPE_MOCK_MODE="true"` with empty keys so the Demo sandbox can never touch real Stripe.

---

## 1. Create Products & Recurring Prices in Stripe

Open **Stripe Dashboard → Product catalog → + Create product** (do this first in **Test mode** to verify everything, then repeat in **Live mode** — Price IDs differ between Test and Live!).

Create **5 Products** with **10 Recurring Prices (Currency: `EUR`)**:

| Product Name | Billing Interval | Amount (EUR) | Env Variable Name |
| :--- | :--- | ---: | :--- |
| **GameTableSync — Outpost (Club)** | Monthly (`every 1 month`) | `15.00 €` | `STRIPE_PRICE_TIER_1_MONTHLY` |
| **GameTableSync — Outpost (Club)** | Yearly (`every 1 year`) | `153.00 €` | `STRIPE_PRICE_TIER_1_YEARLY` |
| **GameTableSync — Stronghold** | Monthly (`every 1 month`) | `49.00 €` | `STRIPE_PRICE_TIER_2_MONTHLY` |
| **GameTableSync — Stronghold** | Yearly (`every 1 year`) | `499.80 €` | `STRIPE_PRICE_TIER_2_YEARLY` |
| **GameTableSync — Citadel** | Monthly (`every 1 month`) | `79.00 €` | `STRIPE_PRICE_TIER_3_MONTHLY` |
| **GameTableSync — Citadel** | Yearly (`every 1 year`) | `805.80 €` | `STRIPE_PRICE_TIER_3_YEARLY` |
| **GameTableSync — Fortress of Terra (Host, 3 Stores)** | Monthly (`every 1 month`) | `149.00 €` | `STRIPE_PRICE_TIER_4_MONTHLY` |
| **GameTableSync — Fortress of Terra (Host, 3 Stores)** | Yearly (`every 1 year`) | `1,519.80 €` | `STRIPE_PRICE_TIER_4_YEARLY` |
| **GameTableSync — Extra Store Slot (Fortress Add-on)** | Monthly (`every 1 month`) | `25.00 €` | `STRIPE_PRICE_TIER_4_EXTRA_STORE_MONTHLY` |
| **GameTableSync — Extra Store Slot (Fortress Add-on)** | Yearly (`every 1 year`) | `255.00 €` | `STRIPE_PRICE_TIER_4_EXTRA_STORE_YEARLY` |

> **Tip:** Copy each Price ID (`price_1...`, **not** the Product ID `prod_...`) as you create it. Yearly prices already include the 15% annual discount (`21.25 € × 12 = 255.00 €` for Extra Store Slots).

---

## 2. Configure Payment Methods & EU / German VAT

1. **Payment Methods** (*Stripe Dashboard → Settings → Payments → Payment methods*):
   - Enable **Cards** (Visa, Mastercard, Amex), **Apple Pay**, **Google Pay**, and **SEPA Direct Debit** (widely preferred by German Vereine and Local Game Stores).
   - Enable **Link** optionally for faster repeat checkout.
2. **B2B Invoices & Tax IDs (USt-IdNr.)**:
   - The backend automatically passes `billing_address_collection="required"`, `tax_id_collection={"enabled": True}`, and `allow_promotion_codes=True` to Stripe Checkout.
   - Under **Settings → Billing → Invoices**, add your business details (GameTableSync, address, Steuernummer / USt-IdNr., logo, footer) so every monthly/yearly renewal PDF invoice is German/EU-compliant out of the box.
3. **Optional Automatic Tax Calculation**:
   - If you activate **Stripe Tax** (*Settings → Tax*) and register your German tax nexus:
     - Mark all 5 Products with Tax Category **Software as a Service (SaaS)** and choose whether your listed prices are tax-inclusive or tax-exclusive.
     - Set `STRIPE_AUTOMATIC_TAX=true` in `GTS_app/.env`.
   - If you have not enabled Stripe Tax yet, leave `STRIPE_AUTOMATIC_TAX=false` (otherwise Stripe Checkout will reject sessions with a tax-registration error).

---

## 3. Configure Auto-Renew, Customer Portal & Failed Payment Retries

### How Auto-Renew Works in GameTableSync
- Every Checkout session runs in `mode="subscription"`, so **auto-renew is ON by default** at the end of every month or year.
- **Pausing Auto-Renew (Cancel at Period End):**
  - Store owners can click **Pause / Resume Auto-Renew** directly in `/club/licenses` (`PUT /api/billing/licenses/<id>/auto-renew`), **OR** manage it in the **Stripe Customer Billing Portal** (`POST /api/billing/portal`).
  - Turning auto-renew off sets `cancel_at_period_end = true` in Stripe. The store keeps **full access until `valid_until`** and can re-enable auto-renew with one click any time before expiration.
- **Upgrades & Extra Store Slots:**
  - `PUT /api/billing/licenses/<id>/upgrade` and `POST /api/billing/licenses/add-slot` modify the active Stripe Subscription with `proration_behavior="create_prorations"` so Stripe automatically calculates and bills the prorated difference.
  - Trial or manual Sudo licenses cannot be upgraded in-place in live mode — owners purchase a regular subscription via Checkout.

### Stripe Customer Portal Setup (Required!)
Open **Stripe Dashboard → Settings → Billing → Customer portal → Activate link / Save changes**:
- **Invoice history:** ON (lets stores download all PDF invoices for bookkeeping).
- **Payment methods:** ON (update card / SEPA mandate).
- **Cancellations:** ON → select **"Cancel at end of billing period"** (do **not** select immediate cancellation so stores never lose tables/tournaments mid-month).
- **Proration & Plan Switching:** Optional — if you enable plan switching in the portal, only add upgrade-eligible prices or leave switching handled inside GameTableSync (`/club/licenses`) so downgrades stay controlled.
- **Business information / Redirect URL:** Set default return URL to `https://app.gametablesync.com/de/club/licenses`.

### Automatic Dunning & Smart Retries (Failed Renewals)
Open **Stripe Dashboard → Settings → Billing → Subscriptions and emails (Revenue recovery)**:
- Enable **Smart Retries** (e.g., retry failed renewal charges up to **3–4 times over 7–14 days**).
- Enable **Send emails when card payments fail** (links straight to the Billing Portal so the store can update an expired card).
- Set **"If all retries fail"** to **Cancel the subscription** (triggers `customer.subscription.deleted`, which sets `ClubLicense.status = "canceled"`).
- While retries are in progress, `invoice.payment_failed` sets `ClubLicense.status = "past_due"` (visible as a red warning badge in `/club/licenses`). As soon as the card is updated and paid, `invoice.paid` automatically flips the license back to `active` and extends `valid_until`.

---

## 4. Register the Production Webhook

Open **Stripe Dashboard → Developers → Webhooks → + Add destination / Add endpoint**:

1. **Endpoint URL:**
   ```text
   https://app.gametablesync.com/api/billing/webhook
   ```
2. **Events to listen to (select all 6):**
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.paid`
   - `invoice.payment_failed`
3. Click **Add endpoint**, open the newly created webhook, click **Reveal** under **Signing secret**, and copy the `whsec_...` value.

---

## 5. Server `.env` Configuration (`GTS_app/.env`)

Edit `~/GameTableSync/GTS_app/.env` on your production VPS (never commit this file to Git):

```dotenv
# ==============================================================================
# STRIPE BILLING (PRODUCTION / LIVE)
# Set STRIPE_MOCK_MODE=true only for local dev or offline testing.
# Note: demo-backend is always forced to STRIPE_MOCK_MODE=true in docker-compose.yaml.
# ==============================================================================
STRIPE_MOCK_MODE=false

# From Stripe Dashboard -> Developers -> API keys
# Use sk_test_... first for staging verification, then switch to sk_live_...
STRIPE_SECRET_KEY=sk_live_REPLACE_WITH_YOUR_SECRET_KEY

# From Stripe Dashboard -> Developers -> Webhooks -> https://app.gametablesync.com/api/billing/webhook
STRIPE_WEBHOOK_SECRET=whsec_REPLACE_WITH_YOUR_WEBHOOK_SECRET

# Set to "true" ONLY after enabling Stripe Tax & registering your tax nexus in Stripe Dashboard
STRIPE_AUTOMATIC_TAX=false

# Recurring Price IDs (EUR) from Stripe Dashboard -> Product catalog
STRIPE_PRICE_TIER_1_MONTHLY=price_REPLACE_OUTPOST_MONTHLY
STRIPE_PRICE_TIER_1_YEARLY=price_REPLACE_OUTPOST_YEARLY

STRIPE_PRICE_TIER_2_MONTHLY=price_REPLACE_STRONGHOLD_MONTHLY
STRIPE_PRICE_TIER_2_YEARLY=price_REPLACE_STRONGHOLD_YEARLY

STRIPE_PRICE_TIER_3_MONTHLY=price_REPLACE_CITADEL_MONTHLY
STRIPE_PRICE_TIER_3_YEARLY=price_REPLACE_CITADEL_YEARLY

STRIPE_PRICE_TIER_4_MONTHLY=price_REPLACE_FORTRESS_MONTHLY
STRIPE_PRICE_TIER_4_YEARLY=price_REPLACE_FORTRESS_YEARLY

STRIPE_PRICE_TIER_4_EXTRA_STORE_MONTHLY=price_REPLACE_EXTRA_STORE_MONTHLY
STRIPE_PRICE_TIER_4_EXTRA_STORE_YEARLY=price_REPLACE_EXTRA_STORE_YEARLY
```

Apply changes on the server:

```bash
cd ~/GameTableSync
docker compose up -d --force-recreate app-backend
docker compose logs -f --tail=50 app-backend
```

Confirm on startup that `_ensure_club_columns` succeeds (which adds `club_licenses.cancel_at_period_end` automatically if missing) and that no Stripe errors appear in the logs.

---

## 6. Testing with Stripe CLI Before Going Live

Before switching from `sk_test_...` to `sk_live_...`, run a complete end-to-end test in Stripe Test Mode:

1. **Local webhook forwarding (optional for local dev):**
   ```bash
   stripe login
   stripe listen --forward-to http://127.0.0.1:5000/api/billing/webhook
   ```
   Put the printed `whsec_...` into your local `GTS_app/.env` along with `STRIPE_MOCK_MODE=false` and your `sk_test_...` + Test Price IDs.
2. **Test Checkout (Monthly & Yearly):**
   - Pick a plan on the landingpage Pricing page → redirects to `/de/license-checkout` → click Checkout.
   - Verify Stripe Checkout shows the right EUR amount, asks for billing address + optional USt-IdNr., and completes with test card `4242 4242 4242 4242` (any future date & CVC).
   - Verify Stripe redirects back to `/de/club/licenses?checkout=success&session_id=...` (NO 404!), displays the green confirmation banner, and lists the new active license with **Auto-Verlängerung aktiv**.
3. **Test Auto-Renew Pause & Resume:**
   - Click **Pausieren** in `/club/licenses` → badge switches to **Auto-Verlängerung aus (Endet am ...)** and Stripe Dashboard shows `Cancels on ...`.
   - Click **Reaktivieren** → badge switches back to **Auto-Verlängerung aktiv**.
4. **Test Upgrade & Extra Store Slot:**
   - Upgrade `tier_2` → `tier_3` or `tier_4` → verify Stripe Subscription item updates with proration.
   - On `tier_4`, add `+1` Extra Store Slot → verify the extra-store item appears on the Stripe Subscription.
5. **Test Customer Billing Portal:**
   - Click **Stripe Portal** → verify Stripe opens the hosted portal showing invoices, card management, and cancel-at-period-end, and **Return** brings you back to `/club/licenses`.
6. **Test Renewal & Failure Webhooks (Stripe CLI):**
   ```bash
   stripe trigger invoice.payment_failed
   stripe trigger invoice.paid
   ```
   Verify the license flips `past_due` → `active` cleanly.
7. **Switch to Live Mode:**
   - Repeat Step 1–4 in Stripe **Live mode**, replace `sk_test_...`, `whsec_...`, and all 10 `price_...` IDs in production `GTS_app/.env`, recreate `app-backend`, and run one real 100%-off promo-code test checkout (then cancel it in Stripe).
