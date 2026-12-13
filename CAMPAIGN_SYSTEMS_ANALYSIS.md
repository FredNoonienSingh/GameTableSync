# GameTableSync — Campaign Systems Analysis & Shared Architecture

This document analyzes how **all 10 listed Wargaming systems** and **all 6 listed Role-Playing Game (RPG) systems** on GameTableSync implement narrative campaigns, evaluates which newly built Necromunda & Campaign Journal primitives can be abstracted across the platform, and records the shared abstractions implemented.

---

## 1. Platform-Wide Campaign Primitives (What Is Universal?)

Across all 16 games, a campaign consists of **five core architectural layers**:

| Layer | Purpose | Current GameTableSync Implementation | Scope |
|---|---|---|---|
| **1. Campaign Container & Cadence** | Name, setting, chapters/cycles, session schedule, GM/Arbitrator assignment, participant roster | `Campaign`, `CampaignParticipant`, `CampaignSession` (`/api/campaigns/*`) | **All 16 games** |
| **2. Narrative Chronicle & Mission Logs** | GM story chapters with images + player post-battle RP dispatches + storybook reader & `.md` export | `CampaignJournalEntry` (`POST/DELETE /api/campaigns/<id>/journal`), `<CampaignJournalPanel />` | **All 16 games** |
| **3. Persistent Roster / Force / Character** | Persistent unit/character progression, XP/SPP, Battle Scars/Injuries, Advancements/Honours, portraits & backstories | `ArmyList` (`rpg_character`, `necromunda_gang`, `wargaming_force`, standard `army_list`) via `/api/rpg/characters`, `/api/wargaming/forces`, `/api/wargaming/gangs`, `/api/armylists` | **All 16 games** |
| **4. Economy, Stash & Strategic Assets** | Credits/RP/Glory/Gold treasury, vault/stash items, territories/strongholds/base assets | Stored inside `force` / `gang` / `sheet` JSON payload | **Most Wargames & RPGs** |
| **5. Live In-Game Table Companion** | Round/turn counter, HP/Wounds, activations, conditions, morale/bottle tests, dice roller | `<NecromundaLiveBattlePane />` (Wargaming Skirmish), `<RpgDiceTrayPane />` + `<RpgGmScreenPanel />` (RPG) | **System-specific** |

---

## 2. All 10 Listed Wargaming Systems — How Each Implements Campaigns

### 2.1 Warhammer 40,000 (*Crusade*)
- **Progression Unit**: Entire **Units/Squads** & Characters in an *Order of Battle* (not individual models inside a squad).
- **XP & Advancements**: Units earn **XP** (1 XP per battle + kills + Agendas + Marked for Greatness) and rank up through 5 tiers (*Battle-ready → Blooded → Battle-hardened → Heroic → Legendary*) unlocking **Battle Honours** (Battle Traits, Weapon Modifications, Crusade Relics).
- **Injuries / Battle Scars**: Destroyed units take an **Out of Action** test (D6; on a 1, gain a **Battle Scar** or lose a Battle Honour).
- **Economy & Vault**: **Requisition Points (RP)** (capped at 10, start with 5; +1 per battle) spent to increase Supply Limit, buy Relics, remove Battle Scars, or recruit reinforcements.
- **Territories / Map**: Campaign-book specific (*Tyrannic War*, *Pariah Nexus*, *Nachmund Gauntlet*) with Alliance strategic points & planetary sectors.
- **GM / Arbitrator**: Optional Campaign Master who tracks alliance victories, phase transitions, and narrative briefings.

