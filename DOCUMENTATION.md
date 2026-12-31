# GameTableSync (GTS) — Comprehensive System Documentation

**GameTableSync** is a monorepo platform for tabletop wargaming, trading card games (TCG), and roleplaying (RPG) communities, local game stores, and clubs. It combines matchmaking, multi-store storefront portals, tournament administration, table reservation scheduling, roster/BSData catalog viewers, live in-game companions, Discord integration, and subscription billing.

---

## 1. Repository & Service Architecture

```
GameTableSync/
├── docker-compose.yaml          # Production stack (nginx, db, seaweedfs, app-backend, app-frontend, landingpage, discord-bot)
├── compose.dev.yaml             # Local dev stack (PostgreSQL:5433, SeaweedFS:8333/8888, Flask:5001, App:3001, Landing:3000)
├── nginx.conf                   # Production reverse proxy & wildcard subdomain routing (*.gametablesync.com)
├── package.json                 # npm workspaces monorepo (GTS_landingpage, GTS_app/frontend, packages/*)
├── s3.json                      # SeaweedFS S3 bucket/credential configuration
├── packages/ui/                 # @gts/ui shared Mantine v9 UI library, CSS design tokens & animated SVGs
├── GTS_app/
│   ├── backend/                 # Flask + SQLAlchemy + PostgreSQL API + APScheduler BSData catalog sync
│   └── frontend/                # Next.js 16 (App Router + next-intl) core application (app.gametablesync.com)
├── GTS_landingpage/             # Next.js 16 marketing site, pricing configurator, interactive demos & /dev UI catalog
└── GTS_discord/                 # discord.py companion bot container
```

### Runtime Services & Ports

| Service | Container | Dev Port | Role |
| :--- | :--- | :--- | :--- |
| `nginx` | `gts-nginx` | `80`, `443` (prod) | Terminates TLS and routes `/api/*` -> Flask, `gametablesync.com` -> Landingpage, `app.*` & `*.gametablesync.com` -> App Frontend. |
| `db` | `gts-db-dev` | `5433` -> `5432` | PostgreSQL 16 backing users, clubs, licenses, games, tournaments, and synced BSData catalogs. |
| `seaweedfs` | `gts-seaweedfs-dev` | `8333` (S3), `8888` (Filer) | Object storage (`gts-media` bucket) for mirrored Discord avatars/banners, uploaded avatars, store logos, and gallery pictures. |
| `app-backend` | `gts-backend-dev` | `5001` -> `5000` | Flask API (`JWT`, `SQLAlchemy`, `boto3`, `stripe`, `APScheduler` BSData sync). |
| `app-frontend` | `gts-app-frontend` | `3001` | Core player & store management app (`GTS_app/frontend`). |
| `landingpage` | `gts-landingpage` | `3000` | Marketing site, demos (`/demo`, `/demo-40k`, `/demo-mtg`), pricing (`/pricing`), and component sandbox (`/dev`). |
| `discord-bot` | `gts-discord` | `8080` (internal) | Bidirectional `discord.py` + `aiohttp` companion bot & HTTP control API (`DISCORD_BOT_TOKEN`, `DISCORD_BOT_SERVICE_TOKEN`). |

---

## 2. Routing, Reverse Proxy & Wildcard Subdomains

