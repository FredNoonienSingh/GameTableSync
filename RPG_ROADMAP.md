# GameTableSync — Pen & Paper RPG Roadmap

This roadmap outlines the 4-step implementation plan to bring **Pen & Paper Role Playing Games** (D&D 5e, Pathfinder 2e, Call of Cthulhu 7e, DSA 5, and Cyberpunk RED) to the same production quality as our Wargaming and Multi-TCG suites.

---

## Step 1 — Persistent Character Vault, Full-Page Character Studio & System-Aware Dice Engine ✅
**Status:** Completed  
**Goal:** Give every player a persistent, system-authentic home for their RPG characters and a live table companion sheet with click-to-roll dice.

- **Backend Persistence (`/api/rpg/characters`)**
  - `GET /api/rpg/characters`, `POST /api/rpg/characters`, `DELETE /api/rpg/characters/<id>`
  - Stored cleanly with `roster_data.kind = "rpg_character"` in `ArmyList` so saved characters automatically plug into `CampaignParticipant.army_list_id`.
- **Account RPG Hub (`/[locale]/account/systems/rpg`)**
  - Dedicated tab per RPG system: **D&D 5e**, **Pathfinder 2e**, **Call of Cthulhu 7e**, **DSA 5**, **Cyberpunk RED**.
  - Visual character tiles (name, class/profession, level/AP, key vitals) + `+ New Character` tile.
- **Full-Page Character Studio (`/[locale]/rpg-builder`)**
  - Slim top bar (Back, System badge, inline Name/Class/Level, Save, Character Menu drawer).
  - Live editable **Vitals Strip** (HP Current/Max with quick `-`/`+`, AC/Armor/SP, plus system-specific resources: Sanity & Luck for CoC 7e, AsP & KaP for DSA 5, Humanity & Luck for Cyberpunk RED, Initiative/Speed/Hero Points for 5e/PF2e).
  - Click-to-roll **Core Attributes**, **Skills / Talents**, **Attacks & Weapons**, **Spells & Abilities**, and **Inventory & Notes**.
- **System-Aware Dice Engine & Live Roll Tray**
  - **D&D 5e**: `1d20 + mod` with Normal / Advantage / Disadvantage and Nat 20 / Nat 1 highlights.
  - **Pathfinder 2e**: `1d20 + mod` vs. Target DC with **4 Degrees of Success** (`±10` Crit Success / Crit Failure).
  - **Call of Cthulhu 7e**: `1d100` percentile roll with automatic Critical (`01`), Extreme (`≤⅕`), Hard (`≤½`), Regular (`≤skill`), Failure, and Fumble (`96–100`) evaluation.
  - **DSA 5**: **3d20 Talent Probe** against the 3 linked attributes with automatic **FP & QS (1–6)** calculation, Double-1 Crit, and Double-20 Patzer.
  - **Cyberpunk RED**: `1d10 + STAT + Skill` with **Exploding 10** / **Imploding 1** crit/fumble rolls.

---

## Step 2 — External Character Import & Native Export ✅
**Status:** Completed  
**Goal:** Zero-friction onboarding for players who already manage characters in external builders.

- **Backend Import Endpoint (`POST /api/rpg/characters/import`)**
  - **Pathfinder 2e**: Pathbuilder 2e `.json` upload or Pathbuilder JSON ID fetch.
  - **DSA 5**: Optolith `.json` parser (attributes, talents, advantages/disadvantages, combat techniques, spells).
  - **Call of Cthulhu 7e**: The Dhole's House `.json` parser (characteristics, skills, sanity, luck, weapons, backstory).
  - **D&D 5e**: Foundry VTT `dnd5e` Actor `.json` / standard 5e JSON parser.
  - **Cyberpunk RED**: Cyberpunk RED Companion `.json` parser.
- **Export**: Downloadable GameTableSync JSON + Foundry-compatible JSON + clean printable character sheet summary.

---

## Step 3 — Live Open SRD Compendium Drawer ✅
**Status:** Completed  
**Goal:** Searchable, legal, keyless rules & spell/item lookup directly inside the Character Studio so players can add spells, feats, weapons, and equipment in one click.

- **D&D 5e**: Open5e API (`api.open5e.com`) & 5e SRD API (`dnd5eapi.co`) — spells, classes, races, magic items, conditions, monsters.
- **Pathfinder 2e**: PF2e Open SRD (ORC/OGL) datasets — spells, feats, ancestries, equipment, bestiary.
- **DSA 5 / CoC 7e / Cyberpunk RED**: Curated core reference tables (DSA 5 standard talent probe triples & spells, CoC 7e base skills & firearms, Cyberpunk RED weapons & DV range table).

---

## Step 4 — GM Campaign Screen, Party Overview & Encounter Tracker ✅
**Status:** Completed  
**Goal:** Turn `CampaignDetailView` into a live GM control center for running in-person or hybrid sessions.

- **Character-to-Campaign Linking**: Players pick one of their saved RPG characters when joining a campaign (`CampaignParticipant.army_list_id`).
- **Live GM Party Strip**: At-a-glance HP, AC/Armor, Passive Perception, Sanity/Luck, and active conditions for every character in the campaign.
- **Initiative & Encounter Tracker**: Add party characters + SRD monsters, roll/sort initiative, track HP and conditions turn by turn.
- **Session Zero & Table Integration**: Safety tools tags (X-Card, Lines & Veils), One-Shot vs. Ongoing Campaign filter, Beginner-Friendly badge, and direct Table Reservation links for each `CampaignSession`.
