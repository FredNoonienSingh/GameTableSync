# GameTableSync — Full App Audit, Inaccessible Functions & User Journeys

> Generated from a full static cross-reference of all **56 Next.js App Router pages** (`GTS_app/frontend`), **100+ Flask API endpoints** (`GTS_app/backend`), and shared UI components (`packages/ui`).

---

## 1. Problems & Bugs Found (Prioritized)

### 🔴 High Severity / Functional Bugs
| # | Problem | Location | Impact |
|---|---|---|---|
| **1** | **`AppHeader` kicks `fr` and `pl` users back to `/en`** | `packages/ui/components/app/AppHeader.tsx` (lines 87, 137, 238) | `SUPPORTED_LOCALES = ['en', 'de']` forces `resolvedLocale = 'en'` for French and Polish. Clicking **any** link in the top header (`Dashboard`, `Pickup Games`, `Tournaments`, `Campaigns`, `Locations`, `Account`, `Club Management`, `Sudo Admin`) silently redirects French/Polish users to `/en/...`. |
| **2** | **20 binary `isDe ? ... : ...` UI ternaries** | `GTS_app/frontend/src/app/[locale]/games/CreateChallengeModal.tsx` (L363, 380, 426), `packages/ui/components/game/GameFilterBar.tsx` (L272, 286), `packages/ui/components/gamefinder/GameCard.tsx` (L148–167) | Violates i18n rule; French (`fr`) and Polish (`pl`) users see untranslated English labels on Pickup Game cards, filters, and the Challenge Creation modal. |
| **3** | **Hardcoded German error fallbacks** | `GTS_app/frontend/src/app/[locale]/account/settings/page.tsx` (L74, 83, 88, 114, 123, 128, 156), `club/layout.tsx` (L79), `account/layout.tsx` (L29, 69) | Non-German users see German fallback strings (`"Fehler beim Speichern..."`, `"Kommandant"`) when requests fail or display names are empty. |

### 🟡 Medium Severity / UX & Architecture Gaps
| # | Problem | Location | Impact |
|---|---|---|---|
| **4** | **No Personal/Virtual Campaign Creation UI for regular players** | `GTS_app/frontend/src/app/[locale]/campaigns/CampaignsBoard.tsx` | Backend `POST /api/campaigns` supports `club_id: null` (virtual/private campaigns), but the only campaign creation UI lives inside `/club/campaigns` (requires Club Owner/Keymaster role). Regular players cannot start an online RPG or friend-group Necromunda campaign. |
| **5** | **Companion Studios buried 3–4 clicks deep** | `AppHeader.tsx` & Dashboard (`/`) | `/deckbuilder`, `/rpg-builder`, `/necromunda`, and `/wargaming-campaign` are only reachable via `Avatar Menu → Account → Systems → [Category] → Studio`. Adding a quick **Builders / Companions** shortcut in `AppHeader` or Dashboard would cut discovery friction dramatically. |
| **6** | **37 duplicated `localStorage.getItem('token')` calls** | `account/layout.tsx`, `account/page.tsx`, `account/settings/page.tsx`, `account/systems/{rpg,tcg}/page.tsx`, `account/tournaments/page.tsx`, `club/page.tsx`, `club/pictures/page.tsx` | Violates `AGENTS.md` Rule 4; should import `getAuthToken` / `authHeaders` from `GTS_app/frontend/src/lib/apiClient.ts`. |
| **7** | **Static inline `style={{...}}` in non-animation UI** | `GTS_app/frontend/src/app/[locale]/account/tournaments/page.tsx` (L276, 324), `packages/ui/components/account/AccountSectionOutline.tsx` (L39) | Violates `AGENTS.md` Rule 2; should use semantic `.gts-*` classes. *(Note: the remaining ~60 `style={{...}}` occurrences are dynamic animation properties in `packages/ui/components/animations/`, which are allowed exceptions.)* |
| **8** | **Inconsistent API base URL in Staff Portal** | `GTS_app/frontend/src/app/[locale]/staff/page.tsx` (L28) | Prepends `NEXT_PUBLIC_API_URL` instead of using relative `/api/...` paths like the rest of the app. |

---

## 2. Inaccessible & Orphaned Functions

