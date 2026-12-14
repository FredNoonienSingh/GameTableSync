# GameTableSync — Discord Integration & Interaction Map

> Comprehensive audit of **what already exists** in `GTS_discord/` and `GTS_app/backend/`, every **user interaction worth mapping to Discord**, the **shared bidirectional comment/chat mirroring engine** (for Pick-Up Games, Announcements, Events, Tournaments, and Campaigns), and a prioritized implementation roadmap.

---

## 1. Current State Inventory (What Already Exists)

### Infrastructure & Bridge
| Layer | Status | Location | Notes |
| :--- | :--- | :--- | :--- |
| Bot core (`discord.py >= 2.4`) | ✅ Built | `GTS_discord/bot.py` | Intents enabled in code (`members`, `voice_states`, `message_content`). Needs real `DISCORD_BOT_TOKEN` & Portal intent toggles. |
| Internal HTTP Control API (Bot side) | ✅ Built | `GTS_discord/http_server.py` | Authenticated via `X-Bot-Service-Token`. Exposes messages, threads, roles, channels, voice moves. |
| Backend → Bot Bridge | ✅ Built | `GTS_app/backend/services/discord.py` | Full wrappers for channels, roles, threads, messages, voice moves + legacy webhook fallbacks. |
| Bot → Backend API | ✅ Built | `GTS_app/backend/endpoints/bot.py`, `GTS_discord/backend_client.py` | Health, guild link, game list/toggle-join, event list/toggle-attend, table availability, match score hand-in, discord hook receiver. |
| Staff Discord Proxies | ✅ Built | `GTS_app/backend/endpoints/bot.py` | List guild channels/roles & provision private match role + voice/text room. |
| Production Docker Service | ✅ Built | `docker-compose.yaml` | Active in prod; commented out in `compose.dev.yaml`. |
| Background Job Queue (Redis + RQ) | ✅ Built | `GTS_app/backend/services/queue.py` | Ready to offload Discord webhook/mirroring calls so Flask requests never block. |

### Existing Database Discord Fields
- **`User` (`models/user.py`)**: `discord_id` (snowflake), `discord_account`, `discord_global_name`
- **`Club` (`models/club.py`)**: `discord_guild_id`, `discord_invite_url`, `discord_config` (JSONB)
- **`Game` (`models/game.py`)**: `discord_message_id` *(missing `discord_thread_id`)*
- **`Event` (`models/event.py`)**: `discord_message_id` *(missing `discord_thread_id`)*
- **`Tournament` (`models/tournament.py`)**: `discord_thread_id`; **`TournamentMatch`**: `discord_message_id`
- **`Announcement` (`models/announcement.py`)**: ❌ None yet
- **`Campaign` / `CampaignSession` (`models/campaign.py`)**: ❌ None yet

