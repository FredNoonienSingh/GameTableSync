# GameTableSync

[![CI — Lint, Test & Build](https://github.com/FredNoonienSingh/GameTableSync/actions/workflows/ci.yml/badge.svg)](https://github.com/FredNoonienSingh/GameTableSync/actions/workflows/ci.yml)
[![Deploy Production (SSH)](https://github.com/FredNoonienSingh/GameTableSync/actions/workflows/deploy.yml/badge.svg)](https://github.com/FredNoonienSingh/GameTableSync/actions/workflows/deploy.yml)

**GameTableSync (GTS)** is an all-in-one community, matchmaking, table-booking, and organized-play platform for **Tabletop Wargaming**, **Trading Card Games (TCG)**, and **Pen & Paper RPGs** — built for both players and Local Game Stores / Gaming Clubs.

- **Web Platform:** `https://app.gametablesync.com`
- **Landing Page, Docs & Blog:** `https://gametablesync.com`
- **Supported Locales (100% parity):** German (`de`, ground truth), English (`en`), French (`fr`), Polish (`pl`)

---

## Core Features

- **Pickup Games & Table Booking:** System-specific matchmaking for Wargaming & TCG with dynamic rule filters, geolocation/distance sorting, real-time table availability, virtual clubs, and **on-request** club opening hours.
- **Organized Play (Competitive & Narrative):** Swiss & KO tournaments (sync & async round modes, live match hand-ins, judges, ELO standings) and 5 narrative campaign archetypes (chronicles, rosters, RPG GM screen).
- **Club & Store Seasonal Leagues:** 3-month seasonal leagues aggregating rated pickup games with ELO impact, activity-weighted scoring, virtual-game toggle, and automatic winner achievements.
- **Deckbuilders & Character Vaults:** Multi-TCG Deckbuilder studio (7 TCGs with import/export & banlists), Pen & Paper RPG Character Studio (5 systems with click-to-roll dice), and BSData wargaming roster tools.
- **Discord Bot Integration (`GTS_discord`):** Bi-directional channel/forum mirroring for Pickup Games, Tournaments, Campaigns, and Announcements, automated server setup (`/update`), GTS member role sync, and per-guild localization.
- **Storefront & Sharing:** Public store/club pages (`/[locale]/s/[slug]`), white-label theme presets, branded vector QR codes (with centered GTS emblem, SVG & print-ready PNG), native OS Share Sheet buttons, and dynamic 1200×630 OpenGraph preview cards.
- **Security & Operations:** Google Authenticator (TOTP) 2FA (mandatory for SudoAdmin & Salesman, optional for Store Owners) with encrypted secrets and recovery backup codes, rate limiting, SudoAdmin club takeover mode, and in-app Bug Reporting synced directly to GitHub Issues.

---

## Monorepo Architecture

| Path | Stack | Purpose |
| :--- | :--- | :--- |
| `GTS_app/backend` | Python 3.12 · Flask · SQLAlchemy · PostgreSQL 16 · Redis/RQ · SeaweedFS | Core REST API, auth/2FA, matchmaking, billing, QR generator, GitHub Issues sync, scheduled jobs |
| `GTS_app/frontend` | Next.js 16 · React 19 · Mantine v9 · `next-intl` | Main authenticated & public web app (`app.gametablesync.com`) |
| `GTS_landingpage` | Next.js 16 · React 19 · Mantine v9 · `next-intl` | Marketing site, consumer documentation, pricing, blog, SEO & sitemaps (`gametablesync.com`) |
| `packages/ui` | TypeScript · React 19 · Mantine v9 · CSS Tokens | Shared `@gts/ui` component library, design tokens, themes, and shared assets |
| `GTS_discord` | Python 3.12 · `discord.py` · `aiohttp` | Discord slash-command bot & internal HTTP bridge |
| `GTS_mobile` | Capacitor (iOS & Android) | Native mobile wrapper shell & app store release pipeline |
| `tests/` | Node `node:test` | Cross-repo i18n parity, ICU placeholder checks, secret/env guardrails, and code-quality checks |
| `.github/workflows/` | GitHub Actions | CI merge gate (`ci.yml`), SSH auto-deploy (`deploy.yml`), Capacitor release (`mobile-release.yml`) |

---

## Local Development

### Option A — Full Docker Dev Stack (Recommended)
```bash
docker compose -f compose.dev.yaml up -d --build
```

### Option B — Native Next.js Frontends (with Backend + DB running)
```bash
npm install --legacy-peer-deps
npm run dev   # Starts GTS_landingpage (:3000) & GTS_app/frontend (:3001) concurrently
```

---

## Testing, Linting & Quality Checks

```bash
# Monorepo checks (4-locale i18n parity, ICU guards, secret checks, Mantine v9, workspace alignment)
npm test

# ESLint & TypeScript across both Next.js frontends
npm run lint
npm run typecheck

# Backend Python unit + PostgreSQL integration tests
cd GTS_app/backend
pip install -r requirements.txt -r requirements-dev.txt
pytest -v

# Discord bot tests
cd GTS_discord
pytest -v
```

Every pull request and push to `main` / `dev` is verified automatically by **`.github/workflows/ci.yml`** (`CI Gate (Required for main)`).

---

## Production Deployment

### Automatic (CI-Gated SSH Deploy)
Merges into `main` deploy automatically via **`.github/workflows/deploy.yml`** once **`CI — Lint, Test & Build`** passes.

### Manual Server Deploy
```bash
GIT_COMMIT_HASH=$(git rev-parse --short HEAD) docker compose up -d --build
```

---

## Documentation

- **[DOCUMENTATION.md](./DOCUMENTATION.md)** — Full architecture reference, environment variables, 2FA & emergency CLI reset, GitHub Issues bug-reporting setup, CI/CD, and SSH deploy configuration.
- **[AGENTS.md](./AGENTS.md)** — Engineering standards, styling rules, i18n requirements, security policies, and verification rules.