### A. Frontend Pages With No (or Hidden) Navigation Path
| Route | What It Does | Current Status | Recommendation |
|---|---|---|---|
| **`/[locale]/catalog`** | Full BSData Unit & Rules Catalog Browser (synced from GitHub repos) | **Completely Orphaned** — zero links anywhere in `AppHeader`, `AccountShell`, `Dashboard`, or `WargamingAccountHubView`. | Link from **Wargaming Account Hub** (`/account/systems/wargaming`) and/or `AppHeader`. |
| **`/[locale]/staff`** | Employee Shift Schedule, Colleague Shifts & Time-Off Portal | **Semi-Hidden** — only linked from a conditional duty card on `/` (`RoleDutyPanels.tsx`), missing from `AppHeader` avatar dropdown. | Add a conditional **"Staff Portal"** item in `AppHeader`'s avatar menu whenever the user has an active employment. |
| **`/[locale]/license-checkout`** | Club / Store Subscription Checkout (Single & Multi-Host Tiers) | **External-Only Entry** — only reachable from `GTS_landingpage/pricing`. Logged-in players inside `GTS_app` have no button to upgrade/open a Club. | Add a **"Register Your Club / Store"** CTA inside `/account/clubs` pointing to `/license-checkout`. |
| **`/[locale]/gamefinder`** & **`/[locale]/tournament`** | Legacy URLs | Clean Next.js `redirect()` wrappers to `/games` and `/tournaments`. | Keep for backwards compatibility with old bookmarks. |

### B. Backend Endpoints With Zero Frontend UI
| Method & Endpoint | Backend File | Purpose | Status |
|---|---|---|---|
| `POST /api/admin/game-systems`<br>`DELETE /api/admin/game-systems/<id>`<br>`POST /api/admin/game-systems/<id>/restrictions`<br>`DELETE /api/admin/game-systems/restrictions/<id>` | `endpoints/games.py` | Full Sudo-Admin CRUD for `GameSystemConfig` and custom Pickup-Game restrictions (e.g., Mission Pack, Format, Legends Allowed). | **Inaccessible** — `/sudo-admin/system` only shows GitHub BSData Catalog Sync; there is no UI to create/edit/delete pickup game systems or restrictions. |
| `POST /api/clubs/<id>/discord/provision-match` | `endpoints/bot.py` | Creates a dedicated Discord thread/channel for a club match. | **Inaccessible from Web UI** — no button in Club Management or Tournament Matches triggers it. |
| `GET /api/factions/structure` | `endpoints/games.py` | Returns legacy faction tree from `factions.json`. | **Unused Legacy Endpoint** — safe to deprecate or remove if unused by mobile/bot. |
| `GET/POST /api/bot/*`, `POST /api/billing/webhook`, `GET /api/media/<key>` | `bot.py`, `club.py`, `auth.py` | Service-to-service (Discord Bot, Stripe Webhook, S3 Media Proxy). | **Expected** — intentionally not called directly by browser `fetch()`. |

---

## 3. Complete User Journeys by Branch

### Branch 1: Guest / Public Visitor
1. **Entry**: Lands on `GTS_landingpage` (`:3000`) or directly on `GTS_app` (`:3001/[locale]`).
2. **Explore Locations**: Clicks **Locations** (`/locations`) → browses public stores & clubs with distance/city filter → clicks a venue to open its public storefront (`/s/[slug]`) showing tables, events, tournaments, pictures & announcements.
3. **Authentication**: Clicks **Login** in `AppHeader` → signs in with email/password, registers a new account, uses **Discord OAuth** (`/api/auth/discord/login` → `/auth/discord-callback`), or resets password via `/reset-password`.
4. **Legal & Error Handling**: Footer links to `/imprint`, `/privacy`, `/terms`; any invalid URL renders the interactive D20 404 page (`NotFoundView`).

### Branch 2: Pickup Games Branch (`/games`)
1. **Browse Open Challenges**: `AppHeader → Pickup Games` (`/games`) or category sub-views (`/games/wargaming`, `/games/tcg`).
2. **Filter**: Filters by **any of the 24 systems** (`SPIELSYSTEM`), Venue (`Club / Virtual`), Max Points, Date Range, Distance, and dynamic system restrictions.
3. **Create Challenge**: Clicks **Create Challenge** → chooses system, format (`1v1` / `2v2` / `FFA` / `Commander`), club & table (or Virtual), attaches an uploaded Army List (for wargames), sets restrictions → publishes to `/games` and club Discord feed.
4. **Join & Play**: Another player clicks **Join** (`JoinChallengeModal`) → status moves to `Matched` → visible under `/games/mine` → players submit final score via `POST /api/games/<id>/result` to update ELO.