### Existing Cross-Cutting Gaps (Blocking Production Use)
1. **No `on_message` / `on_message_edit` / `on_message_delete` listeners** in `GTS_discord/bot.py` (cannot read replies or mirror chat yet).
2. **Non-persistent Views:** `GameActionView` and `EventAttendView` use `timeout=900` (15 min) and no `custom_id` → buttons break after 15 minutes or bot restart. Must migrate to `discord.ui.DynamicItem` (`timeout=None`).
3. **No Webhook sender for user-impersonated mirroring** in `discord_ops.py` (needed so GTS comments appear in Discord under the GTS user's display name + avatar).
4. **No `Club.discord_config` UI/validation** for mapping per-club channels (`gamefinder_forum_id`, `gamefinder_panel_channel_id`, `announcements_channel_id`, `events_channel_id`, `tournaments_forum_id`, `campaigns_forum_id`, `staff_channel_id`, `linked_role_id`).
5. **No `MirroredComment` table or GTS frontend comment/chat component** yet.

---

## 2. Shared Foundation: Bidirectional Comment & Chat Mirroring Engine

Used uniformly across **Pick-Up Games**, **Announcements**, **Events**, **Tournaments**, and **Campaigns**.

### Data Model (New)
- **Add `discord_thread_id` + `discord_message_id` + `discord_channel_id`** to `Game`, `Announcement`, `Event`, `Campaign` (and keep on `Tournament`).
- **New `MirroredComment` table (`models/comment.py`):**
  - `id` (UUID), `entity_type` (`game | announcement | event | tournament | campaign`), `entity_id` (UUID, indexed)
  - `user_id` (nullable FK → `users.id`; populated for GTS users or linked Discord users)
  - `external_author_name`, `external_author_avatar`, `external_discord_user_id` (for unlinked Discord commenters or fallback display)
  - `content` (Text), `attachments` (JSONB list of image/file URLs)
  - `source` (`gts | discord`)
  - `discord_channel_id`, `discord_message_id` (unique, indexed for edit/delete sync)
  - `created_at`, `edited_at`, `deleted_at`

### Sync Flow
1. **Discord → GTS:**
   - `bot.py` listens to `on_message`, `on_message_edit`, `on_message_delete` inside threads.
   - **Loop guard:** Ignore `message.author.bot` and `message.webhook_id is not None`.
   - Calls `POST /api/bot/comments/inbound` → Backend resolves `(entity_type, entity_id)` by `discord_thread_id`, resolves `user_id` via `User.discord_id` if linked, stores `MirroredComment`, and publishes an event on Redis (for live GTS UI updates).
2. **GTS → Discord:**
   - User posts/edits/deletes a comment on GTS (`POST/PATCH/DELETE /api/comments`).
   - Backend enqueues a job via `services/queue.py` (`enqueue_job`) → calls Bot HTTP API `POST /guilds/{guild_id}/threads/{thread_id}/webhook-message`.
   - Bot ensures the thread is unarchived (`thread.edit(archived=False)` if needed), reuses/creates a single channel Webhook on the parent Forum/Text channel, and sends the message with `username=user.display_name`, `avatar_url=user.avatar_url`, `thread=thread` → stores returned `discord_message_id`.
3. **Account-Link Gate Policy:**
   - **Control panels (buttons/modals/wizards):** Strictly require a linked GTS account (`User.discord_id`). Unlinked clickers get an ephemeral message with a 1-click Link Account button.
   - **Reading & chatting in threads:** Configurable per club (`allow_unlinked_chat: true | false`) — either anyone in the server can chat (mirrored to GTS with their Discord name/avatar) or restricted via an auto-assigned `GTS Linked` role.

---

## 3. Complete User Interaction Map (Feature by Feature)

### A. Pick-Up Games / Game Finder (`games.py`, `Game`, `GamePlayer`)

| User Interaction | Direction | Exists Today? | What Needs to Be Done |
| :--- | :--- | :--- | :--- |
| **Pinned `#find-a-game` Control Panel** (`🎲 Create Pick-Up Game`) | Discord → GTS | ❌ Not built | Add `/setup-gamefinder-panel` admin command + persistent `DynamicItem` button. Checks `discord_id` link before launching wizard. |
| **Interactive Game Creation Wizard** (System, Format, Points, Date/Time Slot picker, Notes Modal) | Discord → GTS | ❌ Not built | Build ephemeral multi-step `discord.ui.View` (cascading Select menus for next 21 days + club opening time slots from `/tables/availability`, plus `Modal` for description/army). Add `POST /api/bot/guilds/{guild_id}/games` endpoint. |
| **Auto-create Forum Post per Game** (with Tags: System, `Open`/`Matched`, Points) | GTS ↔ Discord | 🟡 Partial (`create_game_webhook` posts plain message; `create_forum_or_text_thread` exists) | Add `Game.discord_thread_id`. Update `create_game_webhook` to create a Forum Post with starter Game Card embed + persistent Control Panel buttons + auto-tags. |
| **Join / Leave Game** (1-tap button on Forum Post) | Discord → GTS | 🟡 Partial (`POST /api/bot/games/{id}/toggle-join` & `GameActionView` exist, but timeout=900) | Convert to persistent `DynamicItem(custom_id="gts:game:join:<id>")`. Auto-update Forum Post embed + swap `Open` ↔ `Matched` tag + enforce linked-account check. |
| **Edit / Reschedule / Cancel Game** (Host-only panel button) | Discord → GTS | ❌ Not built | Add persistent `Manage Game` button (verifies `game.created_by_id == user.id`) → ephemeral controls to cancel, lock, or reschedule; archive/lock Forum Post on cancel/completion. |
| **Pick-Up Game Chat Mirroring** (Forum thread ↔ GTS Game detail) | Bidirectional | ❌ Not built | Wire `Game.discord_thread_id` into shared `MirroredComment` engine + add chat panel to GTS frontend Game view. |
| **Keymaster Table Approval** (Approve/Deny physical game) | Discord → GTS | ❌ Not built | Post approval card to club's `#staff` channel with `✅ Approve Table` / `❌ Deny` buttons (checks `is_club_keymaster`) → updates `Game.is_approved` & refreshes Forum Post. |
| **Auto Voice Room for Matched Virtual Games** | GTS → Discord | 🟡 Partial (`provision-match` endpoint & `/match-room` exist) | Optional button on matched game post (`🎙️ Open Match Room`) or auto-trigger when virtual game hits `Matched`. |

---

### B. Announcements (`announcements.py`, `Announcement`)

| User Interaction | Direction | Exists Today? | What Needs to Be Done |
| :--- | :--- | :--- | :--- |
| **Publish Club Announcement to Discord** (Text/Announcement channel + auto-created Discussion Thread) | GTS → Discord | ❌ Not built | Add `discord_channel_id`, `discord_message_id`, `discord_thread_id` to `Announcement`. On create/edit/delete in `announcements.py`, enqueue bot call to post rich embed (with image + club color) and open a linked Discussion Thread (`msg.create_thread`). |
| **Create Announcement from Discord** (Staff `/announce` command + Modal) | Discord → GTS | ❌ Not built | Optional `/announce` slash command (checks `is_club_keymaster` / `can_manage_club_events`) → Modal (Title, Body, Pinned) → creates `Announcement` in GTS and mirrors to Discord. |
| **Mirrored Announcement Comments** (Discord thread ↔ GTS Announcement feed) | Bidirectional | ❌ Not built | Wire `Announcement.discord_thread_id` into shared `MirroredComment` engine + add expandable comment drawer/section to GTS `DashboardFeed` / Announcement cards. |
| **Pin / Unpin Sync** | GTS → Discord | ❌ Not built | Sync `Announcement.is_pinned` with Discord `message.pin()` / `unpin()`. |

---

### C. Club Events (`events.py`, `club.py`, `Event`)

| User Interaction | Direction | Exists Today? | What Needs to Be Done |
| :--- | :--- | :--- | :--- |
| **Post & Update Event Card in Discord** | GTS → Discord | 🟡 Partial (`create/update_event_webhook` exist) | Add `Event.discord_thread_id`. Attach persistent RSVP button + auto-create Discussion Thread (or Forum Post). |
| **RSVP / Leave Event** (1-tap button) | Discord → GTS | 🟡 Partial (`toggle-attend` API & `EventAttendView` exist, timeout=900) | Convert to persistent `DynamicItem(custom_id="gts:event:rsvp:<id>")`, live-edit embed attendee count/list on click. |
| **Mirrored Event Comments** (Q&A, carpooling) | Bidirectional | ❌ Not built | Wire `Event.discord_thread_id` into shared `MirroredComment` engine + add comment section in GTS Event view. |
| **Sync with Native Discord Scheduled Events** | GTS → Discord | ❌ Not built | Optional: call `guild.create_scheduled_event(...)` so club events appear in Discord's top-left server Events calendar! |

---

### D. Tournaments (`tournaments.py`, `Tournament`, `TournamentMatch`)

| User Interaction | Direction | Exists Today? | What Needs to Be Done |
| :--- | :--- | :--- | :--- |
| **Tournament Overview Forum Thread & Round Pairings** | GTS → Discord | ✅ Built (`ensure_tournament_forum_thread`, `post_tournament_round_to_discord`, `update_tournament_match_widget`, `post_tournament_reminder_to_discord`) | Enhance match widgets with persistent action buttons (currently embed-only). |
| **Tournament Registration & Check-in** | Discord → GTS | ❌ Not built | Add `✅ Register / Drop` and `🎟️ Check In` persistent buttons on Tournament Overview post + `POST /api/bot/tournaments/{id}/register` & `/check-in`. |
| **Submit Match Score via Modal** | Discord → GTS | 🟡 Half-built (`POST /api/bot/tournaments/matches/{id}/hand-in` & `backend_client.submit_match_score` **already exist!**) | Wire a persistent **`📊 Report Score`** button on each match embed → opens `discord.ui.Modal` (`My Score`, `Opponent Score`) → calls `submit_match_score`. |
| **Call a Judge** | Discord → GTS | ❌ Not built | Add **`⚖️ Call Judge`** button on match widgets → pings `TournamentJudge` users / staff role in `#staff` or thread with table number. |
| **Auto-Assign Tournament Role & Voice Pods** | GTS → Discord | 🟡 Partial (`provision-match` exists) | Auto-create tournament participant role on start, assign to registered players, and optionally provision round voice pods. |
| **Tournament Thread Discussion Mirroring** | Bidirectional | ❌ Not built | Wire `Tournament.discord_thread_id` into shared `MirroredComment` engine. |

---

### E. Campaigns (`campaigns.py`, `Campaign`, `CampaignSession`)

| User Interaction | Direction | Exists Today? | What Needs to Be Done |
| :--- | :--- | :--- | :--- |
| **Campaign Forum Thread & Role** | GTS → Discord | ❌ Not built | Add `discord_thread_id`, `discord_role_id` to `Campaign`. Auto-create Forum Post + private/mentionable campaign role when a campaign is created. |
| **Join / Leave Campaign** | Discord → GTS | ❌ Not built | Persistent button on Campaign post → registers `CampaignParticipant` + assigns campaign Discord role. |
| **Session Announcements & Attendance RSVP** | GTS ↔ Discord | ❌ Not built | Post each `CampaignSession` in the campaign thread with `✅ Attending / ❌ Can't Make It` buttons + `<t:ts:F>` timestamp. |
| **Campaign Thread Chat Mirroring** (Narrative recaps, banter) | Bidirectional | ❌ Not built | Wire `Campaign.discord_thread_id` into shared `MirroredComment` engine + GTS Campaign detail chat. |

---

### F. Tables, Membership, Roles & Staff Ops (`club.py`, `ClubMember`, `ClubBan`, `ClubEmployeeShift`)

| User Interaction | Direction | Exists Today? | What Needs to Be Done |
| :--- | :--- | :--- | :--- |
| **Check Table Availability (`/tables`)** | Discord → GTS | ✅ Built (`/tables` slash command + `/tables/availability` API) | Optionally add date/time dropdowns to `/tables` and a `Reserve Table` button. |
| **Auto-Sync `GTS Linked` & Club Member Roles** | GTS → Discord | 🟡 Partial (`bot_assign_role` / `bot_remove_role` & `on_member_join` hook exist) | When a user links Discord or gets approved as a `ClubMember`, auto-assign configured `linked_role_id` / `member_role_id`. On `on_member_join`, check if they're already a GTS member and auto-assign roles. |
| **Club Join Request Approval (Staff)** | Discord → GTS | ❌ Not built | Post pending `ClubMember` join requests to `#staff` with `✅ Approve` / `❌ Decline` buttons. |
| **Club Ban Sync** | GTS → Discord | ❌ Not built | When banned in GTS (`ClubBan`), optionally strip club roles or notify `#staff` (never auto-ban on Discord without explicit club opt-in). |
| **Shift Reminders & Time-Off Alerts (Staff)** | GTS → Discord | ❌ Not built | Post shift reminders / `ClubEmployeeTimeOffRequest` approval buttons in `#staff` channel. |
| **Club Discord Settings UI (Web)** | GTS Web | ❌ Not built | Add a "Discord Integration" tab in `/club/*` using the existing `/api/clubs/{id}/discord/channels` and `/roles` endpoints so club owners can pick their Forum/Announcement/Staff channels and Roles from dropdowns + 1-click Bot Invite button. |

---

## 4. Recommended Implementation Order

### Phase 0 — Bot Go-Live & Persistent Core (~0.5 day)
- Configure Discord Developer Portal (Bot Token, Privileged Intents, OAuth2 Invite URL, Application Emojis).
- Set `DISCORD_BOT_SERVICE_TOKEN` across backend & bot; uncomment `discord-bot` in `compose.dev.yaml` for local testing.
- Upgrade `GameActionView` & `EventAttendView` to persistent `DynamicItem` (`timeout=None`).
- Add `Club` Discord channel/role mapping UI in `/club/*` (using existing `/discord/channels` & `/discord/roles` proxies).

### Phase 1 — Shared Comment Mirroring Engine + Announcements (~1–1.5 days)
- Add `MirroredComment` model + `/api/comments` & `/api/bot/comments/inbound` endpoints.
- Add Webhook posting helper (`send_thread_webhook_message`) + `on_message` / `on_message_edit` / `on_message_delete` listeners in `GTS_discord/`.
- Wire **Announcements** (`Announcement` → Discord channel + auto-thread + mirrored comments in GTS UI).

### Phase 2 — Pick-Up Game Finder Widget & Forum Posts (~1.5 days)
- Add `Game.discord_thread_id` + `POST /api/bot/guilds/{guild_id}/games`.
- Build `#find-a-game` pinned Control Panel + linked-account gate + ephemeral Game Creation Wizard (dropdowns + date/time picker + modal).
- Switch `create_game_webhook` to create Forum Posts with auto-tags (`Open`/`Matched`), persistent Control Panel (`Join/Leave`, `Manage`), and mirrored game chat.

### Phase 3 — Tournaments, Events, Campaigns & Staff Ops (~1–2 days)
- Wire Tournament **`Report Score` Modal** (backend endpoint already exists!), registration/check-in buttons, and `Call Judge`.
- Wire Event & Campaign Forum/Thread sync + mirrored comments + RSVP buttons.
- Wire Keymaster table approval & `GTS Linked` / Club Member role auto-sync.

### Phase 4 — Visual GTS Polish (Optional, ~0.5–1 day)
- Upload GTS Application Emojis (system icons, dice, badges) for all buttons & dropdowns.
- Generate Pillow PNG **GTS Game Card Banners** (Orbitron font + club white-label colors) via `rq-worker` + SeaweedFS cache.
