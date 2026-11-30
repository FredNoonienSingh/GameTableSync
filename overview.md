# GameTableSync — Platform Overview

**GameTableSync** is a unified, multilingual (`DE / EN / FR / PL`) platform connecting **Local Game Stores, Clubs & Tournament Organizers (B2B)** with **Tabletop Wargaming, Trading Card Game (TCG), and Pen & Paper RPG Players (B2C)** — permanently free for individual players.

---

## Core Architecture & Engineering Rules

1. **Shared Component Library (`@gts/ui`)**: All reusable UI components live under `packages/ui/components/` and are exported from `packages/ui/index.ts`.
2. **Component Sandbox (`/dev`)**: All `@gts/ui` components are showcased on `GTS_landingpage/src/app/[locale]/dev/page.tsx`.
3. **Zero Inline CSS**: Styling is strictly tokenized in `packages/ui/styles/*.css` with full light/dark mode and storefront theme presets — no `style={{ ... }}` or `styles={{ ... }}`.
4. **Zero Hardcoded UI Strings**: All user-facing copy is localized across `de`, `en`, `fr`, and `pl` via `next-intl` and audited with `npm run sync:hashes`.

---

## Platform Pillars

### 1. Stores, Clubs & Organizers (B2B Workbench)
- **Bidirectional Discord Bot (`GTS_discord`)**: Two-way sync for pickup games, tournaments, campaigns, and automated thread/role management.
- **Storefront Builder & Table Calendar**: Customizable club/store microsites, table categories, slot schedules, and live table reservations.
- **Organized Play (Competitive & Narrative)**: Swiss & bracket tournament management, live standings, judge duties, NewRecruit JSON roster checks, and narrative campaign chapters.
- **Staff & Shift Planner**: Employee rosters, shift scheduling, and time-off requests.

### 2. Multi-TCG Deckbuilders & Rules Engine (7 Card Games)
- **Account TCG Hub (`/[locale]/account/systems/tcg`)**: Tabbed hub per game with visual deck tiles and `+ New` tile.
- **Master Duel–Inspired 3-Pane Deckbuilder (`/[locale]/deckbuilder`)**:
  - **Left Pane (`DeckCardDetailPane`)**: Frame-tinted card inspector, high-res art, Banlist limit circles (`0`/`1`/`2`), structured game stats, and one-click **Related Cards** discovery.
  - **Center Pane (`DeckVisualBoardPane`)**: Visual card art grids per deck zone (Main, Extra, Side, Commander, Leader, Base, Hero) with live rule/banlist validation.
  - **Right Pane (`DeckCardBrowserPane`)**: 4-column visual card art grid + game-specific Filter Modals backed by live public APIs & backend caching:
    - **Yu-Gi-Oh!** (YGOPRODeck v7), **Magic: The Gathering** (Scryfall), **Pokémon TCG** (TCGdex v2), **One Piece Card Game** (OPTCG), **Disney Lorcana** (Lorcast v0), **Flesh and Blood** (The Fab Cube), **Star Wars: Unlimited** (SWU-DB).
- **Native Import & Export (`POST /api/tcg/decks/import`, `deckExport.ts`)**: `.ydk` & `ydke://`, Moxfield/Archidekt/MTGA `.txt`, PTCGL/Limitless `.txt`, OPTCGSim, Dreamborn.ink, Fabrary, and SWUDB `.json`.

### 3. Pen & Paper RPG Suite (5 Systems)
- **Account RPG Vault (`/[locale]/account/systems/rpg`)**: Tabbed character vault for **D&D 5e**, **Pathfinder 2e**, **Call of Cthulhu 7e**, **DSA 5**, and **Cyberpunk RED** with visual character tiles and `+ New Character` tile.
- **Full-Page Character Studio (`/[locale]/rpg-builder`)**:
  - Live editable vitals (HP, AC/RS/SP/Dodge, Sanity, Luck, AsP, KaP, Humanity, Hero Points), click-to-roll attributes, skills/talents, attacks/damage, spells/abilities, and inventory/notes.
  - **System-Aware Dice Engine (`RpgDiceTrayPane`)**: 5e Advantage/Disadvantage, PF2e 4 Degrees of Success, CoC d100 Critical/Extreme/Hard/Fumble, DSA 5 3d20 Talent Probes with automatic FP & QS (1–6), and Cyberpunk RED Exploding 10 / Imploding 1.
- **External Character Import & Export (`POST /api/rpg/characters/import`, `rpgExport.ts`)**: Pathbuilder 2e (`.json` & JSON ID), Optolith DSA 5 (`.json`), The Dhole's House CoC 7e (`.json`), Foundry VTT `dnd5e` Actor (`.json`), Cyberpunk RED Companion (`.json`), plus GameTableSync JSON & Markdown export.
- **Live Open SRD Compendium (`GET /api/rpg/compendium/search`, `RpgCompendiumDrawer`)**: Live Open5e SRD (spells, weapons, feats, magic items, monsters) + curated SRD tables for PF2e, DSA 5, CoC 7e, and Cyberpunk RED with 1-click `+ Add to Sheet`.
- **GM Campaign Screen (`RpgGmScreenPanel` inside `CampaignDetailView`)**: Character-to-campaign linking (`PUT /api/campaigns/<id>/my-character`), live Party Vitals strip, and interactive Initiative & Encounter Tracker with round stepping, HP controls, and conditions.

### 4. Wargaming & Live Companions
- **Army List Viewer & Parser**: NewRecruit JSON viewer with unit datasheets and rules glossary.
- **Live Battle Companions**: Interactive table companions for Warhammer 40K, Magic: The Gathering, Yu-Gi-Oh!, Pokémon, Leader TCGs, and RPG sheets.
- **Global Player Command Center (`/[locale]/account`)**: Organized Play ELO progression charts, pending score reminders, table reservations, judge/DM duties, and milestone badges.

---

## Documentation Index
- [DOCUMENTATION.md](file:///Users/Frederic/GameTableSync/DOCUMENTATION.md) — Full technical architecture, routes, backend endpoints, and environment setup
- [RPG_ROADMAP.md](file:///Users/Frederic/GameTableSync/RPG_ROADMAP.md) — Completed 4-step Pen & Paper RPG implementation roadmap
- [DISCORD_INTEGRATION_MAP.md](file:///Users/Frederic/GameTableSync/DISCORD_INTEGRATION_MAP.md) & [DISCORD_BOT_SETUP.md](file:///Users/Frederic/GameTableSync/DISCORD_BOT_SETUP.md) — Discord bot architecture and setup