### Branch 3: Organized Play — Competitive Tournaments (`/tournaments`)
1. **Discovery**: `AppHeader → Organized Play → Competitive` (`/tournaments` Upcoming, `/tournaments/live`, `/tournaments/archive`, `/tournaments/mine`).
2. **Registration**: Opens `/tournaments/[id]` → registers (attaching an Army List if required) or withdraws before start.
3. **Live Rounds**: Views Swiss/Bracket pairings (`TournamentMatchupGraphic`) and standings (`TournamentStandingsTable`), schedules async match tables (`PUT /api/tournaments/matches/<id>/schedule`), and hands in match scores (`POST /api/tournaments/matches/<id>/hand-in`).
4. **Dispute Resolution**: Judges / TOs resolve disputed matches via `/club/tournaments` (`POST /api/admin/tournaments/matches/<id>/resolve`) and generate the next round.

### Branch 4: Organized Play — Narrative Campaigns (`/campaigns`)
1. **Discovery**: `AppHeader → Organized Play → Narrative` (`/campaigns` Registration, `/campaigns/live`, `/campaigns/archive`, `/campaigns/mine`).
2. **Join & Link Roster**: Opens `/campaigns/[id]` → joins campaign → links their **Necromunda Gang**, **Wargaming Campaign Force**, **Uploaded Army List**, or **RPG Character Sheet** (`PUT /api/campaigns/<id>/my-character` / `my-force`).
3. **Archetype Command Board**: Views (and GM edits via `PUT /api/campaigns/<id>/archetype-state`) the tailored board for the campaign's archetype:
   - *Skirmish & Sports Leagues*: Cycle phase & League/Turf standings
   - *Army Narrative*: Supply cap & Strategic Hex/Sector Map
   - *Mission Tree*: Branching Mission Nodes (`Win → M2A / Loss → M2B`)
   - *Heroic RPG*: Party Level, Gold Vault, Bastion & Quest Log
   - *Skill / Gig RPG*: Threat/Heat/Doom Clock (`0–6`) & Clues/Gigs
4. **In-Campaign Roster & Chronicles**: Inspects all participants' painted miniature portraits, XP, Battle Honours, Battle Scars, backstories, or RPG Party Vitals + Initiative Tracker (`RpgGmScreenPanel`), writes post-battle Mission Logs (`CampaignJournalPanel`), and reads/exports the full illustrated **Campaign Chronicle** (`.md`).
   - *Gap*: Non-club players currently have no "Create Campaign" button on `/campaigns`.

### Branch 5: Player Account & Companion Studios (`/account`)
1. **Account Overview (`/account`)**: ELO ratings across systems, recent activity, linked Discord status, and quick summaries.
2. **My Clubs (`/account/clubs`)**, **My Games (`/account/games`)**, **My Tournaments (`/account/tournaments`)**, **Settings (`/account/settings`)** (profile, S3 avatar upload, Discord OAuth link, password change).
3. **Wargaming Hub (`/account/systems/wargaming`)**:
   - Selects one of the **10 Wargames** (single-game focused view).
   - Uploads/views NewRecruit `.json` Army Lists (`ArmyListView`).
   - Launches **Necromunda Companion Studio** (`/necromunda` — 12 stats, XP, D66 Lasting Injuries, portraits, Vault, Territories, Live Battle Pane, Roster Import).
   - Launches **Wargaming Campaign Studio** (`/wargaming-campaign` — Blood Bowl SPP/D16, Kill Team Spec Ops, 40K Crusade / AoS Path to Glory / 30k / TOW, Bolt Action / SW: Legion / MCP Mission Trees, Live Battle Pane, Roster Import).
4. **TCG Hub (`/account/systems/tcg`)**:
   - Selects one of the **7 TCGs** → launches **3-Pane Deckbuilder** (`/deckbuilder`) with live card search, format banlist/legality validation, deck import (`.ydk`, MTGA, PTCGL, OPTCGSim, Dreamborn, Fabrary, SWUDB), and native export.
5. **RPG Hub (`/account/systems/rpg`)**:
   - Selects one of the **6 RPGs** (*D&D 5e*, *Pathfinder 2e*, *Call of Cthulhu 7e*, *DSA 5*, *Shadowrun*, *Cyberpunk RED*) → launches **RPG Character Studio** (`/rpg-builder`) with system-native dice engine, SRD Compendium Drawer, JSON import/export, and the **Campaign Progression** tab (Archetypes D & E).

