# GameTableSync — Development Plan & Active TODOs (Updated Nov 21, 2026)

**Scope**: Track completed vertical slices and remaining tasks across `GTS_app` (`frontend` + `backend`), `@gts/ui`, and `GTS_landingpage` alongside [DOCUMENTATION.md](file:///Users/Frederic/GameTableSync/DOCUMENTATION.md).

---

## Completed Milestones

### Core Stack, Billing & Storefront Alignment
- [x] Backend startup import fixes (`models/__init__.py`, `games.py`, `tournaments.py`) & `Game.required_table_type` fallback resolution.
- [x] Idempotent DB auto-migrations in [auth.py](file:///Users/Frederic/GameTableSync/GTS_app/backend/endpoints/auth.py) (`club_licenses`, `club_tables.supports_wargaming`, `is_trial`, `trial_note`, `users.is_salesman`).
- [x] Frontend table field alignment (`supports_wargaming`) across `ClubManagementContext`, `club/page.tsx`, `club/public-page/page.tsx`, and `s/[slug]/page.tsx`.
- [x] Billing UI sync for `tier_4` Fortress of Terra (`license-checkout`, `club/licenses`) + full `Billing.json` i18n.
- [x] Sudo Admin Panel (`/[locale]/sudo-admin/*`) with Platform Stats (`AdminStatsView`), Trial License Generator (`AdminTrialLicenseManager`), and restricted Salesman role.
- [x] Legal pages (`/imprint`, `/privacy`, `/terms` redirecting to landing page) & global `<Footer />` across every app page + non-clipping `.gts-app-navbar` scroll behavior.
- [x] Fixed Mantine v9 `<Grid gap="xl">` in [SystemCatalogTab.tsx](file:///Users/Frederic/GameTableSync/GTS_app/frontend/src/app/[locale]/catalog/SystemCatalogTab.tsx#L149) (0 TS errors across `GTS_app/frontend`).

### Dashboard Hub, Staff Portal, Pickup Games & Club Management
- [x] Role-tailored Dashboard Hub (`DashboardHub`) inside the main feed column: Command Feed, Player Hub (per-system ELO, upcoming games/tournaments/campaigns), Global Leaderboards per system, and dynamic role tabs (Club Owner/Manager, Employee Shifts, Judge, DM).
- [x] Staff Portal (`/[locale]/staff` + `StaffPortalView`) accessible from the Dashboard Employee tab: shift overview, weekly/monthly hours, 14-day team schedule, time-off request submission & withdrawal (`ClubEmployeeTimeOffRequest`), manager approval tab in `/club/employees`, and club owners schedulable as employees in the shift planner.
- [x] End-to-end Pickup Games challenge creation with store vs. club visibility (`is_club_only`), ban checks, and live table availability.
- [x] Dynamic per-system `GameFilterBar` (system restrictions, sorting by Soonest / Newest / Oldest / Distance / Points, geolocation, List/Cards toggle) + expandable `GameCard` list rows & always-open equal-height grid cards with Wargaming/TCG symbols and store/club logos.
- [x] Pickup Games scoped to **Wargaming & TCG** (locked/matched/full games hidden from Open Challenges; RPGs under Organized Play → Narrative).
- [x] Narrative Campaigns (`/[locale]/campaigns/*`, `/[locale]/club/campaigns`) with DM assignment and inline DM Campaign Editor.
- [x] Club Shift Planner overhaul: custom store roles, reusable shift templates (Frühschicht / Spätschicht), date-range + weekday bulk scheduling (`ShiftPlannerControls`), and tabbed layout on `/club/employees`.
- [x] Per-category game lists in `ClubOfferingFields`, `BrandHeader` intro shimmer on load, and full responsive/mobile QA pass across `localhost:3000` & `localhost:3001`.

### Full i18n & Terminology Harmonization (`de`, `en`, `fr`, `pl`)
- [x] Translated all legacy storefront, club, dashboard hub, and staff pages (`Storefront.json`, `ClubManager.json`, `DashboardHub.json`, `Staff.json` across `de`, `en`, `fr`, `pl`).
- [x] Harmonized terminology across `GTS_app` and `GTS_landingpage` (**Pickup Games**, **Organized Play** → **Competitive** / **Narrative**, **Wargaming** — zero leftover `LFG` / `GAME FINDER` / `Wargaming & Tabletop` drift).

---

## Remaining TODOs

1. **Account Hub Live Views**
   - [ ] Wire [account/page.tsx](file:///Users/Frederic/GameTableSync/GTS_app/frontend/src/app/[locale]/account/page.tsx) to live `GET /api/account/overview` data (per-system ELO, recent matches, army list count, quick links).
   - [ ] Wire [account/games/page.tsx](file:///Users/Frederic/GameTableSync/GTS_app/frontend/src/app/[locale]/account/games/page.tsx) to Hosted / Upcoming / Completed views + **Submit Result** modal (`POST /api/games/{id}/result`).
   - [ ] Build `/[locale]/account/systems/[category]` (Wargaming roster upload/inspect via `<ArmyListView />`, TCG & RPG system views).
2. **Battle Companions, Deck Viewers & RPG Character Sheets (by Supported System)**
   - **Wargaming / Tabletop** *(6 core seeded in `games.py`, 11 total in `ClubOfferingFields.tsx`)*
     - [x] **Warhammer 40k** — `<BattleCompanion40k />` + `<Game40kSetupModal />` + `<ArmyListView />` (built; needs live launch hook on matched games).
     - [ ] **Age of Sigmar (4e)** — `<BattleCompanionAos />` (5 rounds, Command Points, Battle Tactics per turn, Underdog/Double-Turn priority roll tracker; reuses `<ArmyListView />`).
     - [ ] **Horus Heresy (30k) & The Old World** — `<BattleCompanionClassicWargame />` (shared rank-and-file / classic 6-turn template: Reactions/Psychic/Sub-phases, Victory Points + Secondary Objectives; reuses `<ArmyListView />`).
     - [ ] **Kill Team & Skirmish (`Trench Crusade`, `Necromunda`, `Marvel Crisis Protocol`, `Star Wars: Legion`, `Bolt Action`, `Blood Bowl`)** — `<BattleCompanionSkirmish />` (4-Turning-Point alternating activation tracker, per-operative Wounds/APL/Order tokens, Tac Ops / Ducats / Touchdowns preset config).
   - **TCG (Trading Card Games)** *(4 core seeded in `games.py`, 7 total in `ClubOfferingFields.tsx`)*
     - [x] **Magic: The Gathering** — `<BattleCompanionMtg />` + `<GameMtgSetupModal />` (built for Commander 40 LP / 1v1 20 LP, Commander Damage, Poison/Energy/Storm, Mana Pool).
     - [ ] **Yu-Gi-Oh!** — `<BattleCompanionYugioh />` (8000 LP calculator with quick `-100`/`-500`/`-1000`/`÷2`, turn phases `DP → SP → MP1 → BP → MP2 → EP`, chain/counter & dice/coin roller).
     - [ ] **Pokémon TCG** — `<BattleCompanionPokemon />` (6 Prize Cards tracker per player, Active + 5 Bench slot damage-counter tracker in multiples of 10, Poison/Burn status toggles, VSTAR/GX once-per-game marker).
     - [ ] **One Piece Card Game (+ Extended TCGs: `Lorcana`, `Flesh and Blood`, `Star Wars: Unlimited`)** — `<BattleCompanionLeaderTcg />` (parameterized Leader/Hero TCG template: Leader Life Cards / Base HP, DON!! / Ink / Lore / Resource counter, power turn modifier).
     - [ ] **Universal `<TcgDeckListView />`** — Shared decklist viewer/importer (Main Deck / Extra Deck / Sideboard / Leader / Commander) for `/[locale]/account/systems/tcg`.
   - **RPG (Pen & Paper Character Sheets)** *(2 core seeded in `games.py`, 6 total in `ClubOfferingFields.tsx`)*
     - [ ] **Dungeons & Dragons 5e** — `<CharacterSheetDnd5e />` (6 Ability Scores + modifiers, Saving Throws & Skills proficiencies, AC/Initiative/Speed, HP & Hit Dice/Death Saves, Spell Slots 1–9, Attacks & Equipment).
     - [ ] **Pathfinder 2e** — `<CharacterSheetPf2e />` (3-Action Economy tracker, TEML proficiency ranks `Trained/Expert/Master/Legendary`, Hero Points, Conditions with numeric values, Focus Points & Spells).
     - [ ] **Call of Cthulhu** *(Extended)* — `<CharacterSheetCoc />` (d100 percentile Skills, Sanity / Luck / Magic Points / Hit Points bars, Bout of Madness & Major Wound flags).
     - [ ] **Das Schwarze Auge (DSA 5)** *(Extended)* — `<CharacterSheetDsa />` (8 Attributes `MU/KL/IN/CH/FF/GE/KO/KK`, 3d20 Talent check helper, LeP / AsP / KaP pools, Fate Points `Schicksalspunkte` & States).
     - [ ] **Shadowrun & Cyberpunk RED** *(Extended)* — `<CharacterSheetCyberpunk />` (Edge/Luck, Essence/Humanity & Cyberware slots, Stun/Physical Condition Monitors, Initiative & Ammo/Netrunning tracker).
   - **Live Launch & E2E QA**
     - [ ] Add **"Launch Battle Companion / Open Sheet"** drawer/view on matched games & campaign sessions.
     - [ ] Run multi-user E2E smoke test (Discord avatar upload, `tier_4` multi-store creation, table overlap protection, tournament pairing & ELO recalculation).
3. **Pre-Launch (1.1.2027)**
   - [ ] Optional Discord OAuth `guilds.join` auto-invite with explicit consent checkbox.
   - [ ] Production Stripe keys/webhooks, transactional SMTP, S3/R2 storage, Alembic migrations, and final legal review.