### 2.2 Necromunda (*Dominion, Law & Misrule, Uprising, Ash Wastes*)
- **Progression Unit**: **Individual Fighters** (12-stat profile: `M, WS, BS, S, T, W, I, A, Ld, Cl, Wil, Int`).
- **XP & Advancements**: Fighters earn XP per battle/takedown and spend **6+ XP** on stat increases or skills (which permanently raise the fighter's Credit rating).
- **Injuries / Battle Scars**: Fighters taken Out of Action roll on the **D66 Lasting Injury table** (*Out Cold*, *In Recovery*, *Hobbled*, *Eye Injury*, *Humiliated*, *Critical Injury*, *Memorable Death*).
- **Economy & Vault**: **Credits (Cr)** stash, **Gang Vault** (stored weapons/wargear/bionics/relics), **Gang Rating** vs. **Gang Wealth**, and **Reputation**.
- **Territories / Map**: Controlled **Territories** (e.g., *Settlement*, *Mine Workings*, *Promethium Cache*) that generate `ND6 × 10 Cr` post-battle income and special boons.
- **GM / Arbitrator**: Strongly recommended **Arbitrator** who runs cycles, resolves disputes, writes Underhive lore, and assigns special scenarios.

### 2.3 Warhammer: Age of Sigmar (*Path to Glory*)
- **Progression Unit**: **Units & Heroes** in an *Order of Battle* (plus custom **Anvil of Apotheosis** Hero creation).
- **XP & Advancements**: Units earn **Renown** (analogous to XP) to unlock **Veteran Abilities** & **Paths** (*Path of the Warrior*, *Path of the Mage*, etc.).
- **Injuries / Battle Scars**: Destroyed units roll on the **Casualty & Battle Scars** table (reduced model counts or permanent debuffs until recuperated).
- **Economy & Vault**: **Glory Points (GP)** spent to expand the roster, build Stronghold upgrades, or buy enhancements; **Emberstone** (in *Ravaged Coast*).
- **Territories / Map**: **Territories** & a **Stronghold** with upgradable buildings (Barracks, Arcane Waypoint, etc.).
- **GM / Arbitrator**: Optional Narrative Organiser managing campaign turns and map control.

### 2.4 Warhammer: The Horus Heresy (30k) (*Onslaught, Zone Mortalis, Shattered Legions*)
- **Progression Unit**: **Detachments / Command Characters** across historical theatre arcs (*Isstvan*, *Calth*, *Siege of Terra*).
- **XP & Advancements**: Characters & veteran squads earn **Heroic Honours** / **Commander Traits** / **Veteran Skills** across campaign phases.
- **Injuries / Battle Scars**: **Casualty & Attrition** rolls for destroyed characters/units (may start next game wounded, miss a game, or suffer permanent stat penalties).
- **Economy & Vault**: **Strategic Points / Requisition** to repair damaged vehicles, replace losses, or unlock Orbital Bombardments / Fortifications.
- **Territories / Map**: **Strategic Hex/Node Map** (Star systems, Hive sectors, Orbital defense platforms) granting army-wide bonuses.
- **GM / Arbitrator**: Almost always run by an **Event Organiser / Narrative GM** writing branching theatre briefings.

### 2.5 Kill Team (*Spec Ops / Joint Ops*)
- **Progression Unit**: **Individual Operatives** on a **Dataslate** (up to 20 operatives in a Kill Team roster).
- **XP & Advancements**: Operatives earn **XP** to advance through ranks (*Adept → Veteran → Ace → Grizzled*) and gain **Battle Honours** from specialist trees (*Combat, Staunch, Marksman, Scout*).
- **Injuries / Battle Scars**: Incapacitated operatives roll a **Casualty Test**; failing triggers a **Battle Scar** (e.g., *Sluggish*, *Cranial Injury*, *Crippled*).
- **Economy & Vault**: **Requisition Points (RP)** & **Stash** of **Rare Equipment** unlocked via Spec Ops missions.
- **Territories / Map**: **Base of Operations** with upgradable **Strategic Assets** (*Medbay*, *Tactical Uplink*, *Engineering Bay*).
- **GM / Arbitrator**: Can be played self-directed or as a club Spec Ops league with a Campaign Master.

### 2.6 Warhammer: The Old World (*Narrative & Map Campaigns*)
- **Progression Unit**: **Regiments & Characters** (General, Battle Standard Bearer, Wizards).
- **XP & Advancements**: Classic Warhammer Fantasy / *Mighty Empires* style **Veteran Ranks** and **Magical Artefact** discoveries.
- **Injuries / Battle Scars**: Character injury/capture tables and regiment depletion/reinforcement between campaign turns.
- **Economy & Vault**: **Gold Crowns / Supply** generated from hex tiles to muster larger point limits or hire mercenaries.
- **Territories / Map**: **Hex-based Map Campaigns** (*Mighty Empires* / *Border Princes*) with fortresses, mines, and seasonal turns.
- **GM / Arbitrator**: Map Referee adjudicating strategic map moves and generating battles.

### 2.7 Blood Bowl (*Seasonal Leagues*)
- **Progression Unit**: **Individual Players** on a **Team Roster** (11–16 players + Coaching Staff).
- **XP & Advancements**: Players earn **Star Player Points (SPP)** from Touchdowns (3), Casualties (2), Completions (1), Interceptions (2), and MVP (4), spending SPP on **Random or Chosen Primary/Secondary Skills** or **Stat Increases** (raising Team Value / TV).
- **Injuries / Battle Scars**: **D16 Casualty Table** (*Badly Hurt*, *Seriously Hurt*, *Miss Next Game*, *Niggling Injury*, *-1 MA/AV/PA/AG/ST*, *Dead!*).
- **Economy & Vault**: **Treasury (Gold Pieces)**, **Team Value (TV)**, **Dedicated Fans**, **Re-rolls**, **Apothecary**, and **Inducements** (Petty Cash for the underdog).
- **Territories / Map**: None — structured as **League Rounds + Playoffs** (Divisions, Standings, Touchdown/Casualty leaderboards).
- **GM / Arbitrator**: **League Commissioner** who validates match reports, approves redrafting between seasons, and runs playoffs.

### 2.8 Bolt Action (*Theatre & Map Campaigns*)
- **Progression Unit**: **Platoon Squads, Officers & Vehicles** across historical WWII theatres (*Normandy*, *Stalingrad*, *Western Desert*).
- **XP & Advancements**: Squads progress in **Experience Level** (*Inexperienced → Regular → Veteran*) or gain theatre-specific traits.
- **Injuries / Battle Scars**: Squad attrition (strength reduction) & vehicle repair/recovery rolls between battles.
- **Economy & Vault**: **Requisition / Supply Points** to reinforce depleted squads or call in off-table support (artillery, air strikes).
- **Territories / Map**: **Operational Sector Maps** (supply lines, bridges, towns) determining attacker/defender and table terrain.
- **GM / Arbitrator**: Historical Umpire managing supply lines and scenario selection.

### 2.9 Star Wars: Legion (*Narrative & Special Operations Campaigns*)
- **Progression Unit**: **Commanders, Operatives & Corps/Special Forces Units** across galactic sectors (*Storm Over Ryloth*, *Special Operations*).
- **XP & Advancements**: Units unlock **Campaign Upgrades / Command Cards** and veteran promotions across linked narrative missions.
- **Injuries / Battle Scars**: Wounded commanders/units carry exhaustion or reduced starting manpower into subsequent missions.
- **Economy & Vault**: **Supply Tokens / Intel** spent between battles for upgrades or tactical advantages.
- **Territories / Map**: **Planetary Sector / Campaign Tree** (branching mission graph where winning Mission A determines Mission B).
- **GM / Arbitrator**: Optional Narrative Coordinator managing branching mission trees.

### 2.10 Marvel: Crisis Protocol (*Narrative Leagues & Ultimate Encounters*)
- **Progression Unit**: **Individual Superheroes / Villains** in an Affiliation Roster (10 characters).
- **XP & Advancements**: Campaign leagues (*Separation Anxiety*, *Absolute Carnage*, *Worthy*) grant **Campaign Tactic Cards**, temporary buffs, or relic tokens (e.g., Infinity Gems / Symbiotes).
- **Injuries / Battle Scars**: KO'd characters may start injured or carry narrative conditions into the next league round.
- **Economy & Vault**: **Victory Points / Campaign Tokens** used to unlock special Team Tactic Cards.
- **Territories / Map**: **City District / Crisis Map** controlled by affiliations during league cycles.
- **GM / Arbitrator**: Event Organizer tracking affiliation control and narrative story events.

---

## 3. All 6 Listed Role-Playing Games (RPGs) — How Each Implements Campaigns

### 3.1 Dungeons & Dragons 5e
- **Campaign Structure**: **Cooperative Party Narrative** (zero PvP) spanning Levels 1–20 across story arcs (*Tiers of Play*).
- **Progression**: **Milestone Leveling** or **XP** unlocking class features, spell slots, feats, and Proficiency Bonus increases.
- **Injuries / Consequences**: Death Saving Throws (3 fails = death, reversible via *Revivify*), Exhaustion levels, optional Lingering Injuries.
- **Economy & Vault**: Individual & Party Gold (`gp/sp/cp`), Magic Items (Attunement slots), optional Bastions (2024 rules).
- **GM Role**: **Dungeon Master (DM)** — builds the world, controls all NPCs/monsters, adjudicates rules, and paces the story.

### 3.2 Pathfinder 2e
- **Campaign Structure**: **Tactical Cooperative Adventure Paths** (1–20 or 1–10 / 11–20) with tight encounter math.
- **Progression**: Flat **1,000 XP per level** (or Milestone); every level grants Ancestry/Class/Skill/General Feats & proficiency tiers (*Trained → Expert → Master → Legendary*).
- **Injuries / Consequences**: **Dying** (1–4) and **Wounded** conditions; persistent conditions tracked round-by-round.
- **Economy & Vault**: Strict **Treasure by Level** curve, **Fundamental Runes** (Weapon/Armor potency & striking), Downtime *Earn Income* & *Crafting*.
- **GM Role**: **Game Master (GM)** — runs balanced encounters using XP budgets, Hero Points, and Secret Checks.

### 3.3 Call of Cthulhu (7e)
- **Campaign Structure**: **Investigative Cosmic Horror** (*Masks of Nyarlathotep*, *Horror on the Orient Express*) where survival and uncovering clues—not combat—define success.
- **Progression**: **Skill-check improvement** (tick skills used during a session; roll *above* current skill % during Development Phase to improve by `1D10`). No character "levels".
- **Injuries / Consequences**: **Sanity (SAN)** erosion, **Temporary / Indefinite Insanity** (Phobias & Manias), **Major Wounds** (≥50% max HP in one hit), and high lethality (backup investigators expected).
- **Economy & Vault**: **Credit Rating** (abstract spending level, cash & assets) and Mythos Tomes/Artifacts (which cost SAN to read!).
- **GM Role**: **Keeper of Arcane Lore** — manages clues, sanity rolls, handouts, and escalating dread.

### 3.4 Das Schwarze Auge (DSA 5 / *The Dark Eye*)
- **Campaign Structure**: **Deep Living-World Lore Campaigns** in Aventuria (*Theaterritter*, *Sternenträger*) with detailed regional history.
- **Progression**: **Abenteuerpunkte (AP / Adventure Points)** awarded per session and spent freely on Attributes, Talents (`3d20` checks), Spells, Liturgies, and Special Abilities (*Sonderfertigkeiten*).
- **Injuries / Consequences**: **Zustände (Conditions)** (*Schmerz*, *Betäubung*, *Furcht*, *Paralyse*, *Verwirrung*), Wounds, and permanent disadvantages.
- **Economy & Vault**: Dukaten / Silbertaler / Heller / Kreuzer, equipment quality, and social standing (*Stand*).
- **GM Role**: **Meister (SL)** — weaves official Aventurian metaplot with character backstories and social intrigue.

### 3.5 Shadowrun (5e/6e)
- **Campaign Structure**: **Episodic Heist / "Run" Structure** (Meet Mr. Johnson → Legwork → Infiltration → Extraction → Payout) linked by overarching corporate/street conspiracies.
- **Progression**: Dual economy — **Karma** (improves attributes, skills, spells, initiation) AND **Nuyen (¥)** (buys Cyberware, Bioware, Decks, Drones, Weapons).
- **Injuries / Consequences**: **Physical & Stun Condition Monitors**, **Essence Loss** (from cyberware), **Notoriety / Public Awareness / Street Cred** (social consequences).
- **Economy & Vault**: Nuyen (`¥`), **Contacts** (Connection/Loyalty ratings), **Lifestyle** (monthly upkeep: Street → Luxury), and Safehouses.
- **GM Role**: **Gamemaster** — orchestrates multi-layer security (Physical, Matrix, Astral) and corporate fallout.

### 3.6 Cyberpunk RED
- **Campaign Structure**: **Street-Level Survival & Gig Campaigns** in Night City (2045) driven by character **Lifepaths** and personal rivalries.
- **Progression**: **Improvement Points (IP)** spent on Skills & Role Abilities (*Solo, Netrunner, Tech, Fixer, Medtech, Rockerboy, etc.*) + **Eurodollars (eb)** for Cyberware & Gear.
- **Injuries / Consequences**: **Critical Injuries** (d66/2d6 table: *Broken Leg*, *Lost Eye*, *Crushed Fingers* requiring Medtech surgery), **Humanity Loss** → **Cyberpsychosis**, and high lethality.
- **Economy & Vault**: **Eurodollars (eb)**, **Monthly Rent & Lifestyle**, Night Markets, and Stash/Vehicles.
- **GM Role**: **Referee** — weaves player Lifepaths into Beats, Cliffhangers, and Night City faction politics.

---

## 4. Abstraction Evaluation — What We Generalized & Why

Comparing all 16 systems revealed **four high-value abstractions** where Necromunda-only code could immediately power **every Wargaming & RPG campaign** on GameTableSync:

| Feature | Before (Necromunda-Only) | After (Generalized Platform Abstraction) | Systems Unlocked |
|---|---|---|---|
| **1. Campaign Force CRUD API** | `/api/wargaming/gangs` (`kind: "necromunda_gang"`) | Added **`GET/POST/DELETE /api/wargaming/forces`** supporting both `necromunda_gang` and generic `wargaming_force` with `?system=` filtering (keeping `/api/wargaming/gangs` 100% backwards-compatible) | All **10 Wargames** |
| **2. Campaign Participant Force Linking & Summary** | `_serialize_necromunda_gang_summary` + `PUT /api/campaigns/<id>/my-character` | Added **`_serialize_wargaming_force_summary`** (handles `necromunda_gang`, `wargaming_force`, AND standard uploaded NewRecruit `ArmyList` rosters!) + **`PUT /api/campaigns/<id>/my-force`** alias | All **10 Wargames** + **6 RPGs** |
| **3. Campaign Force Roster Showcase UI** | `<NecromundaCampaignRosterPanel />` (rendered only if system contained `"necromunda"`) | Created **`<WargamingCampaignRosterPanel />`** in `packages/ui/components/tournament/` with system-aware resource units (`Cr/Rep`, `Pts/RP`, `Pts/Glory`, `TV/k GP`), rendered for **ALL `category === 'wargaming'` campaigns** (with `<NecromundaCampaignRosterPanel />` wrapping it cleanly) | All **10 Wargames** |
| **4. Client-Side Image Compression** | `compressImageToDataUrl` buried inside `packages/ui/components/necromunda/necromundaEngine.ts` | Extracted to **`packages/ui/utils/image.ts`** and exported from `@gts/ui` so Necromunda portraits, Campaign Journal illustrations, and future Crusade/RPG portraits share one utility | All **16 games** |
| **5. Campaign Journal & Chronicle** | Already universal (`CampaignJournalEntry`, `<CampaignJournalPanel />`) | Confirmed active on **every** campaign detail page regardless of Wargaming or RPG system, with GM Chronicles, image attachments, Player Mission Logs, Storybook modal, and `.md` export | All **16 games** |

### What Should Remain Game-Specific (Do NOT Over-Abstract)
- **Live In-Game Trackers**: Necromunda's *Bottle Test + Flesh Wounds + Pinning* (`<NecromundaLiveBattlePane />`) is fundamentally different from Blood Bowl's *Turn/Touchdown/Re-roll Tracker* or D&D's *Initiative/HP/AC GM Screen* (`<RpgGmScreenPanel />`). Keeping live battle panes system-specific prevents bloated lowest-common-denominator UX.
- **Injury / Casualty Dice Tables**: Necromunda's D66 Lasting Injury table, Blood Bowl's D16 Casualty table, 40K Crusade's D6 Out of Action test, and Cyberpunk RED's 2D6 Critical Injuries have distinct rules and should remain modular rule engines per system.

---

## 5. Dedicated Systems Implemented for All 5 Campaign Archetypes

Every one of the **5 Campaign Archetypes** now has both a **Player Companion Studio** and a **Multiplayer GM Command Board** (`<CampaignArchetypePanel />` + `PUT /api/campaigns/<id>/archetype-state`):

| Archetype | Systems Covered | Player Companion Studio | Multiplayer Campaign Command Board (`/campaigns/[id]`) |
|---|---|---|---|
| **A. Skirmish & Sports Leagues** (`skirmish_league`) | *Necromunda*, *Blood Bowl*, *Kill Team* | `<NecromundaCompanionStudio />` (`/necromunda`) + `<WargamingCampaignStudio />` (`/wargaming-campaign`) with `<SkirmishLeaguePane />` (Blood Bowl SPP `TD/CAS/COMP/INT/MVP`, Coaching Staff, Re-rolls, Apothecary, **D16 Casualty Roller**; Kill Team Spec Ops tracker, Rare Equipment Stash, **Base of Operations & Strategic Assets**) | Cycle/Season Phase header + **League & Turf Standings Table** (`W-D-L`, Turf/TDs, League Points) |
| **B. Army-Scale Narrative & Map** (`army_narrative`) | *Warhammer 40k*, *Age of Sigmar*, *Horus Heresy (30k)*, *The Old World* | `<WargamingCampaignStudio />` with `<ArmyNarrativePane />` (Order of Battle Supply Used vs. Supply Limit, RP/Glory/Crowns, Rank tiers, **Out-of-Action D6 Scar Roller**, Relics/Artefacts Vault, Stronghold & Hex Territories, Live Round/CP/VP + **Marked for Greatness**) | **Strategic Theatre / Hex Map Control Board** (Supply Cap + Sector/Hex nodes with Controller, Boon, and Contested toggle) |
| **C. Mission-Tree & Light Progression** (`mission_tree`) | *Bolt Action*, *Star Wars: Legion*, *Marvel: Crisis Protocol* | `<WargamingCampaignStudio />` with `<MissionTreePane />` (Unit Veterancy *Inexperienced → Regular → Veteran*, **Branching Mission-Tree Nodes** `Win → M2A / Loss → M2B`, and **Tactic Cards / Command Upgrades Deck**) | **Shared Branching Mission Tree** (Linked mission nodes, branching paths, and operational bonuses) |
| **D. Heroic Level-Based RPGs** (`rpg_heroic_level`) | *D&D 5e*, *Pathfinder 2e* | `<RpgCharacterStudio />` (`/rpg-builder`) with `<RpgCampaignProgressionPane />` (**XP & Milestone Level-Up**, Death Saves `3×✓/3×✗` or Dying/Wounded pips, **Attunement Slots / Fundamental Runes**, Gold Ledger) | **Party Milestone Tier, Shared Gold Vault, Bastion/Camp & Party Quest Log** |
| **E. Skill, Sanity & Dual-Economy Gig RPGs** (`rpg_skill_gig`) | *Call of Cthulhu 7e*, *DSA 5*, *Shadowrun* (d6 Pool + Glitch engine), *Cyberpunk RED* | `<RpgCharacterStudio />` with `<RpgCampaignProgressionPane />` (CoC **Used-Skill Checkmarks + Development Phase `1D100` Roller** & Phobias; DSA **AP Total/Spent Ledger + 5-Stage Zustände**; Shadowrun/Cyberpunk **Karma/IP + Nuyen ¥/eb, Essence/Humanity, Contacts & 2D6 Critical Injury Roller**) | **Investigation Clue / Active Gig Board + Campaign Threat / Corporate Heat / Mythos Doom Clock (`0–6`)** |