### Branch 6: Club / Store Management (`/club`)
1. **Entry**: `AppHeader → Avatar Menu → Club Management` (visible to Club Owners, Keymasters, and License Holders; unlisted login mask if visited directly while logged out).
2. **Venue Setup**: `/club` (Tables, Schedules, Reservations, Memberships), `/club/public-page` (Storefront bio, address/geo, offerings), `/club/pictures` (S3 gallery), `/club/banlist` (Club bans).
3. **Community & Events**: `/club/announcements` (Club feed + Discord mirror), `/club/events` (Store events & RSVPs), `/club/tournaments` (Create/run tournaments, pair rounds, assign judges), `/club/campaigns` (Create & manage club narrative campaigns).
4. **Operations & Billing**: `/club/employees` (Hire staff, assign Keymaster/TO permissions, schedule shifts, approve/reject time-off), `/club/discord` (Link Discord server & channels), `/club/licenses` (Manage Stripe subscription, add store slots, open Billing Portal).

### Branch 7: Club / Store Employee (`/staff`)
1. **Entry**: Dashboard (`/`) → Staff Duty Card → `/staff` *(currently missing from `AppHeader` avatar menu)*.
2. **Workflow**: Views assigned shifts across clubs, checks colleague shift schedule, submits/cancels time-off requests (`POST/DELETE /api/staff/time-off`).

### Branch 8: Sudo Admin & Salesman (`/sudo-admin`)
1. **Entry**: `AppHeader → Avatar Menu → Sudo Admin` (App Admins & Salesmen).
2. **Salesman View**: Restricted to `/sudo-admin` overview + `/sudo-admin/licenses` (issue trial licenses & manage targets).
3. **Full Sudo Admin**:
   - `/sudo-admin/announcements`: Global platform announcements.
   - `/sudo-admin/clubs`: Manage all venues, override tiers, delete clubs.
   - `/sudo-admin/users`: Create users, toggle Sudo/Salesman roles, delete accounts.
   - `/sudo-admin/licenses`: Create trials, edit/revoke licenses.
   - `/sudo-admin/system`: Manage BSData GitHub repos & trigger catalog sync *(missing UI for `GameSystemConfig` & `SystemRestrictionDef` CRUD)*.
   - `/sudo-admin/companions`: Live viewport preview studio for all Tabletop/TCG/RPG companions.

---

## 4. Detailed Frontend Visual, Scaling & Layout Audit (`1440×900`, `390×844` & Light Mode)

*Audited live on `http://localhost:3001/de` across Desktop (`1440×900`), Mobile (`390×844`), and Light Mode, combined with static CSS/table scans.*

### 4.1 Runtime, Routing & Copy Bugs Caught Visually
1. **`GET /api/dashboard/hub` returns HTTP 500** on `/de` (Desktop & Mobile), leaving the **Spieler-Hub** tab empty with fallback states.
2. **`/de/deckbuilder?system=Disney%20Lorcana` falls back to Magic: The Gathering** — system query param mismatch (`"Disney Lorcana"` vs. `"Lorcana"` in `SUPPORTED_TCG_SYSTEMS`), loading MTG Commander instead of Lorcana.
3. **Hardcoded Necromunda copy on non-Necromunda Wargaming Campaigns** (`/de/campaigns/[id]`): A Warhammer 40k Crusade campaign displays `"Necromunda Kampagnen-Gangs & Kämpfer"`, `"Meine Necromunda-Gang verknüpfen..."`, and Necromunda journal placeholders (`"Hinterhalt an Sump-Dock 7"`, `"Gerüchte aus der Unterwelt"`).
4. **Duplicate `+` icon/prefix** on `/de/wargaming-campaign`: `"+ +1 EP an Aktive"` (button has `leftSection={<IconPlus />}` while the i18n label also starts with `"+1"`).
5. **DOM Landmark Inconsistency**: `/de` renders nested `<main>` inside `<main>`, whereas full-page builders (`/deckbuilder`, `/rpg-builder`, `/wargaming-campaign`) have no `<main>` landmark.

### 4.2 Visual & Layout Inconsistencies (Desktop `1440×900`)
- **Account System Hubs (`wargaming` vs `tcg` vs `rpg`)**:
  - Link-wrapped cards (`.gts-deck-tile-link`) underline the card title **and all child badges** (`text-decoration: none` missing) on `/account/systems/wargaming` (Crusade force cards) and `/account/systems/rpg` (character cards), unlike standard army cards.
  - ~70px empty vertical gap between the top-left delete trash icon and the card title inside `.gts-deck-tile`.
  - Inconsistent action layout: `/account/systems/wargaming` uses a compact Selected-Game Action Bar, whereas `/account/systems/tcg` and `/account/systems/rpg` still use a tall dashed `"+ Neues Deck"` / `"+ Neuer Charakter"` tile that stretches neighboring cards with empty dark voids.