1. **Production Gateway ([nginx.conf](file:///Users/Frederic/GameTableSync/nginx.conf))**:
   - `gametablesync.com` / `www.gametablesync.com`: Proxies to `landingpage:3000`, with `/api/billing/` and `/api/clubs` proxied to `app-backend:5000`.
   - `app.gametablesync.com` and wildcard `~^(?!www\.)(?<sub>[^.]+)\.gametablesync\.com$`: Proxies `/api/*` directly to `app-backend:5000` and all page routes to `app-frontend:3000`, passing `Host` and `X-Forwarded-Host`.
2. **Next.js Subdomain Middleware ([proxy.ts](file:///Users/Frederic/GameTableSync/GTS_app/frontend/src/proxy.ts))**:
   - Extracts subdomain `slug` from `x-forwarded-host` or `host` (ignoring `www`, `app`, `api`, `localhost`, IPs).
   - If a valid club subdomain is detected and the path is not already `/s/{slug}`, `/api`, `/_next`, `/auth`, or `/license-checkout`, it internally rewrites the request to `/{locale}/s/{slug}{pathname}`.
   - Otherwise applies `next-intl` locale handling (`de` default, `en` supported).

---

## 3. Database Architecture & Licensing Model

Database models live in `GTS_app/backend/models/` and are exported via [models/\_\_init\_\_.py](file:///Users/Frederic/GameTableSync/GTS_app/backend/models/__init__.py).

### 3.1 Users & ELO ([user.py](file:///Users/Frederic/GameTableSync/GTS_app/backend/models/user.py))

- **`users` (`User`)**: `id` (UUID), `display_name` (unique), `email` (unique), `discord_id` (unique Snowflake ID), `discord_account` (unique handle), `avatar_url`, `password_hash` (nullable for Discord-only logins), `is_app_admin`, `stripe_customer_id` (unique), `real_name`, `age`, `city_or_zip`, `bio`, `created_at`.
  - Startup migrations also add `banner_url`, `accent_color`, `discord_global_name`, and `locale`.
- **`user_system_elos` (`UserSystemElo`)**: `(user_id, system)` unique pair with `elo` (default `1500`), `matches_played`, `updated_at`.
  - Updated via `User.update_system_elos()` using standard 400-point logistic expectation multiplied by Margin of Victory (`1.0 + clamp(|score1 - score2|, 0, max_vp) / max_vp`, minimum ELO `100`, default `k_factor=32`).

### 3.2 Licenses & Tier Limits ([licence.py](file:///Users/Frederic/GameTableSync/GTS_app/backend/models/licence.py), [tiers.json](file:///Users/Frederic/GameTableSync/GTS_app/backend/tiers.json))

- **`club_licenses` (`ClubLicense`)**: Extracted into `models/licence.py` with enums:
  - `LicenseTier`: `tier_1` (Outpost), `tier_2` (Stronghold), `tier_3` (Citadel), `tier_4` (Fortress of Terra).
  - `LicenseStatus`: `active`, `pending_verification`, `past_due`, `canceled`, `expired`.
  - `LicenseType`: `non_profit`, `single_commercial`, `multi_store_host`.
  - **1-to-Many Store Architecture**: One license has `included_stores` (`1` for Tiers 1–3; `3` for Tier 4 Fortress of Terra) + `extra_stores` (+25 €/mo each). Helper properties compute `max_allowed_stores`, `active_stores_count`, `remaining_store_slots`, and `can_create_additional_store`.

| Tier | Name | Billing (Mo / Yr per mo) | Included Stores | Max Tables | Max Tournaments | Staff Shifts | Subdomain / Galleries |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| `tier_1` | Outpost | 15 € / 12.75 € | 1 | 6 | 2 | No | No / 1 |
| `tier_2` | Stronghold | 49 € / 41.65 € | 1 | 16 | 5 | No | No / 3 |
| `tier_3` | Citadel | 79 € / 67.15 € | 1 | 999 | 999 | Yes | Yes / 10 |
| `tier_4` | Fortress of Terra | 149 € / 126.65 € (+25 €/21.25 € extra) | 3 | 9999 | 9999 | Yes | Yes / 25 |

### 3.3 Clubs, Tables, Staff, Members & Galleries ([club.py](file:///Users/Frederic/GameTableSync/GTS_app/backend/models/club.py))

Enums: `ClubCategory` (`wargaming`, `tcg`, `rpg`), `ReservationStatus` (`Pending`, `Approved`, `Rejected`), `MembershipStatus` (`Pending`, `Approved`).

- **`clubs` (`Club`)**: `owner_id` -> `users.id`, `license_id` -> `club_licenses.id` (non-unique), `name`, `slug` (unique), `description`, `logo_url`, `is_private`, address fields, `latitude`/`longitude`/`geocoded_at`, contact/store URLs, `social_links` (JSONB), Discord settings (`discord_guild_id`, `discord_invite_url`, `discord_config` JSONB), `theme_config` (JSONB), `opening_hours` (JSONB), `game_systems` (JSONB), `categories` (JSONB).
- **`club_tables` (`ClubTable`)**: Physical tables (`name`, `supports_wargaming`, `supports_tcg`, `supports_rpg`, `dimensions`, `max_players`, `is_active`) with helpers `supports_category()` and `is_open_during()`.
- **`club_table_schedules` (`ClubTableSchedule`)**: Recurring `day_of_week` (`0=Mon`..`6=Sun`) or `specific_date` overrides with `open_time`, `close_time`, `is_blocked`, `note`.
- **`club_table_reservations` (`ClubTableReservation`)**: Player bookings (`table_id`, `club_id`, `user_id`, `system`, `start_time`, `end_time`, `status`, `note`).
- **`club_members` (`ClubMember`)**: `(club_id, user_id)` unique membership (`Pending` or `Approved`).
- **`club_bans` (`ClubBan`)**: Store-level bans (`club_id`, `user_id`, `banned_by_id`, `reason`, `expires_at`, property `is_currently_active`).
- **`club_employees` (`ClubEmployee`), `club_employee_shifts` (`ClubEmployeeShift`) & `club_employee_time_off_requests` (`ClubEmployeeTimeOffRequest`)**: Store staff permissions (`role_title`, `weekly_hours`, `is_keymaster`, `can_manage_tournaments`, `can_manage_events`), shift time ranges, and employee time-off requests (`vacation`, `sick`, `personal`, `other`; statuses `pending`, `approved`, `rejected`, `cancelled`). Club owners are automatically enrolled on club creation and can self-enroll for scheduling.
- **`club_pictures` (`ClubPicture`)**: S3-backed gallery media (`s3_key`, `url`, `title`, `gallery_name`).

### 3.4 Games, Tournaments, Events, Army Lists & Catalog

- **Games ([game.py](file:///Users/Frederic/GameTableSync/GTS_app/backend/models/game.py))**:
  - `game_system_configs` (`GameSystemConfig`), `system_restriction_defs` (`SystemRestrictionDef`), `system_restriction_options` (`SystemRestrictionOption`), `game_restriction_values` (`GameRestrictionValue`): Configurable per-system rules, point/army-list toggles, and selectable/boolean/text challenge restrictions.
  - `games` (`Game`): `system`, `format_type` (`1v1`/`2v2`), `points`, `start_time`, `end_time`, `status` (`Open`/`Matched`/`Completed`), `club_id`, `table_id`, `required_table_type`, `is_virtual`, `is_approved`, `is_open_list`, `discord_message_id`, `created_by_id`.
  - `game_players` (`GamePlayer`): Composite PK `(user_id, game_id)`, `faction_id`, `custom_army`, `team`, `score`, `army_list_id`.
- **Tournaments ([tournament.py](file:///Users/Frederic/GameTableSync/GTS_app/backend/models/tournament.py))**:
  - `tournaments` (`Tournament`): Competitive tournaments (`club_id`, `name`, `system`, `category` (`tabletop`/`tcg` displayed as Wargaming/TCG), `format_type`, `pairing_system` (`swiss`/`ko`), `schedule_mode` (`sync`/`async`), `is_virtual`, `max_players`, `round_duration_days`, `round_duration_hours`, `status`, `start_date`, `created_by_id`).
  - `tournament_judges` (`TournamentJudge`): `tournament_id`, `user_id`, `is_employee`, `role_label`.
  - `tournament_participants` (`TournamentParticipant`): `user_id`, `tournament_id`, `army_list_id`, `is_disqualified`.
  - `tournament_matches` (`TournamentMatch`): `round_number`, `player1_id`, `player2_id`, dual reported scores (`p1_reported_s1/s2`, `p2_reported_s1/s2`, `p1_submitted`, `p2_submitted`), `winner_id`, `status`, `hand_in_by`, `scheduled_at`, `table_id`, `elo_processed`.
- **Narrative Campaigns ([campaign.py](file:///Users/Frederic/GameTableSync/GTS_app/backend/models/campaign.py))**:
  - `campaigns` (`Campaign`): Shared model for Narrative Wargaming & RPG campaigns (`club_id` nullable, `created_by_id`, `dm_id` granting DM Campaign Editor access, `name`, `system`, `category` (`wargaming`/`rpg`), `campaign_type`, `setting`, `description`, `is_virtual`, `max_players`, `current_chapter`, `total_chapters`, `session_cadence`, `status`, `start_date`, `created_at`).
  - `campaign_participants` (`CampaignParticipant`): `campaign_id`, `user_id`, `role` (`Player`/`GM`/`Campaign Master`), `faction_or_character`, `army_list_id`, `joined_at`.
  - `campaign_sessions` (`CampaignSession`): `campaign_id`, `chapter_number`, `title`, `summary`, `scheduled_at`, `status` (`Scheduled`/`Completed`), `created_at`.
- **Events, Announcements & Army Lists**: `Event` ([event.py](file:///Users/Frederic/GameTableSync/GTS_app/backend/models/event.py)) + `event_attendees` M2M; `Announcement` ([announcement.py](file:///Users/Frederic/GameTableSync/GTS_app/backend/models/announcement.py)) with nullable `club_id` (`None` = global SudoAdmin announcement, non-null = store/club announcement), `image_url`, `s3_key`, `is_pinned`; `ArmyList` ([armylist.py](file:///Users/Frederic/GameTableSync/GTS_app/backend/models/armylist.py)) storing JSONB `roster_data`; `ShowcasePicture` ([showcase.py](file:///Users/Frederic/GameTableSync/GTS_app/backend/models/showcase.py)); `FactionCategory`/`Faction` ([faction.py](file:///Users/Frederic/GameTableSync/GTS_app/backend/models/faction.py)).
- **BSData Catalog ([catalog.py](file:///Users/Frederic/GameTableSync/GTS_app/backend/models/catalog.py))**: `CatalogSystem`, `CatalogFaction`, `CatalogEntry` (`entry_type`, `points`, JSONB `stats_data`).

### 3.5 Startup Bootstrap & Auto-Migrations

In [app.py](file:///Users/Frederic/GameTableSync/GTS_app/backend/app.py), `init_db_and_admin()` runs `db.create_all()`, calls `_ensure_user_profile_columns()` ([auth.py](file:///Users/Frederic/GameTableSync/GTS_app/backend/endpoints/auth.py#L28-L70)) for idempotent `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` statements across `users`, `club_licenses`, `tournaments`, `tournament_matches`, `club_employees`, `clubs`, and `club_pictures`, seeds factions, and syncs the root AppAdmin user (`APP_ADMIN_EMAIL`). Under `__main__`, `start_catalog_scheduler(app)` starts BSData GitHub sync (`APScheduler`).

---

## 4. Backend API Blueprints & Endpoints

| Blueprint | File | Endpoints |
| :--- | :--- | :--- |
| `auth_bp` | [auth.py](file:///Users/Frederic/GameTableSync/GTS_app/backend/endpoints/auth.py) | `POST /api/register`, `POST /api/login`, `POST /api/auth/password-reset/request`, `POST /api/auth/password-reset/confirm`, `GET /api/auth/discord/url`, `GET /api/auth/discord/login`, `GET /api/auth/discord/callback`, `POST /api/auth/discord/exchange`, `POST /api/account/discord/link`, `GET /api/media/<path:object_key>` |
| `account_bp` | [account.py](file:///Users/Frederic/GameTableSync/GTS_app/backend/endpoints/account.py) | `GET /api/account/overview`, `GET /api/account/me`, `PUT /api/account/profile`, `POST /api/account/avatar`, `POST /api/account/password-mock`, `PUT /api/account/password`, `GET /api/dashboard/hub`, `GET /api/leaderboards` |
| `clubs_bp` | [club.py](file:///Users/Frederic/GameTableSync/GTS_app/backend/endpoints/club.py) | Billing (`/api/billing/pricing`, `tiers`, `licenses`, `checkout`, `licenses/<id>/upgrade`, `licenses/add-slot`, `portal`, `webhook`), Directory & Geo (`/api/clubs`, `/api/geo/search`), Storefronts & Manage (`/api/clubs/<slug_or_id>`, `/public`, `/manage`, `POST /api/clubs`, `PUT /api/clubs/<id>`), Staff, Shifts & Time-Off (`/employees`, `/shifts`, `POST /shifts/bulk`, `GET /api/staff/overview`, `POST /api/staff/time-off`, `DELETE /api/staff/time-off/<request_id>`, `GET /api/clubs/<club_id>/time-off`, `PATCH /api/clubs/<club_id>/time-off/<request_id>`), Tables & Availability (`/tables`, `/tables/<id>`, `/tables/<id>/schedules`, `/tables/availability`, `/reservations`, `/reservations/<id>/status`, `/games/<id>/approve`), Bans (`/bans`), Events (`/events`), Media (`/pictures`, `/logo`), Membership (`/join`, `/members`) |
| `games_bp` | [games.py](file:///Users/Frederic/GameTableSync/GTS_app/backend/endpoints/games.py) | `GET /api/factions/structure`, `GET /api/games`, `POST /api/games`, `POST /api/games/<id>/join`, `DELETE /api/games/<id>`, `POST /api/games/<id>/leave`, `POST /api/games/<id>/result`, AppAdmin Game Systems (`GET/POST /api/admin/game-systems`, `PUT/DELETE /api/admin/game-systems/<system_id>`, `POST /api/admin/game-systems/<system_id>/restrictions`, `DELETE /api/admin/game-systems/restrictions/<restriction_id>`) |
| `tournaments_bp` | [tournaments.py](file:///Users/Frederic/GameTableSync/GTS_app/backend/endpoints/tournaments.py) | Public (`GET /api/tournaments`, `GET /api/tournaments/<id>`), Player (`POST/DELETE /register`, `GET /api/account/tournaments`, `PUT /matches/<id>/schedule`, `POST /matches/<id>/hand-in`), Club Management (`GET/POST /api/admin/tournaments`, `DELETE .../tournaments/<id>`, `POST .../generate-round`, `POST .../matches/<id>/resolve`, `POST/DELETE .../judges`) |
| `campaigns_bp` | [campaigns.py](file:///Users/Frederic/GameTableSync/GTS_app/backend/endpoints/campaigns.py) | Narrative Wargaming & RPG campaigns: `GET /api/campaigns` (optional `?category=wargaming\|rpg&status=...&club_id=...`), `GET /api/campaigns/<id>`, `POST /api/campaigns` (assigns `dm_id` / `dm_identifier`), `PUT /api/campaigns/<id>`, `DELETE /api/campaigns/<id>`, `POST/DELETE /api/campaigns/<id>/join`, `POST /api/campaigns/<id>/sessions`, `PUT/DELETE /api/campaigns/<id>/sessions/<session_id>` |
| `events_bp` | [events.py](file:///Users/Frederic/GameTableSync/GTS_app/backend/endpoints/events.py) | `GET /api/events`, `POST /api/events/<id>/attend` |
| `armylists_bp` | [armylists.py](file:///Users/Frederic/GameTableSync/GTS_app/backend/endpoints/armylists.py) | `GET/POST /api/armylists`, `GET/DELETE /api/armylists/<id>` |
| `catalog_bp` | [catalog.py](file:///Users/Frederic/GameTableSync/GTS_app/backend/endpoints/catalog.py) | `GET /api/catalog/sync-status`, `systems`, `systems/<id>/factions`, `factions/<id>/entries`; AppAdmin `POST /api/admin/catalog/sync`, `POST /api/admin/catalog/repos`, `DELETE .../repos/<id>`; Public TCG Data Sources & Card Search Proxy `GET /api/tcg/sources`, `GET /api/tcg/cards/search` |
| `admin_bp` | [admin.py](file:///Users/Frederic/GameTableSync/GTS_app/backend/endpoints/admin.py) | AppAdmin-only: `GET/POST /api/admin/users` (auto-generates safe password & emails credentials), `PUT .../sudo-role`, `PUT .../salesman-role`, `DELETE .../users/<id>`, `GET /api/admin/clubs`, `PUT .../clubs/<id>/tier`, `DELETE .../clubs/<id>`. AppAdmin + Salesman: `GET /api/admin/license-targets`, `GET /api/admin/licenses`, `POST /api/admin/licenses/trial`, `PUT/DELETE /api/admin/licenses/<id>`, `GET /api/admin/stats` |
| `contact_bp` | [contact.py](file:///Users/Frederic/GameTableSync/GTS_app/backend/endpoints/contact.py) | `POST /api/contact` (forwards landing-page contact form submissions via backend SMTP [mailer.py](file:///Users/Frederic/GameTableSync/GTS_app/backend/services/mailer.py)) |
| `announcements_bp` | [announcements.py](file:///Users/Frederic/GameTableSync/GTS_app/backend/endpoints/announcements.py) | `GET /api/feed` (logged-in dashboard feed of global + connected store announcements, events, tournaments, games), `GET/POST /api/clubs/<id>/announcements`, `DELETE /api/clubs/<id>/announcements/<id>`, `GET/POST /api/admin/announcements`, `DELETE /api/admin/announcements/<id>` (supports S3 image upload) |
| `bot_bp` | [bot.py](file:///Users/Frederic/GameTableSync/GTS_app/backend/endpoints/bot.py) | Bot-to-Backend (`X-Bot-Service-Token`): `GET /api/bot/health`, `GET /api/bot/guilds/<guild_id>`, `POST /api/bot/guilds/<guild_id>/link`, `GET /api/bot/guilds/<guild_id>/games`, `POST /api/bot/games/<id>/toggle-join`, `GET /api/bot/guilds/<guild_id>/events`, `POST /api/bot/events/<id>/toggle-attend`, `GET /api/bot/guilds/<guild_id>/tables/availability`, `POST /api/bot/tournaments/matches/<id>/hand-in`, `POST /api/bot/events/discord-hook`; Keymaster JWT proxy: `GET /api/clubs/<club_id>/discord/channels`, `GET/POST /api/clubs/<club_id>/discord/roles`, `POST /api/clubs/<club_id>/discord/provision-match` |
| `sanity_bp` | [sanity.py](file:///Users/Frederic/GameTableSync/GTS_app/backend/endpoints/sanity.py) | `GET /api/sanity` (returns `{ status: "ok", version }`) |

---

## 5. Key Dataflows

1. **Discord OAuth2 + SeaweedFS S3 Mirroring**:
   - Browser opens `/api/auth/discord/login?locale={de|en}` -> Discord consent -> `/api/auth/discord/callback` exchanges `code`, pulls avatar & banner bytes from Discord CDN, stores them in SeaweedFS S3 (`avatars/discord/...`, `banners/discord/...`) served via `/api/media/<key>`, mints a GTS JWT (`is_app_admin`, `club_roles`), and redirects to `/{locale}/auth/discord-callback` which hydrates `localStorage` via `GET /api/account/me`.
2. **Billing & Multi-Store Provisioning**:
   - Landingpage `/[locale]/pricing` fetches live pricing from `GET /api/billing/pricing`, builds checkout links (`tier`, `cycle`, `extra_stores`) -> app `/[locale]/license-checkout` posts to `POST /api/billing/checkout` (Mock mode activates synchronously; Stripe mode redirects to Stripe Checkout and persists via `POST /api/billing/webhook`). Owners can attach multiple stores up to `included_stores + extra_stores` (`POST /api/clubs`).
3. **Storefront Privacy & Custom Subdomain**:
   - `proxy.ts` rewrites `{slug}.gametablesync.com` to `/{locale}/s/{slug}` -> `GET /api/clubs/{slug}/public`. If `club.is_private` or `club.tier == 'tier_1'` (Outpost) and the viewer is not an approved member/staff, `restricted_view: true` hides address, tables, schedules, events, tournaments, and gallery.
4. **Locations & Geocoding**:
   - `GET /api/clubs` lazily geocodes up to 2 un-geocoded clubs per request via Nominatim (`GEOCODER_URL`). `/[locale]/locations` resolves user coordinates via browser Geolocation or `GET /api/geo/search?q=...`, computes client-side Haversine distances, and filters by type, radius, category (`wargaming`/`tcg`/`rpg`), game system, and current opening hours.
5. **Table Availability & Reservations**:
   - `find_available_club_tables(club_id, category, start, end)` checks `ClubTable.is_active`, category support, `ClubTableSchedule` opening/blocking rules, and non-overlap with existing `Matched` non-virtual games. Used by Game Finder, Storefront reservations (`POST /api/clubs/<id>/reservations`), and `/tables/availability`.
6. **Tournament Lifecycle**:
   - Created with `category` (`tabletop`/`tcg`), `pairing_system` (`swiss`/`ko`), and `schedule_mode` (`sync`/`async`). `generate-round` pairs Swiss non-rematches or KO bracket rounds (`seed vs reverse` R1, sequential afterwards), sets `hand_in_by`, and auto-resolves timeouts. Both players submit scores via `/hand-in`; exact matches mark `Completed` and update `UserSystemElo`; mismatches mark `Disputed` for Keymaster/Judge `/resolve`.
7. **Bidirectional Discord Bot Bridge (`GTS_discord` <-> `GTS_app/backend`)**:
   - **Discord -> Backend**: [bot.py](file:///Users/Frederic/GameTableSync/GTS_discord/bot.py) uses [backend_client.py](file:///Users/Frederic/GameTableSync/GTS_discord/backend_client.py) to authenticate slash commands (`/gts-ping`, `/link-club`, `/games`, `/events`, `/tables`, `/match-room`), interactive views (`GameActionView`, `EventAttendView`), and guild/member lifecycle hooks against `bot_bp` (`/api/bot/*`) with `X-Bot-Service-Token`.
   - **Backend -> Discord**: [services/discord.py](file:///Users/Frederic/GameTableSync/GTS_app/backend/services/discord.py) and Keymaster club routes call `GTS_discord`'s internal `aiohttp` control API ([http_server.py](file:///Users/Frederic/GameTableSync/GTS_discord/http_server.py) + [discord_ops.py](file:///Users/Frederic/GameTableSync/GTS_discord/discord_ops.py)) on `:8080` (`GET /health`, messages, threads, roles, channels, voice moves) using `DISCORD_BOT_URL` & `DISCORD_BOT_SERVICE_TOKEN`, falling back to global `.env` webhooks when configured.

---

## 6. Frontend Architecture & `@gts/ui` Design System

### 6.1 `GTS_app/frontend` Contexts & Pages

- **`AuthProvider` ([AuthContext.tsx](file:///Users/Frederic/GameTableSync/GTS_app/frontend/src/context/AuthContext.tsx))**: Syncs `token`, `is_admin`, `gts_user`, `gts_club_roles` in `localStorage` and provides the global `<LoginModal>`.
- **`ClubManagementProvider` ([ClubManagementContext.tsx](file:///Users/Frederic/GameTableSync/GTS_app/frontend/src/context/ClubManagementContext.tsx))**: Manages active store selection (`gts_selected_club_id`) and hydrates `/api/clubs/{id}/manage`, `/api/billing/licenses`, `/api/account/me`, and `/api/billing/tiers`.

| App Route | Primary Data Endpoints / Context | Purpose |
| :--- | :--- | :--- |
| `/[locale]` | `AuthContext`, `GET /api/feed`, `GET /api/dashboard/hub`, `GET /api/leaderboards` | Logged-out: Landing-style Logo & Marketing Copy; Logged-in: Role-tailored tabbed `DashboardHub` (Feed, Player Hub with per-system ELO & upcoming games, Global ELO Leaderboards per game system, plus dynamic role tabs for Store/Club Managers, Employee Shifts, Tournament Judges, and Campaign DMs). |
| `/[locale]/locations` | `GET /api/clubs`, `GET /api/geo/search` | Sidebar filter layout (`SidebarShell`) + list view of stores & clubs with distance, categories & activity. |
| `/[locale]/games/*` | `GET /api/games`, `POST .../join`, `leave`, `DELETE`, `GET /api/armylists`, `GET /api/games/systems` | Pickup Games (`Wargaming` & `TCG` only; RPGs live under Organized Play → Narrative): Sidebar (`Open`, `Mine`, `Systems -> Wargaming/TCG`) + dynamic `GameFilterBar` (system restriction filters, sorting by soonest/age/distance/points, geolocation, List/Cards toggle) + expandable `GameCard` rows/cards (category icon, store/club logo, distance pill, matchup arena) + Create/Join modals. Open views automatically hide locked/matched/full games. |
| `/[locale]/tournaments/*` | `GET /api/tournaments`, `GET /api/tournaments/{id}`, `POST/DELETE .../register` | Organized Play — Competitive (`Wargaming` + `TCG`): Sidebar (`Upcoming`, `Live`, `Archive`, `Mine`) + category tabs + `TournamentCard` + detail page (`/[locale]/tournaments/[id]`) with `TournamentDetailView` (scaling bracket/Swiss stage + per-system ELO player sidebar). |
| `/[locale]/campaigns/*` | `GET /api/campaigns`, `GET /api/campaigns/{id}`, `POST/DELETE .../join` | Organized Play — Narrative (`Wargaming` + `RPG`): Sidebar (`Upcoming`, `Live`, `Archive`, `Mine`) + category tabs + `CampaignCard` + detail page (`/[locale]/campaigns/[id]`) with `CampaignDetailView` (chapter progress, session chronicle, and participant roster). |
| `/[locale]/s/[slug]` | `GET /api/clubs/{slug}/public`, `join`, `events/{id}/attend`, `tournaments/{id}/register`, `campaigns/{id}/join`, `reservations` | Public Storefront & Subdomain page (theming presets, live/future table availability & booking, events, competitive tournaments, narrative campaigns, gallery). |
| `/[locale]/account/*` | `/api/account/{me,profile,avatar,password-mock,tournaments}`, `/api/auth/discord/url`, `/api/clubs`, `/api/tournaments/matches/{id}/{schedule,hand-in}` | Player Hub (`AccountShell`), settings, Discord verification, club memberships, async tournament score submission. |
| `/[locale]/club/*` | `ClubManagementContext` + club sub-endpoints (`tables`, `schedules`, `reservations`, `members`, `logo`, `announcements`, `events`, `admin/tournaments`, `campaigns`, `judges`, `pictures`, `bans`, `employees`, `shifts`, `billing/*`) | Store & Club Workbench (`ClubShell`): overview/onboarding, `ClubOfferingFields`, store announcements (`/[locale]/club/announcements`), table/shift planners, storefront editor, galleries, banlist, tournaments, narrative campaigns (`/[locale]/club/campaigns` via `CampaignManager`), licenses. |
| `/[locale]/account/systems/tcg` & `/[locale]/deckbuilder` | `/api/tcg/cards/search`, `POST /api/tcg/decks/import`, `GET/POST /api/decks`, `DELETE /api/armylists/<id>` | Multi-TCG Account Hub (`TcgAccountHubView`, visual deck tiles + `+ New` tile) and Master Duel–inspired 3-pane Full-Page Deckbuilder (`TcgDeckbuilderStudio`, `DeckCardDetailPane`, `DeckVisualBoardPane`, `DeckCardBrowserPane`, `DeckImportModal`) supporting all 7 TCGs (Yu-Gi-Oh!, MTG, Pokémon, One Piece, Lorcana, Flesh and Blood, Star Wars: Unlimited) with live API filtering, rules/banlist validation, Related Cards discovery, and native Import/Export (`.ydk`, `ydke://`, MTGA/Moxfield, PTCGL, OPTCGSim, Dreamborn, Fabrary, SWUDB). |
| `/[locale]/account/systems/rpg` & `/[locale]/rpg-builder` | `GET/POST/DELETE /api/rpg/characters`, `POST /api/rpg/characters/import`, `GET /api/rpg/compendium/search`, `PUT /api/campaigns/<id>/my-character` | Pen & Paper RPG Character Vault (`RpgAccountHubView`) and Full-Page Character Studio (`RpgCharacterStudio`, `RpgDiceTrayPane`, `RpgImportModal`, `RpgCompendiumDrawer`) for D&D 5e, Pathfinder 2e, Call of Cthulhu 7e, DSA 5, and Cyberpunk RED — featuring system-aware click-to-roll dice (5e Adv/Dis, PF2e 4 Degrees of Success, CoC d100 Hard/Extreme, DSA 5 3d20 FP/QS, Cyberpunk Exploding d10), external JSON Import/Export (Pathbuilder 2e, Optolith DSA 5, Dhole's House CoC, Foundry VTT 5e, Cyberpunk Companion), live Open5e/SRD Compendium drawer, and Campaign GM Screen (`RpgGmScreenPanel` in `CampaignDetailView` with Party Vitals & Initiative/Encounter Tracker). |
| `/[locale]/catalog` | `/api/catalog/{systems,sync-status,systems/{id}/factions,factions/{id}/entries}` | BSData datasheet browser using `TabbedShowcase` and `ArmyUnitDatasheet`. |
| `/[locale]/sudo-admin/*` | `/api/admin/{stats,announcements,clubs,users,licenses,licenses/trial}`, `/api/billing/tiers`, `/api/catalog/*`, `/api/tcg/{sources,cards/search}`, `/api/sanity` | Global AppAdmin workbench (`SidebarShell`): Platform Stats (`AdminStatsView`), Global Announcements (`AnnouncementManager`), Clubs & Tier Overrides, Users, Licenses & Trial Generator (`AdminTrialLicenseManager`), BSData System Sync, and Battle Companions & Character Sheets Preview Studio (`/[locale]/sudo-admin/companions` via `CompanionPreviewStudio`). |
| `/[locale]/license-checkout` | `GET /api/billing/pricing`, `POST /api/billing/checkout` | Subscription checkout confirmation flow. |
| `/[locale]/reset-password` | `POST /api/auth/password-reset/confirm` | Opens `@gts/ui` `<LoginModal>` in password-reset mode with the emailed token. |
| `/[locale]/imprint`, `/[locale]/privacy`, `/[locale]/terms` | `NEXT_PUBLIC_LANDING_URL` | Single-source-of-truth redirect routes forwarding to the canonical legal pages on `GTS_landingpage`. |

### 6.2 Shared `@gts/ui` Styling & Component Catalog

- **CSS Architecture ([packages/ui/styles/index.css](file:///Users/Frederic/GameTableSync/packages/ui/styles/index.css))**: Tokenized CSS variables (`variables.css`), theme support (`data-mantine-color-scheme="dark"|"light"`), storefront color presets (`data-gts-theme="gts|ember|gold|crimson|emerald|violet|steel"`), and modular domain sheets (`layout.css`, `marketing.css`, `components.css`, `graphics.css`, `wargaming.css`, `mtg.css`, `tournaments-and-tables.css`, `account.css`, `ui-kit.css`, `club-overview.css`, `club-modules.css`, `storefront.css`, `club-components.css`).
- **i18n Architecture (`next-intl`, 4 locales: `de`, `en`, `fr`, `pl`)**: `GTS_app/frontend/src/i18n/request.ts` merges `src/messages/{locale}.json` with modular namespaces under `GTS_app/frontend/messages/{locale}/` (`Account.json`, `Billing.json`, `ClubManager.json`, `Games.json`, `Storefront.json`, `SudoAdmin.json`). Canonical cross-app terminology: **Pickup Games** (`Parties libres` / `Gry otwarte`), **Organized Play** (`Jeu organisé`) split into **Competitive** and **Narrative**, and **Wargaming**. Verified by `npm run sync:hashes && npm run sync:audit`.
- **Component Sandbox (`GTS_landingpage/[locale]/dev`)**: Renders the complete `@gts/ui` catalog with live theme/tenant preset switching (`GTS Blue`, `Terra Gold`, `Citadel`, `Crimson`, `Gauss`), light/dark toggle, and interactive animation scrubbers across all layout, shell, marketing, matchmaking (expandable List & Card `GameCard` + `GameFilterBar`), tournament, campaign, shift planner, admin, roster, table telemetry, and 40k/MTG Battle Companion components.

---

## 7. Local Development & Environment Variables

### Running Locally

```bash
# 1. Start PostgreSQL, SeaweedFS, Flask backend, and Next.js containers
docker compose -f compose.dev.yaml up -d --build

# Or run frontends natively via npm workspaces (with backend + db running)
npm install
npm run dev            # Runs GTS_landingpage (:3000) & GTS_app/frontend (:3001) concurrently
```

### Key Environment Variables

- **Backend (`GTS_app/.env` / `.env.local`)**: `DATABASE_URL`, `JWT_SECRET_KEY`, `APP_ADMIN_EMAIL`, `APP_ADMIN_PASSWORD`, `S3_ENDPOINT`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `S3_BUCKET_NAME`, `STRIPE_MOCK_MODE`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `DISCORD_REDIRECT_URI`, `DISCORD_BOT_URL`, `DISCORD_BOT_SERVICE_TOKEN`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM_EMAIL`, `SMTP_FROM_NAME`, `SMTP_USE_SSL`, `SMTP_USE_TLS`, `CONTACT_RECEIVER_EMAIL`, `MAIL_MOCK_MODE`, `PASSWORD_RESET_EXPIRES_MINUTES`, `FRONTEND_URL`, `GEOCODER_URL`, `GITHUB_BUG_REPORT_TOKEN`, `GITHUB_BUG_REPORT_REPO`.
- **Discord Bot (`GTS_discord/.env`)**: `DISCORD_BOT_TOKEN`, `DISCORD_BOT_SERVICE_TOKEN`, `BACKEND_API_URL`, `BOT_HTTP_PORT`, `BOT_HTTP_HOST`.
- **Frontends**: `BACKEND_INTERNAL_URL` (server-side proxy destination, e.g. `http://app-backend:5000` or `http://127.0.0.1:5001`), `NEXT_PUBLIC_LANDING_URL` (canonical landing-page base URL for shared legal pages, default `http://localhost:3000`), `NEXT_PUBLIC_DISCORD_URL`.

### Two-Factor Authentication (Google Authenticator / TOTP) & Emergency Recovery

- **Enforcement Policy**:
  - **SudoAdmin (`is_app_admin`)** and **Salesman (`is_salesman`)** accounts are strictly required to enroll TOTP 2FA (Google Authenticator / any RFC 6238 app) before any `/api/admin/*` endpoint or `/sudo-admin` view is unlocked. They cannot disable 2FA themselves.
  - **Store Owners & Standard Accounts** can optionally enable/disable Google Authenticator 2FA under **Account → Settings**.
  - Once enabled on an account, 2FA is enforced on **both** Email/Password logins (`POST /api/login` → `POST /api/login/2fa`) and Discord OAuth logins (`/api/auth/discord/callback` → `/{locale}/auth/discord-callback?requires_2fa=true&mfa_token=...`).
  - Secrets are Fernet-encrypted at rest (`users.totp_secret_enc`) using `SECRET_KEY` / `JWT_SECRET_KEY`, and 8 hashed single-use recovery backup codes (`users.totp_backup_codes`) are generated on activation.
- **Resetting 2FA for a Locked-Out Store Owner / Salesman**:
  - Use the **Reset 2FA** action in `/sudo-admin/users` (`POST /api/admin/users/<user_id>/reset-2fa`, requires SudoAdmin password confirmation).
- **Emergency Server CLI Reset (Root SudoAdmin Recovery)**:
  - If the sole root SudoAdmin loses both their authenticator device and backup codes, reset 2FA directly inside the backend container on the host server:

```bash
docker compose exec app-backend python -c "from app import reset_user_2fa; reset_user_2fa('your@email.com')"
```

  - After running this command, log in as usual and `/sudo-admin` will prompt immediately to scan a fresh Google Authenticator QR code and generate new backup codes.

### In-App Bug Reporting & Feature Requests → GitHub Issues

- **Architecture & Data Flow**:
  1. **Frontend ([BugReportCard.tsx](file:///Users/Frederic/GameTableSync/packages/ui/components/shared/BugReportCard.tsx) + [BugReportSection.tsx](file:///Users/Frederic/GameTableSync/GTS_app/frontend/src/components/BugReportSection.tsx))**: Mounted in **User Account Settings** (`/{locale}/account/settings`) and **Store Owner Settings** (`/{locale}/club` → **Settings** tab). Supports switching between **Report a Bug** (`report_type = "bug"`) and **Request a Feature** (`report_type = "feature"`). Automatically collects non-sensitive client diagnostics (current route URL, viewport dimensions, mobile/native platform, locale, user agent, and active store/club context).
  2. **Privacy — Zero GitHub Links Exposed to End Users**: End users only receive a clean internal reference number (`ticket_number`, e.g. `#29`) — `github_issue_url` is stored internally in PostgreSQL and is **never** returned to client API responses or rendered in the UI.
  3. **Backend API ([bug_reports.py](file:///Users/Frederic/GameTableSync/GTS_app/backend/endpoints/bug_reports.py) + [bug_report.py](file:///Users/Frederic/GameTableSync/GTS_app/backend/models/bug_report.py))**: `POST /api/bug-reports` (`@jwt_required`, rate-limited to `5 per hour; 20 per day`) validates the payload and persists every submission in PostgreSQL (`bug_reports`, auto-migrating `report_type` on startup). Users can inspect their last 10 submissions via `GET /api/bug-reports/mine`.
  4. **GitHub REST Sync ([github_issues.py](file:///Users/Frederic/GameTableSync/GTS_app/backend/services/github_issues.py))**: Calls `POST https://api.github.com/repos/{owner}/{repo}/issues`:
     - **Bugs:** `[Bug][User]` / `[Bug][Store]` with labels `bug`, `user-report` / `store-owner-report`, `severity:*`, `area:*`.
     - **Feature Requests:** `[Feature][User]` / `[Feature][Store]` with labels `enhancement`, `feature-request`, `user-report` / `store-owner-report`, `area:*`.
     - Automatically retries without labels on HTTP 422; personal email addresses are **never** sent to GitHub.
  5. **Demo Isolation**: `demo-backend` sets `IS_DEMO_INSTANCE=true` and `GITHUB_BUG_REPORT_TOKEN=""` in [docker-compose.yaml](file:///Users/Frederic/GameTableSync/docker-compose.yaml) so demo traffic never creates real GitHub issues (`github_sync_status = "demo_skipped"`).

### Branded QR Codes, Native Sharing & Mobile UX

- **Branded Vector QR Codes (`GET /api/qr`)**: Generates crisp vector SVG QR codes (`ERROR_CORRECT_H` 30% recovery) with the centered pure-vector GameTableSync emblem (`embed_logo=True` in [totp.py](file:///Users/Frederic/GameTableSync/GTS_app/backend/services/totp.py)) for verified `store`, `tournament`, and `campaign` records. Downloadable from the Store Portal as both lossless `.svg` and captioned 1024px print-ready `.png` via [QRCodeModal.tsx](file:///Users/Frederic/GameTableSync/packages/ui/components/shared/QRCodeModal.tsx).
- **Native OS Sharing & Dynamic OpenGraph Previews**: [ShareButton.tsx](file:///Users/Frederic/GameTableSync/packages/ui/components/shared/ShareButton.tsx) invokes `navigator.share` on mobile/supported browsers (clipboard fallback on desktop) across Stores, Tournaments, Campaigns, and Pickup Games (`/[locale]/games/match/[id]` + `GET /api/games/<id>`). All four entity routes export dynamic `generateMetadata()` and 1200×630 `opengraph-image.tsx` cards via [ogHelpers.tsx](file:///Users/Frederic/GameTableSync/GTS_app/frontend/src/lib/ogHelpers.tsx) and allow guest viewing prior to login.
- **Mobile Ergonomics**: [MobileZoomGuard.tsx](file:///Users/Frederic/GameTableSync/packages/ui/components/shared/MobileZoomGuard.tsx) + locked viewport & CSS touch rules block pinch-zoom, double-tap zoom, and iOS input auto-zoom in mobile mode without breaking rapid button taps. [GameFilterBar.tsx](file:///Users/Frederic/GameTableSync/packages/ui/components/game/GameFilterBar.tsx) collapses filters on `< 768px` viewports into a compact e-commerce toolbar, removable active chips, and a slide-up bottom filter drawer.

### Stripe Billing, Subscriptions & Auto-Renew ([docs/STRIPE_SETUP.md](file:///Users/Frederic/GameTableSync/docs/STRIPE_SETUP.md))

- **Live Stripe Checkout (`POST /api/billing/checkout`)**: Supports distinct monthly and yearly recurring Price IDs via `.env` (`STRIPE_PRICE_TIER_1..4_{MONTHLY|YEARLY}` + `STRIPE_PRICE_TIER_4_EXTRA_STORE_{MONTHLY|YEARLY}`), EU/German B2B billing addresses + `tax_id_collection`, optional `STRIPE_AUTOMATIC_TAX`, and localized return URLs (`/{locale}/club/licenses?checkout=success` / `/{locale}/license-checkout?canceled=1`).
- **Subscription Proration & Auto-Renew**:
  - `PUT /api/billing/licenses/<id>/upgrade` and `POST /api/billing/licenses/add-slot` call `stripe.Subscription.modify(..., proration_behavior="create_prorations")` in live mode (rejecting free upgrades on trials/manual licenses).
  - `PUT /api/billing/licenses/<id>/auto-renew` toggles `cancel_at_period_end` directly from `/club/licenses` alongside `POST /api/billing/portal` (Stripe Customer Billing Portal).
  - `POST /api/billing/webhook` handles `checkout.session.completed`, `customer.subscription.{created,updated,deleted}`, `invoice.paid`, and `invoice.payment_failed`.
- See **[docs/STRIPE_SETUP.md](file:///Users/Frederic/GameTableSync/docs/STRIPE_SETUP.md)** for the full step-by-step Stripe Dashboard, Customer Portal, Webhook, `.env`, and Stripe CLI verification guide.
- **Enabling Live GitHub Issue Creation on the Server**:
  1. Open your **GitHub Account Settings** (click your profile avatar in the top-right corner → **Settings** — *not* Repository Settings) → scroll to the bottom of the left sidebar → **Developer settings → Personal access tokens → Fine-grained tokens → Generate new token** (or go directly to `https://github.com/settings/personal-access-tokens/new`).
  2. Set **Repository access** to **Only select repositories** → `FredNoonienSingh/GameTableSync`.
  3. Under **Repository permissions**, set **Issues** to **Read and write** (leave every other permission at *No access*).
  4. Add the token to your server `.env` (never commit `.env` to Git):

```env
GITHUB_BUG_REPORT_TOKEN=github_pat_...
GITHUB_BUG_REPORT_REPO=FredNoonienSingh/GameTableSync
```

  5. Apply on the server:

```bash
docker compose up -d --build --force-recreate app-backend app-frontend
```

  6. **Troubleshooting**: If `github_sync_status` is `"not_configured"`, check that `GITHUB_BUG_REPORT_TOKEN` is loaded into `gts-app-backend`; if `"failed"`, inspect `docker compose logs app-backend` for HTTP `401` (expired/invalid token) or `403` (missing `Issues: Read and write` permission).

---

## 8. Automated Test Suite, GitHub Actions CI & `main` Branch Protection

### Running Tests & Linters Locally

```bash
# 1. Monorepo static checks (4-locale i18n parity, secret/env guardrails, Mantine v9, dependency alignment)
npm test

# 2. Frontend ESLint + TypeScript typecheck
npm run lint
npm run typecheck

# 3. Backend Python unit & PostgreSQL integration tests
cd GTS_app/backend
pip install -r requirements.txt -r requirements-dev.txt
pytest -v                       # Runs unit tests; set DATABASE_URL=postgresql://... to include live DB integration tests

# 4. Discord bot tests (i18n parity, translator kwarg safety, byte-compile)
cd GTS_discord
pytest -v
```

### GitHub Actions CI Pipeline ([.github/workflows/ci.yml](file:///Users/Frederic/GameTableSync/.github/workflows/ci.yml))

Every pull request and push to `main` or `dev` automatically runs four parallel jobs plus a single merge gate:

| Job | What It Verifies |
| :--- | :--- |
| **`Static Checks & Monorepo Tests`** | `node --test tests/*.test.mjs` (4-locale i18n key + placeholder parity across App, Landingpage, and Discord; zero tracked `.env`/secrets; no hardcoded localhost URLs; Mantine v9 prop checks; workspace dependency alignment; blog image uniqueness), `ruff check`, Python `compileall`, and `docker compose config --quiet` on prod & dev Compose files. |
| **`Frontend Lint, Typecheck & Build`** | `eslint` + `tsc --noEmit` + full production `next build` on both `GTS_app/frontend` and `GTS_landingpage`. |
| **`Backend Tests (PostgreSQL 16)`** | Spins up a real `postgres:16-alpine` service container and runs `pytest -v` covering TOTP 2FA & backup codes, SudoAdmin mandatory 2FA + CLI reset, QR codes & allowlist, public unauthenticated storefronts, seasonal league scoring, and Bug Reports + mocked GitHub Issues API. |
| **`Discord Bot Tests`** | Runs `GTS_discord/tests/` verifying 4-locale catalog parity, `t(guild_id, ...)` kwarg collision safety, and Python compilation. |
| **`CI Gate (Required for main)`** | Aggregates all 4 jobs into one required status check. |

### Blocking Merges into `main` on GitHub

To enforce that no PR can merge into `main` unless linting, tests, and builds pass:

1. Open your GitHub repository → **Settings → Branches** (or **Rules → Rulesets**).
2. Add a branch protection rule for `main`.
3. Enable **Require a pull request before merging**.
4. Enable **Require status checks to pass before merging** (and optionally **Require branches to be up to date before merging**).
5. Search for and add **`CI Gate (Required for main)`** (or select all 4 individual jobs).
6. Save changes.

### Automatic Production Deployment via SSH ([.github/workflows/deploy.yml](file:///Users/Frederic/GameTableSync/.github/workflows/deploy.yml))

Every push or merged PR into `main` automatically deploys to the production VPS **only after** `CI — Lint, Test & Build` succeeds (it can also be triggered manually via **Actions → Deploy Production (SSH) → Run workflow**, with optional single-service rebuild or `--no-cache`).

- **What the pipeline executes over SSH**:
  1. `git fetch origin main && git checkout main && git pull --ff-only origin main` (preserves all server-side untracked `.env` files).
  2. Exports `GIT_COMMIT_HASH` from the deployed commit so `/api/sanity` and SudoAdmin display the live build hash.
  3. Validates `docker compose config --quiet` and runs `docker compose up -d --build --remove-orphans`.
  4. Runs a 60-second post-deploy health check against `app-backend` (`/api/sanity`) and prints container logs if it fails.
  5. Prunes dangling Docker images (`docker image prune -f`) to keep VPS disk usage clean.
- **One-time Server & GitHub Setup**:
  1. On your production server (`gtsadmin@GTS-1`), generate a dedicated ED25519 deploy key and authorize it:

```bash
ssh-keygen -t ed25519 -C "github-actions-gts-deploy" -f ~/.ssh/gts_github_deploy -N ""
cat ~/.ssh/gts_github_deploy.pub >> ~/.ssh/authorized_keys
chmod 600 ~/.ssh/authorized_keys
cat ~/.ssh/gts_github_deploy   # Copy this full private key into GitHub Secret SSH_PRIVATE_KEY
```

  2. In GitHub → **Settings → Secrets and variables → Actions** (or under the **`production`** Environment), add:
     - `SSH_HOST` — Server IP or hostname (e.g. your VPS IP)
     - `SSH_USER` — SSH user (e.g. `gtsadmin`)
     - `SSH_PRIVATE_KEY` — The full contents of `~/.ssh/gts_github_deploy`
     - `SSH_PORT` *(optional, defaults to `22`)*
     - `DEPLOY_PATH` *(optional, defaults to `~/GameTableSync`)*
     - `SSH_KNOWN_HOSTS` *(optional; output of `ssh-keyscan -H <SSH_HOST>` to pin the server host key)*

---

## 9. Current Known Follow-Ups

1. **GitHub Branch Protection & Deploy Secrets**: Enable branch protection on `main` requiring `CI Gate (Required for main)`, add SSH deploy secrets (`SSH_HOST`, `SSH_USER`, `SSH_PRIVATE_KEY`), and add `GITHUB_BUG_REPORT_TOKEN` to server `.env`.
2. **Go-Live Commercial Cutover (01.01.2027)**: Switch Stripe to live keys (`STRIPE_MOCK_MODE=false`) and retire the `demo-backend` / `demo-db` services once the pre-launch demo window ends.
3. **Frontend Polish & Backlog**: Unify `TcgAccountHubView` / `RpgAccountHubView` action bars, add collapsible mobile filter drawer to `GameFilterBar`, wrap remaining wide club tables in `Table.ScrollContainer`, and wire Battle Companion launch shortcuts into `/account/games`.