- **Filter Bars & List Cards (`/games`, `/tournaments`, `/campaigns/live`)**:
  - `GameFilterBar` wraps across **4–5 stacked rows** even at `1440px` desktop.
  - Header action buttons (`"+ Herausforderung erstellen"`, `Wargaming/TCG` tabs) wrap onto a second line on `/games` and `/tournaments`, while `/locations` keeps its sort control inline on row 1.
  - Tournament and campaign list titles truncate prematurely (`"Iron Bastion Autumn ..."`, `"Pariah Nexus Crusade — S..."`) despite wide desktop viewports.
  - Expanding a campaign card on `/campaigns/live` constrains the description to a ~38% left column and duplicates the store name.
- **Horizontal Clipping Inside Panels**:
  - **`/de/deckbuilder?system=Yu-Gi-Oh!`**: Left card detail pane (`300px`) clips `"+ Side"` and `"Zugehörige Karten (Magistus)"` at the right border; format select wraps and truncates.
  - **`/de/club`**: In `TISCH-KALENDER & BLOCKER`, `"Blocker setzen"` clips (`"Blocker..."`), the table select truncates (`"Alle Tische s"`), and calendar day cells truncate opening hours (`"14:00–22:..."`).
- **Unwrapped `<Table>` Components (6 files)**:
  - `club/banlist/page.tsx`, `club/employees/EmployeeTeamTab.tsx`, `club/events/page.tsx`, `club/page.tsx`, `club/tournaments/page.tsx`, and `packages/ui/components/dashboard/LeaderboardsHubPanel.tsx` render `<Table>` without `Table.ScrollContainer` / `ScrollArea`, risking horizontal overflow on smaller viewports.
- **Sudo Admin (`/sudo-admin`)**:
  - Long KPI card labels (`STORES & CLUBS`, `AKTIVE LIZENZEN`, `PICKUP GAMES`, `EVENTS & NEWS`) push their icon onto a second line, misaligning numbers vertically across the KPI grid.
  - Sidebar displays `"BUILD: unknown"`.

### 4.3 Mobile Scaling & Overflow Issues (`390×844`)
- **Card & Input Overflow**:
  - **`/de/campaigns/live`**: Expanded card action row (`"CHRONIK & DETAILS"` + `"VERLASSEN"`) does not wrap and overflows past the right edge of the card.
  - **`/de/campaigns/[id]`**: In `Kampagnen-Kommandotafel` (`Sektor anlegen`), the 3 horizontal inputs clip the 3rd input off the right border; in the force combobox, the clear `×` button overlaps truncated selection text.
- **Tab Explosion Pushing Content Below the Fold**:
  - `/account/systems/wargaming`: 11 pill tabs wrap into **9 vertical rows** (~380px tall), pushing the game heading to the bottom edge of the mobile screen.
  - `/rpg-builder`: 5 sheet tabs wrap into **4 rows**; `/wargaming-campaign`: 4 tabs wrap into **3 rows**.
  - *Recommended fix*: horizontal scrollable tab strip (`overflow-x: auto; flex-wrap: nowrap`) or a compact mobile `<Select>` switcher.
- **Uncollapsed Filter Forms (`/games`, `/campaigns/live`)**:
  - Open filter panels consume nearly the full `844px` height on mobile, hiding all games/campaigns below the fold. (*Recommended fix*: collapse behind a `"Filter"` toggle button below `768px`.)
- **Deckbuilder Mobile Copy & Layout**:
  - Empty board copy says `"Suche rechts nach Karten..."` even though the card catalog is stacked **below** on mobile; search placeholder hardcodes `"Pot of Greed, Ash Blossom, Sol Ring"` regardless of active TCG.
- **Dashboard Mobile (`/de`)**:
  - Duplicate `"COMMAND FEED"` heading (appears in sticky mobile sub-bar and again below tabs); disabled refresh icon button is barely visible.

### 4.4 Light Mode Contrast Issues
- Surfaces and text adapt cleanly overall, **except** disabled buttons (`"Aussetzende erholen"`, `"Aufstieg (6)"`, `"Eintrag veröffentlichen"`, `"Exportieren"`, `"-1"`) and input placeholders have very low contrast in Light Mode (light text on pale gray background).

