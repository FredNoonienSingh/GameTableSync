"""
Rich, idempotent mock data for all 5 Campaign Archetypes, Companion Studios
(Necromunda, Wargaming Forces across 9 systems, RPG Character Sheets across 6 systems,
TCG Decks), Campaign Command Boards, and Illustrated Campaign Journals.
"""

from datetime import datetime, timedelta
from urllib.parse import quote

from extensions import db
from models import (
    ArmyList,
    Campaign,
    CampaignArchetype,
    CampaignArchetypeState,
    CampaignJournalEntry,
    CampaignParticipant,
    CampaignSession,
    Club,
    User,
)


def _svg_portrait(label: str, sub: str, bg1: str, bg2: str, accent: str) -> str:
    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">'
        f'<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">'
        f'<stop offset="0%" stop-color="{bg1}"/><stop offset="100%" stop-color="{bg2}"/>'
        f'</linearGradient></defs>'
        f'<rect width="160" height="160" rx="18" fill="url(#g)"/>'
        f'<circle cx="80" cy="64" r="34" fill="none" stroke="{accent}" stroke-width="3"/>'
        f'<text x="80" y="74" text-anchor="middle" fill="#ffffff" font-family="monospace" font-weight="800" font-size="24">{label}</text>'
        f'<text x="80" y="132" text-anchor="middle" fill="{accent}" font-family="sans-serif" font-weight="700" font-size="13">{sub}</text>'
        f'</svg>'
    )
    return f"data:image/svg+xml;utf8,{quote(svg)}"


def _svg_banner(chapter: str, title: str, subtitle: str, bg1: str, bg2: str, accent: str) -> str:
    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="800" height="280" viewBox="0 0 800 280">'
        f'<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">'
        f'<stop offset="0%" stop-color="{bg1}"/><stop offset="100%" stop-color="{bg2}"/>'
        f'</linearGradient></defs>'
        f'<rect width="800" height="280" rx="16" fill="url(#bg)"/>'
        f'<rect x="24" y="24" width="752" height="232" rx="10" fill="none" stroke="{accent}" stroke-opacity="0.45" stroke-width="2"/>'
        f'<text x="52" y="84" fill="{accent}" font-family="monospace" font-weight="800" font-size="16" letter-spacing="2">{chapter}</text>'
        f'<text x="52" y="142" fill="#ffffff" font-family="sans-serif" font-weight="800" font-size="32">{title}</text>'
        f'<text x="52" y="188" fill="#cbd5e1" font-family="sans-serif" font-size="18">{subtitle}</text>'
        f'</svg>'
    )
    return f"data:image/svg+xml;utf8,{quote(svg)}"


def _upsert_special_list(
    user: User,
    *,
    name: str,
    system: str,
    faction: str,
    points: int,
    roster_data: dict,
) -> ArmyList:
    row = ArmyList.query.filter_by(user_id=user.id, name=name).first()
    if row:
        row.system = system
        row.faction = faction
        row.points = points
        row.roster_data = roster_data
        db.session.flush()
        return row
    row = ArmyList(
        user_id=user.id,
        name=name,
        system=system,
        faction=faction,
        points=points,
        points_limit=None,
        roster_data=roster_data,
    )
    db.session.add(row)
    db.session.flush()
    return row


def _upsert_archetype_board(campaign: Campaign, archetype: CampaignArchetype, state_data: dict) -> None:
    board = CampaignArchetypeState.query.filter_by(campaign_id=campaign.id).first()
    if board:
        board.archetype = archetype.value
        board.state_data = state_data
    else:
        db.session.add(
            CampaignArchetypeState(
                campaign_id=campaign.id,
                archetype=archetype.value,
                state_data=state_data,
            )
        )


def _ensure_journal_entry(
    campaign: Campaign,
    author: User,
    *,
    entry_type: str,
    chapter_number: int,
    title: str,
    body: str,
    image_url: str | None = None,
) -> None:
    exists = CampaignJournalEntry.query.filter_by(
        campaign_id=campaign.id, title=title
    ).first()
    if not exists:
        db.session.add(
            CampaignJournalEntry(
                campaign_id=campaign.id,
                author_id=author.id,
                entry_type=entry_type,
                chapter_number=chapter_number,
                title=title,
                body=body,
                image_url=image_url,
            )
        )


def _ensure_campaign_participant(
    campaign: Campaign,
    user: User,
    *,
    role: str,
    faction_or_character: str,
    army_list: ArmyList | None,
) -> None:
    part = CampaignParticipant.query.filter_by(
        campaign_id=campaign.id, user_id=user.id
    ).first()
    if part:
        part.role = role
        part.faction_or_character = faction_or_character
        if army_list:
            part.army_list_id = army_list.id
    else:
        db.session.add(
            CampaignParticipant(
                campaign_id=campaign.id,
                user_id=user.id,
                role=role,
                faction_or_character=faction_or_character,
                army_list_id=army_list.id if army_list else None,
            )
        )


def _ensure_campaign_with_sessions(
    *,
    club: Club | None,
    creator: User,
    dm: User,
    name: str,
    system: str,
    category: str,
    campaign_type: str,
    setting: str,
    description: str,
    current_chapter: int,
    total_chapters: int,
    cadence: str,
    status: str,
    now: datetime,
    sessions: list[tuple[int, str, str, int, str]],
) -> Campaign:
    camp = Campaign.query.filter_by(name=name).first()
    if not camp:
        camp = Campaign(
            club_id=club.id if club else None,
            created_by_id=creator.id,
            dm_id=dm.id,
            name=name,
            system=system,
            category=category,
            campaign_type=campaign_type,
            setting=setting,
            description=description,
            is_virtual=False,
            max_players=10,
            current_chapter=current_chapter,
            total_chapters=total_chapters,
            session_cadence=cadence,
            status=status,
            start_date=now - timedelta(days=14),
        )
        db.session.add(camp)
        db.session.flush()
        for ch_num, s_title, s_sum, d_off, s_stat in sessions:
            db.session.add(
                CampaignSession(
                    campaign_id=camp.id,
                    chapter_number=ch_num,
                    title=s_title,
                    summary=s_sum,
                    scheduled_at=now + timedelta(days=d_off, hours=18),
                    status=s_stat,
                )
            )
    else:
        camp.dm_id = dm.id
        camp.current_chapter = current_chapter
    db.session.flush()
    return camp


def seed_campaign_archetypes_and_companions(
    *,
    admin_user: User,
    users: dict[str, User],
    clubs: dict[str, Club],
    now: datetime,
) -> None:
    """Populates companion rosters, RPG sheets, TCG decks, and live campaigns across all 5 archetypes."""

    # =========================================================================
    # 1. NECROMUNDA GANGS (Admin + Rivals for Sump Wars Campaign)
    # =========================================================================
    escher_gang = _upsert_special_list(
        admin_user,
        name="Sump Queens of Sector 7",
        system="Necromunda",
        faction="House Escher",
        points=1485,
        roster_data={
            "kind": "necromunda_gang",
            "gang": {
                "house": "House Escher",
                "credits": 190,
                "reputation": 6,
                "fighters": [
                    {
                        "id": "nec-f1",
                        "name": "Queen Belladonna",
                        "role": "Leader",
                        "status": "Active",
                        "cost": 265,
                        "xp": 14,
                        "advancements": ["+1 BS", "Spring Up"],
                        "injuries": ["Eye Injury (D66:43)"],
                        "weapons": ["Plasma Pistol", "Power Stiletto", "Chem-Synth"],
                        "wargear": ["Mesh Armour"],
                        "skills": ["Spring Up", "Dodge"],
                        "stats": {"M": '5"', "WS": "2+", "BS": "2+", "S": "3", "T": "3", "W": "2", "I": "2+", "A": "3", "Ld": "4+", "Cl": "4+", "Wil": "5+", "Int": "5+"},
                        "imageUrl": _svg_portrait("QB", "GANG QUEEN", "#3b0764", "#831843", "#f472b6"),
                        "backstory": "Claimed Sump Dock 7 after dueling a Goliath Forge-Tyrant atop the acid vats.",
                    },
                    {
                        "id": "nec-f2",
                        "name": "Nyx Venomblade",
                        "role": "Champion",
                        "status": "Active",
                        "cost": 230,
                        "xp": 9,
                        "advancements": ["+1 A"],
                        "injuries": [],
                        "weapons": ["Venom Claw", "Needle Rifle"],
                        "wargear": ["Mesh Armour"],
                        "skills": ["Combat Virtuoso"],
                        "stats": {"M": '6"', "WS": "2+", "BS": "3+", "S": "3", "T": "3", "W": "2", "I": "2+", "A": "3", "Ld": "5+", "Cl": "4+", "Wil": "6+", "Int": "6+"},
                        "imageUrl": _svg_portrait("NV", "DEATH-MAIDEN", "#4c1d95", "#1e1b4b", "#c084fc"),
                        "backstory": "Resurrected by House Chymists; speaks only in battle-cant.",
                    },
                    {
                        "id": "nec-f3",
                        "name": "Sable Spark",
                        "role": "Specialist",
                        "status": "In Recovery",
                        "cost": 165,
                        "xp": 7,
                        "advancements": ["Fast Shot"],
                        "injuries": ["Hobbled (D66:41)"],
                        "weapons": ["Chem-Thrower", "Lasgun"],
                        "wargear": ["Flak Armour"],
                        "skills": ["Fast Shot"],
                        "stats": {"M": '4"', "WS": "4+", "BS": "3+", "S": "3", "T": "3", "W": "1", "I": "3+", "A": "1", "Ld": "6+", "Cl": "5+", "Wil": "6+", "Int": "6+"},
                        "imageUrl": _svg_portrait("SS", "SPECIALIST", "#164e63", "#0f172a", "#38bdf8"),
                        "backstory": "Survived a collapsing promethium gantry in Cycle 2.",
                    },
                    {
                        "id": "nec-f4",
                        "name": "Jinx Little-Knife",
                        "role": "Juve",
                        "status": "Active",
                        "cost": 55,
                        "xp": 8,
                        "advancements": ["+1 M"],
                        "injuries": [],
                        "weapons": ["Stiletto Knife", "Autopistol"],
                        "wargear": [],
                        "skills": [],
                        "stats": {"M": '7"', "WS": "4+", "BS": "4+", "S": "3", "T": "3", "W": "1", "I": "2+", "A": "1", "Ld": "8+", "Cl": "7+", "Wil": "8+", "Int": "8+"},
                        "imageUrl": _svg_portrait("JL", "LITTLE SISTER", "#7c2d12", "#1c1917", "#fb923c"),
                        "backstory": "Fastest courier in the Underhive tunnels.",
                    },
                ],
                "vault": [
                    {"id": "v1", "name": "Master-Crafted Needle Pistol", "category": "Weapon", "cost": 45, "quantity": 1},
                    {"id": "v2", "name": "Medicae Kit", "category": "Wargear", "cost": 30, "quantity": 2},
                    {"id": "v3", "name": "Bionic Eye", "category": "Bionic", "cost": 60, "quantity": 1},
                ],
                "territories": [
                    {"id": "t1", "name": "Sump Dock 7 Settlement", "boon": "Free Juve on 6 (2D6)", "incomeDice": 1, "incomeMultiplier": 10, "controlled": True},
                    {"id": "t2", "name": "Chymist Narco Den", "boon": "+D6×10 Cr & Cheap Chems", "incomeDice": 2, "incomeMultiplier": 10, "controlled": True},
                    {"id": "t3", "name": "Promethium Cache IX", "boon": "Blaze ammo rerolls", "incomeDice": 2, "incomeMultiplier": 10, "controlled": True},
                ],
                "battleLog": [
                    {"id": "b1", "date": "2026-11-22", "opponent": "Iron Spiders (Van Saar)", "scenario": "Tunnel Skirmish", "outcome": "Win", "creditsEarned": 80, "reputationDelta": 2, "notes": ""},
                    {"id": "b2", "date": "2026-11-15", "opponent": "Red Butcher Cult", "scenario": "Border Dispute", "outcome": "Win", "creditsEarned": 60, "reputationDelta": 1, "notes": ""},
                ],
                "notes": "Saving 190 Cr in stash to recruit a Khimerix Brute before Takeover Phase.",
            },
        },
    )

    _upsert_special_list(
        admin_user,
        name="Forge-Tyrants of Ash Gate",
        system="Necromunda",
        faction="House Goliath",
        points=1290,
        roster_data={
            "kind": "necromunda_gang",
            "gang": {
                "house": "House Goliath",
                "credits": 95,
                "reputation": 4,
                "fighters": [
                    {
                        "id": "gol-1",
                        "name": "Korgath Iron-Jaw",
                        "role": "Leader",
                        "status": "Active",
                        "cost": 280,
                        "xp": 11,
                        "advancements": ["+1 T", "Nerves of Steel"],
                        "injuries": ["Humiliated (D66:51)"],
                        "weapons": ["Renderizer Serrated Axe", "Stub Cannon"],
                        "wargear": ["Furnace Plates"],
                        "skills": ["Nerves of Steel"],
                        "stats": {"M": '4"', "WS": "2+", "BS": "4+", "S": "4", "T": "5", "W": "3", "I": "4+", "A": "3", "Ld": "5+", "Cl": "4+", "Wil": "7+", "Int": "8+"},
                        "imageUrl": _svg_portrait("KI", "FORGE TYRANT", "#7f1d1d", "#1f2937", "#f87171"),
                        "backstory": "Vat-born champion of Foundry Pit 19.",
                    }
                ],
                "vault": [{"id": "gv1", "name": "Stimm-Slug Stash", "category": "Wargear", "cost": 30, "quantity": 2}],
                "territories": [{"id": "gt1", "name": "Smelting Works", "boon": "+1 S on charge in home turf", "incomeDice": 2, "incomeMultiplier": 10, "controlled": True}],
                "battleLog": [],
                "notes": "Ash Wastes heavy bruiser crew.",
            },
        },
    )

    vansaar_gang = _upsert_special_list(
        users["CommanderVex"],
        name="Iron Spiders Prime",
        system="Necromunda",
        faction="House Van Saar",
        points=1440,
        roster_data={
            "kind": "necromunda_gang",
            "gang": {
                "house": "House Van Saar",
                "credits": 140,
                "reputation": 5,
                "fighters": [
                    {
                        "id": "vs-1",
                        "name": "Prime Viktor Rho",
                        "role": "Leader",
                        "status": "Active",
                        "cost": 290,
                        "xp": 12,
                        "advancements": ["+1 Int", "Trick Shot"],
                        "injuries": ["Rad-Phage Scar"],
                        "weapons": ["Plasma Gun", "Energy Shield"],
                        "wargear": ["Armoured Bodyglove"],
                        "skills": ["Trick Shot"],
                        "stats": {"M": '4"', "WS": "4+", "BS": "2+", "S": "3", "T": "3", "W": "2", "I": "4+", "A": "2", "Ld": "4+", "Cl": "5+", "Wil": "5+", "Int": "3+"},
                        "imageUrl": _svg_portrait("VR", "ARCHOTEK PRIME", "#064e3b", "#0f172a", "#34d399"),
                        "backstory": "Guards the sealed STC vault beneath Sector 7.",
                    },
                    {
                        "id": "vs-2",
                        "name": "Augmek Kira-9",
                        "role": "Champion",
                        "status": "Active",
                        "cost": 225,
                        "xp": 8,
                        "advancements": ["Weaponsmith"],
                        "injuries": [],
                        "weapons": ["Las-Carbine", "Suppression Laser"],
                        "wargear": ["Armoured Bodyglove"],
                        "skills": ["Weaponsmith"],
                        "stats": {"M": '4"', "WS": "4+", "BS": "2+", "S": "3", "T": "3", "W": "2", "I": "4+", "A": "2", "Ld": "5+", "Cl": "5+", "Wil": "6+", "Int": "4+"},
                        "imageUrl": _svg_portrait("K9", "AUGMEK", "#065f46", "#111827", "#10b981"),
                        "backstory": "Dual-linked ocular targeting array.",
                    },
                ],
                "vault": [],
                "territories": [{"id": "vst1", "name": "Tech Bazaar", "boon": "Rare (10) trade access", "incomeDice": 2, "incomeMultiplier": 10, "controlled": True}],
                "battleLog": [],
                "notes": "",
            },
        },
    )

    cgc_gang = _upsert_special_list(
        users["ArchonKael"],
        name="Crimson Harvest Lodge",
        system="Necromunda",
        faction="Corpse Grinder Cult",
        points=1390,
        roster_data={
            "kind": "necromunda_gang",
            "gang": {
                "house": "Corpse Grinder Cult",
                "credits": 65,
                "reputation": 4,
                "fighters": [
                    {
                        "id": "cgc-1",
                        "name": "Lord of Sinew Malakor",
                        "role": "Leader",
                        "status": "Active",
                        "cost": 275,
                        "xp": 15,
                        "advancements": ["+1 S", "Berzerker"],
                        "injuries": ["Horrible Scars (Fearsome)"],
                        "weapons": ["Paired Heavy Chain Cleavers"],
                        "wargear": ["Butcher Mask"],
                        "skills": ["Berzerker"],
                        "stats": {"M": '5"', "WS": "2+", "BS": "5+", "S": "5", "T": "4", "W": "2", "I": "3+", "A": "4", "Ld": "5+", "Cl": "3+", "Wil": "6+", "Int": "7+"},
                        "imageUrl": _svg_portrait("MK", "BUTCHER LORD", "#7f1d1d", "#09090b", "#ef4444"),
                        "backstory": "Emerges from the Corpse-Starch Guild vents when the lights fail.",
                    }
                ],
                "vault": [],
                "territories": [{"id": "cgct1", "name": "Corpse-Starch Grinder", "boon": "Free Initiate recruitment", "incomeDice": 1, "incomeMultiplier": 10, "controlled": True}],
                "battleLog": [],
                "notes": "",
            },
        },
    )

    # =========================================================================
    # 2. WARGAMING CAMPAIGN FORCES ACROSS ALL 9 OTHER WARGAMES (Archetypes A/B/C)
    # =========================================================================
    bb_admin_force = _upsert_special_list(
        admin_user,
        name="Altdorf Royal Griffons",
        system="Blood Bowl",
        faction="Imperial Nobility",
        points=1165,
        roster_data={
            "kind": "wargaming_force",
            "force": {
                "faction": "Imperial Nobility",
                "supplyLimit": 1250,
                "treasury": 85,
                "reputation": 4,
                "units": [
                    {
                        "id": "bb-1",
                        "name": "Baron Heinrich #1",
                        "role": "Blitzer",
                        "status": "Active",
                        "veterancy": "Veteran",
                        "cost": 125,
                        "xp": 19,
                        "kills": 3,
                        "stats": {"MA": "7", "ST": "3", "AG": "3+", "PA": "4+", "AV": "9+"},
                        "advancements": ["Block", "Dodge", "Tackle"],
                        "injuries": [],
                        "weapons": ["Catch", "Pro"],
                        "imageUrl": _svg_portrait("#1", "NOBLE BLITZER", "#1e3a8a", "#172554", "#facc15"),
                        "backstory": "Scored 6 Touchdowns in the Altdorf Autumn Cup.",
                    },
                    {
                        "id": "bb-2",
                        "name": "Countess Helena #4",
                        "role": "Thrower",
                        "status": "Active",
                        "veterancy": "Regular",
                        "cost": 95,
                        "xp": 11,
                        "kills": 0,
                        "stats": {"MA": "6", "ST": "3", "AG": "3+", "PA": "2+", "AV": "9+"},
                        "advancements": ["Sure Hands", "Accurate"],
                        "injuries": ["Niggling Injury (D16:11)"],
                        "weapons": ["Pass", "Running Pass"],
                        "imageUrl": _svg_portrait("#4", "IMPERIAL THROWER", "#1d4ed8", "#0f172a", "#38bdf8"),
                        "backstory": "Famed for 60-yard hail-mary completions under Blitz pressure.",
                    },
                    {
                        "id": "bb-3",
                        "name": "Grogor the Ogre #16",
                        "role": "Big Guy",
                        "status": "Active",
                        "veterancy": "Regular",
                        "cost": 160,
                        "xp": 8,
                        "kills": 5,
                        "stats": {"MA": "5", "ST": "5", "AG": "4+", "PA": "5+", "AV": "10+"},
                        "advancements": ["Guard"],
                        "injuries": [],
                        "weapons": ["Mighty Blow (+1)", "Bone Head", "Throw Team-Mate"],
                        "imageUrl": _svg_portrait("16", "STADIUM OGRE", "#78350f", "#1c1917", "#f59e0b"),
                        "backstory": "Crowd favorite; has broken three Skaven collarbones this season.",
                    },
                ],
                "vault": [],
                "territories": [],
                "missionNodes": [],
                "tacticCards": [],
                "staff": {
                    "rerolls": 3,
                    "dedicatedFans": 4,
                    "apothecary": True,
                    "assistantCoaches": 1,
                    "cheerleaders": 1,
                    "activeSpecOp": "",
                    "specOpProgress": 0,
                    "specOpMax": 5,
                },
                "battleLog": [
                    {"id": "bbb1", "date": "2026-11-24", "opponent": "Gorgoth Gougers", "scenario": "Matchday 2", "outcome": "Win", "treasuryDelta": 65, "reputationDelta": 1}
                ],
                "notes": "Saving 85k GP for a second Imperial Blitzer before Playoffs.",
            },
        },
    )

    bb_rival_force = _upsert_special_list(
        users["WaaaghKalle"],
        name="Gorgoth Black Gougers",
        system="Blood Bowl",
        faction="Black Orcs",
        points=1140,
        roster_data={
            "kind": "wargaming_force",
            "force": {
                "faction": "Black Orcs",
                "supplyLimit": 1250,
                "treasury": 55,
                "reputation": 3,
                "units": [
                    {
                        "id": "bbo-1",
                        "name": "Uzgul Skullcrusher #2",
                        "role": "Blocker",
                        "status": "Active",
                        "veterancy": "Veteran",
                        "cost": 110,
                        "xp": 14,
                        "kills": 6,
                        "stats": {"MA": "4", "ST": "4", "AG": "4+", "PA": "5+", "AV": "10+"},
                        "advancements": ["Mighty Blow", "Guard"],
                        "injuries": [],
                        "weapons": ["Brawler", "Grab"],
                        "imageUrl": _svg_portrait("#2", "BLACK ORC", "#14532d", "#09090b", "#4ade80"),
                        "backstory": "Leads the league in Casualties.",
                    }
                ],
                "vault": [],
                "territories": [],
                "missionNodes": [],
                "tacticCards": [],
                "staff": {"rerolls": 3, "dedicatedFans": 3, "apothecary": True, "assistantCoaches": 0, "cheerleaders": 0, "activeSpecOp": "", "specOpProgress": 0, "specOpMax": 5},
                "battleLog": [],
                "notes": "",
            },
        },
    )

    _upsert_special_list(
        admin_user,
        name="Cadian 412th Shadow Kasrkin",
        system="Kill Team",
        faction="Kasrkin",
        points=10,
        roster_data={
            "kind": "wargaming_force",
            "force": {
                "faction": "Kasrkin",
                "supplyLimit": 20,
                "treasury": 4,
                "reputation": 3,
                "units": [
                    {
                        "id": "kt-1",
                        "name": "Sergeant Lukas Bast",
                        "role": "Leader",
                        "status": "Active",
                        "veterancy": "Veteran",
                        "cost": 1,
                        "xp": 17,
                        "kills": 7,
                        "stats": {"APL": "3", "M": '6"', "GA": "1", "DF": "3", "SV": "4+", "W": "9"},
                        "advancements": ["Tactical Gaze", "Deadly Marksman"],
                        "injuries": [],
                        "weapons": ["Power Weapon", "Hot-Shot Laspistol"],
                        "imageUrl": _svg_portrait("LB", "KASRKIN SGT", "#14532d", "#0f172a", "#22c55e"),
                        "backstory": "Veteran of Space Hulk Gallowdark Boarding Zone Delta.",
                    },
                    {
                        "id": "kt-2",
                        "name": "Corporal Mira Vance",
                        "role": "Sniper",
                        "status": "Active",
                        "veterancy": "Veteran",
                        "cost": 1,
                        "xp": 12,
                        "kills": 9,
                        "stats": {"APL": "2", "M": '6"', "GA": "1", "DF": "3", "SV": "4+", "W": "8"},
                        "advancements": ["Sharpshooter"],
                        "injuries": ["Sluggish (D6:3)"],
                        "weapons": ["Hot-Shot Marksman Rifle", "Camo Cloak"],
                        "imageUrl": _svg_portrait("MV", "SHARPSHOOTER", "#1e293b", "#09090b", "#38bdf8"),
                        "backstory": "Nine confirmed Exalted Sorcerer & Kommando eliminations.",
                    },
                ],
                "vault": [
                    {"id": "ktv1", "name": "Master-Crafted Hot-Shot Pack", "category": "Rare Equipment", "cost": 2},
                    {"id": "ktv2", "name": "Auto-Medicae Stimms", "category": "Rare Equipment", "cost": 2},
                ],
                "territories": [
                    {"id": "ktt1", "name": "Orbital Tactical Uplink", "sectorType": "Strategic Asset", "boon": "+1 CP in Turning Point 1", "controlled": True},
                    {"id": "ktt2", "name": "Forward Medbay", "sectorType": "Strategic Asset", "boon": "Re-roll 1 Casualty Test per game", "controlled": True},
                ],
                "missionNodes": [],
                "tacticCards": [],
                "staff": {"rerolls": 0, "dedicatedFans": 0, "apothecary": False, "assistantCoaches": 0, "cheerleaders": 0, "activeSpecOp": "Elimination Protocol (Op 1: 3/5)", "specOpProgress": 3, "specOpMax": 5},
                "battleLog": [],
                "notes": "",
            },
        },
    )

    crusade_40k_admin = _upsert_special_list(
        admin_user,
        name="Taskforce Omnissiah — Crusade Order of Battle",
        system="Warhammer 40k",
        faction="Space Marines",
        points=1340,
        roster_data={
            "kind": "wargaming_force",
            "force": {
                "faction": "Iron Hands (Space Marines)",
                "supplyLimit": 1500,
                "treasury": 6,
                "reputation": 5,
                "units": [
                    {
                        "id": "40k-1",
                        "name": "Iron Father Kardan Stronos",
                        "role": "Character",
                        "status": "Active",
                        "veterancy": "Veteran",
                        "cost": 115,
                        "xp": 22,
                        "kills": 8,
                        "stats": {"M": '5"', "T": "6", "SV": "2+", "W": "6", "LD": "6+", "OC": "1"},
                        "advancements": ["Artificer Bionics", "Omnissian Axe Masterwork"],
                        "injuries": [],
                        "weapons": ["Omnissian Power Axe", "Gorgon’s Wrath"],
                        "imageUrl": _svg_portrait("KS", "IRON FATHER", "#1e293b", "#020617", "#38bdf8"),
                        "backstory": "Spearheaded the breach at Nephilim Relay Station IV.",
                    },
                    {
                        "id": "40k-2",
                        "name": "Redemptor Dreadnought 'Ferrum'",
                        "role": "Vehicle",
                        "status": "Active",
                        "veterancy": "Veteran",
                        "cost": 210,
                        "xp": 18,
                        "kills": 11,
                        "stats": {"M": '8"', "T": "10", "SV": "2+", "W": "12", "LD": "6+", "OC": "4"},
                        "advancements": ["Venerable Chassis", "Overcharged Macro-Plasma"],
                        "injuries": ["Battle-Weary (D6:1)"],
                        "weapons": ["Macro Plasma Incinerator", "Redemptor Fist"],
                        "imageUrl": _svg_portrait("RD", "DREADNOUGHT", "#334155", "#09090b", "#94a3b8"),
                        "backstory": "Held the central bridge solo against three Chaos Daemon Engines.",
                    },
                    {
                        "id": "40k-3",
                        "name": "Heavy Intercessor Squad 'Gorgon'",
                        "role": "Battleline",
                        "status": "Active",
                        "veterancy": "Regular",
                        "cost": 100,
                        "xp": 9,
                        "kills": 5,
                        "stats": {"M": '5"', "T": "6", "SV": "3+", "W": "3", "LD": "6+", "OC": "2"},
                        "advancements": ["Grim Survivors"],
                        "injuries": [],
                        "weapons": ["Heavy Bolt Rifles", "Heavy Bolter"],
                        "imageUrl": _svg_portrait("HI", "BATTLELINE", "#1e3a8a", "#0f172a", "#60a5fa"),
                        "backstory": "Unbroken across four consecutive Pariah Nexus engagements.",
                    },
                ],
                "vault": [
                    {"id": "c4v1", "name": "Artificer Bionics", "category": "Crusade Relic", "cost": 1},
                    {"id": "c4v2", "name": "Laurels of Victory", "category": "Antiquity Relic", "cost": 2},
                ],
                "territories": [
                    {"id": "c4t1", "name": "Nephilim Relay Alpha", "sectorType": "Noctilith Node", "boon": "+1 RP after winning Control", "controlled": True},
                    {"id": "c4t2", "name": "Manufactorum Sub-Spire IX", "sectorType": "Industrial Hex", "boon": "+200 Supply Limit", "controlled": True},
                ],
                "missionNodes": [],
                "tacticCards": [],
                "staff": {"rerolls": 0, "dedicatedFans": 0, "apothecary": False, "assistantCoaches": 0, "cheerleaders": 0, "activeSpecOp": "", "specOpProgress": 0, "specOpMax": 5},
                "battleLog": [
                    {"id": "c4b1", "date": "2026-11-26", "opponent": "Black Legion Warband", "scenario": "Supply Raid", "outcome": "Win", "treasuryDelta": 1, "reputationDelta": 2}
                ],
                "notes": "Preparing 2,000 Pts escalation for Chapter 3.",
            },
        },
    )

    aos_ptg_admin = _upsert_special_list(
        admin_user,
        name="Anvils of Aqshy — Path to Glory",
        system="Age of Sigmar",
        faction="Stormcast Eternals",
        points=1180,
        roster_data={
            "kind": "wargaming_force",
            "force": {
                "faction": "Stormcast Eternals",
                "supplyLimit": 1500,
                "treasury": 8,
                "reputation": 4,
                "units": [
                    {
                        "id": "aos-1",
                        "name": "Lord-Vigilant Aurelius",
                        "role": "Hero",
                        "status": "Active",
                        "veterancy": "Veteran",
                        "cost": 180,
                        "xp": 16,
                        "kills": 6,
                        "stats": {"M": '12"', "H": "7", "SV": "3+", "C": "2"},
                        "advancements": ["Path of the Leader: Inspiring Command"],
                        "injuries": [],
                        "weapons": ["Hallowed Greataxe"],
                        "imageUrl": _svg_portrait("LA", "LORD-VIGILANT", "#78350f", "#1e1b4b", "#fbbf24"),
                        "backstory": "Swore an oath to reclaim the Emberstone Gates of Aqshy.",
                    }
                ],
                "vault": [{"id": "aosv1", "name": "Blade of Carving Emberstone", "category": "Artefact of Power", "cost": 3}],
                "territories": [{"id": "aost1", "name": "Sigmarite Sanctuary Bastion", "sectorType": "Stronghold", "boon": "+2 Hero Capacity", "controlled": True}],
                "missionNodes": [],
                "tacticCards": [],
                "staff": {"rerolls": 0, "dedicatedFans": 0, "apothecary": False, "assistantCoaches": 0, "cheerleaders": 0, "activeSpecOp": "", "specOpProgress": 0, "specOpMax": 5},
                "battleLog": [],
                "notes": "",
            },
        },
    )

    # Remaining 5 wargames so EVERY tab in /account/systems/wargaming has rich Campaign Force data!
    for sys_id, f_name, fac_name, pts_val, arch_type in [
        ("Horus Heresy (30k)", "VIIth Legion Stone Gauntlet", "Imperial Fists", 1950, "army"),
        ("The Old World", "Duchy of Couronne Grail Host", "Kingdom of Bretonnia", 1240, "army"),
        ("Bolt Action", "101st Airborne Easy Platoon", "US Army", 995, "tree"),
        ("Star Wars: Legion", "501st Ryloth Taskforce", "Galactic Republic", 795, "tree"),
        ("Marvel Crisis Protocol", "Avengers Manhattan Strike Team", "Avengers", 18, "tree"),
    ]:
        _upsert_special_list(
            admin_user,
            name=f_name,
            system=sys_id,
            faction=fac_name,
            points=pts_val,
            roster_data={
                "kind": "wargaming_force",
                "force": {
                    "faction": fac_name,
                    "supplyLimit": 20 if sys_id == "Marvel Crisis Protocol" else (2000 if "30k" in sys_id else 1000),
                    "treasury": 4,
                    "reputation": 3,
                    "units": [
                        {
                            "id": f"u-{sys_id[:3]}-1",
                            "name": f"{fac_name} Commander",
                            "role": "Commander",
                            "status": "Active",
                            "veterancy": "Veteran",
                            "cost": 5 if sys_id == "Marvel Crisis Protocol" else 185,
                            "xp": 12,
                            "kills": 4,
                            "stats": {"M": '6"', "SV": "3+", "W": "5"},
                            "advancements": ["Campaign Veteran"],
                            "injuries": [],
                            "weapons": ["Signature Weapon"],
                            "imageUrl": _svg_portrait(fac_name[:2].upper(), sys_id[:12].upper(), "#1e3a8a", "#09090b", "#38bdf8"),
                            "backstory": f"Decorated veteran of the {sys_id} narrative campaign.",
                        }
                    ],
                    "vault": [{"id": "rv-1", "name": "Masterwork Command Relic", "category": "Relic", "cost": 2}] if arch_type == "army" else [],
                    "territories": [{"id": "rt-1", "name": "Central Citadel Hex", "sectorType": "Fortress", "boon": "+1 Strategic Initiative", "controlled": True}] if arch_type == "army" else [],
                    "missionNodes": [
                        {"id": "m1", "code": "M1", "title": "Vanguard Drop", "outcome": "Win", "winNextCode": "M2A", "lossNextCode": "M2B", "bonus": "+1 Command / Supply"},
                        {"id": "m2a", "code": "M2A", "title": "Breakthrough Spearhead", "outcome": "Pending", "winNextCode": "M3", "lossNextCode": "M3", "bonus": "Flank Deployment"},
                    ] if arch_type == "tree" else [],
                    "tacticCards": ["Forward Recon", "Inspired Leadership", "Rapid Reinforcements"] if arch_type == "tree" else [],
                    "staff": {"rerolls": 0, "dedicatedFans": 0, "apothecary": False, "assistantCoaches": 0, "cheerleaders": 0, "activeSpecOp": "", "specOpProgress": 0, "specOpMax": 5},
                    "battleLog": [],
                    "notes": "",
                },
            },
        )

    swl_admin_force = ArmyList.query.filter_by(user_id=admin_user.id, name="501st Ryloth Taskforce").first()

    # =========================================================================
    # 3. RPG CHARACTERS ACROSS ALL 6 SYSTEMS (Archetypes D & E)
    # =========================================================================
    dnd_paladin = _upsert_special_list(
        admin_user,
        name="Ser Vaelen Thorne",
        system="D&D 5e",
        faction="Oath of Vengeance Paladin",
        points=5,
        roster_data={
            "kind": "rpg_character",
            "subtitle": "Human • Oath of Vengeance Paladin",
            "sheet": {
                "roleOrClass": "Paladin (Vengeance)",
                "ancestryOrOrigin": "Human • Ravenloft Veteran",
                "level": 5,
                "hpCurrent": 44,
                "hpMax": 49,
                "defenseLabel": "AC",
                "defenseValue": 19,
                "speedOrInitiative": "30 ft • Init +1",
                "resources": [
                    {"key": "spell_1", "label": "Lv.1 Slots", "current": 3, "max": 4},
                    {"key": "spell_2", "label": "Lv.2 Slots", "current": 2, "max": 2},
                    {"key": "lay_hands", "label": "Lay on Hands", "current": 20, "max": 25},
                ],
                "attributes": [
                    {"key": "STR", "label": "STR", "value": 18},
                    {"key": "DEX", "label": "DEX", "value": 12},
                    {"key": "CON", "label": "CON", "value": 14},
                    {"key": "INT", "label": "INT", "value": 10},
                    {"key": "WIS", "label": "WIS", "value": 12},
                    {"key": "CHA", "label": "CHA", "value": 16},
                ],
                "skills": [
                    {"id": "ath", "name": "Athletics", "attrKey": "STR", "value": 7, "proficient": True},
                    {"id": "itm", "name": "Intimidation", "attrKey": "CHA", "value": 6, "proficient": True},
                    {"id": "rel", "name": "Religion", "attrKey": "INT", "value": 3, "proficient": True},
                ],
                "attacks": [
                    {"id": "sunblade", "name": "Sunblade of Barovia", "attackValue": 8, "damageFormula": "1d8+6", "notes": "Radiant (+1d8 vs Undead)"},
                ],
                "abilities": [
                    {"id": "div_smite", "name": "Divine Smite", "cost": "Spell Slot", "description": "+2d8 radiant damage (+1d8 per slot above 1st, +1d8 vs Undead/Fiend)."},
                    {"id": "vow_enmity", "name": "Vow of Enmity", "cost": "Bonus Action", "description": "Gain Advantage on attack rolls against one creature within 10 ft for 1 minute."},
                ],
                "equipment": "Plate Armor, Shield of the Silver Dragon, Sunblade, Holy Symbol of Ravenkind, 340 GP",
                "notes": "Sworn to break Count Strahd's hold over Vallaki.",
                "campaignProgression": {
                    "xpCurrent": 8200,
                    "xpTarget": 14000,
                    "goldOrCash": 340,
                    "karmaOrIp": 0,
                    "apTotal": 0,
                    "apSpent": 0,
                    "essenceOrHumanity": 6,
                    "lifestyle": "",
                    "deathSavesSuccess": 1,
                    "deathSavesFail": 0,
                    "dyingValue": 0,
                    "woundedValue": 0,
                    "attunementsOrRunes": ["Sunblade (+2 Radiant)", "Cloak of Protection (+1 AC/Saves)"],
                    "phobiasAndScars": [],
                    "dsaConditions": {},
                    "contacts": [],
                },
            },
        },
    )

    _upsert_special_list(
        admin_user,
        name="Lyra Starweaver",
        system="Pathfinder 2e",
        faction="Laughing Shadow Magus",
        points=4,
        roster_data={
            "kind": "rpg_character",
            "subtitle": "Elf • Laughing Shadow Magus",
            "sheet": {
                "roleOrClass": "Magus",
                "ancestryOrOrigin": "Whisper Elf",
                "level": 4,
                "hpCurrent": 42,
                "hpMax": 46,
                "defenseLabel": "AC",
                "defenseValue": 21,
                "speedOrInitiative": "35 ft • Perc +8",
                "resources": [
                    {"key": "focus", "label": "Focus Pool", "current": 2, "max": 2},
                    {"key": "hero", "label": "Hero Points", "current": 2, "max": 3},
                ],
                "attributes": [
                    {"key": "STR", "label": "STR", "value": 12},
                    {"key": "DEX", "label": "DEX", "value": 18},
                    {"key": "CON", "label": "CON", "value": 14},
                    {"key": "INT", "label": "INT", "value": 16},
                    {"key": "WIS", "label": "WIS", "value": 12},
                    {"key": "CHA", "label": "CHA", "value": 10},
                ],
                "skills": [
                    {"id": "arc", "name": "Arcana", "attrKey": "INT", "value": 11, "proficient": True},
                    {"id": "acr", "name": "Acrobatics", "attrKey": "DEX", "value": 10, "proficient": True},
                ],
                "attacks": [
                    {"id": "rapier", "name": "+1 Striking Rapier", "attackValue": 11, "damageFormula": "2d6+4", "notes": "Deadly d8, Finesse"},
                ],
                "abilities": [
                    {"id": "spellstrike", "name": "Spellstrike", "cost": "2 Actions", "description": "Cast a spell and deliver it through a melee weapon Strike."},
                ],
                "equipment": "+1 Striking Rapier, +1 Explorer's Clothing, Spellbook, 120 GP",
                "notes": "Exploring Gauntlight Ruins Floor 3.",
                "campaignProgression": {
                    "xpCurrent": 650,
                    "xpTarget": 1000,
                    "goldOrCash": 120,
                    "karmaOrIp": 0,
                    "apTotal": 0,
                    "apSpent": 0,
                    "essenceOrHumanity": 6,
                    "lifestyle": "",
                    "deathSavesSuccess": 0,
                    "deathSavesFail": 0,
                    "dyingValue": 0,
                    "woundedValue": 1,
                    "attunementsOrRunes": ["+1 Weapon Potency Rune", "Striking Rune", "+1 Armor Potency Rune"],
                    "phobiasAndScars": [],
                    "dsaConditions": {},
                    "contacts": [],
                },
            },
        },
    )

    coc_investigator = _upsert_special_list(
        admin_user,
        name="Prof. Arthur Pendelton",
        system="Call of Cthulhu 7e",
        faction="Miskatonic Antiquarian",
        points=1,
        roster_data={
            "kind": "rpg_character",
            "subtitle": "Miskatonic University Folklorist (1928)",
            "sheet": {
                "roleOrClass": "Professor of Folklore",
                "ancestryOrOrigin": "Arkham, Massachusetts",
                "level": 1,
                "hpCurrent": 10,
                "hpMax": 11,
                "defenseLabel": "Dodge",
                "defenseValue": 32,
                "speedOrInitiative": "MOV 7 • Build 0",
                "resources": [
                    {"key": "sanity", "label": "Sanity (SAN)", "current": 48, "max": 92},
                    {"key": "luck", "label": "Luck", "current": 54, "max": 99},
                    {"key": "mp", "label": "Magic Points", "current": 13, "max": 13},
                ],
                "attributes": [
                    {"key": "STR", "label": "STR", "value": 45},
                    {"key": "CON", "label": "CON", "value": 55},
                    {"key": "SIZ", "label": "SIZ", "value": 55},
                    {"key": "DEX", "label": "DEX", "value": 60},
                    {"key": "APP", "label": "APP", "value": 55},
                    {"key": "INT", "label": "INT", "value": 80},
                    {"key": "POW", "label": "POW", "value": 65},
                    {"key": "EDU", "label": "EDU", "value": 85},
                ],
                "skills": [
                    {"id": "lib", "name": "Library Use", "attrKey": "EDU", "value": 75, "proficient": True, "usedCheck": True},
                    {"id": "spot", "name": "Spot Hidden", "attrKey": "INT", "value": 62, "proficient": True, "usedCheck": True},
                    {"id": "occ", "name": "Occult", "attrKey": "EDU", "value": 58, "proficient": True, "usedCheck": True},
                    {"id": "mythos", "name": "Cthulhu Mythos", "attrKey": "INT", "value": 7, "proficient": False, "usedCheck": False},
                ],
                "attacks": [
                    {"id": "rev", "name": ".32 Derringer", "attackValue": 40, "damageFormula": "1d8", "notes": "Concealed coat pocket"},
                ],
                "abilities": [
                    {"id": "elder_sign", "name": "Translated Gilman Rubbings", "cost": "1D4 SAN", "description": "Reveals Deep One Reef coordinates off Devil Reef."},
                ],
                "equipment": "Gilman Hotel Notebook, Brass Oil Lantern, .32 Derringer, Miskatonic Library Key",
                "notes": "Three skills ticked for post-chapter Investigator Development Phase!",
                "campaignProgression": {
                    "xpCurrent": 0,
                    "xpTarget": 100,
                    "goldOrCash": 180,
                    "karmaOrIp": 0,
                    "apTotal": 0,
                    "apSpent": 0,
                    "essenceOrHumanity": 6,
                    "lifestyle": "Credit Rating 45%",
                    "deathSavesSuccess": 0,
                    "deathSavesFail": 0,
                    "dyingValue": 0,
                    "woundedValue": 0,
                    "attunementsOrRunes": [],
                    "phobiasAndScars": ["Thalassophobia (Dread of Ocean Waves)", "Gilman Reef Nightmare"],
                    "dsaConditions": {},
                    "contacts": [],
                },
            },
        },
    )

    _upsert_special_list(
        admin_user,
        name="Magister Alrik von Gareth",
        system="DSA 5",
        faction="Gildenmagier (Schwert & Stab)",
        points=1350,
        roster_data={
            "kind": "rpg_character",
            "subtitle": "Mittelreicher • Kampfmagier (1350 AP)",
            "sheet": {
                "roleOrClass": "Gildenmagier",
                "ancestryOrOrigin": "Gareth, Mittelreich",
                "level": 1350,
                "hpCurrent": 27,
                "hpMax": 30,
                "defenseLabel": "RS",
                "defenseValue": 2,
                "speedOrInitiative": "GS 8 • INI 13",
                "resources": [
                    {"key": "asp", "label": "Astralenergie (AsP)", "current": 28, "max": 34},
                    {"key": "schips", "label": "Schicksalspunkte", "current": 2, "max": 3},
                ],
                "attributes": [
                    {"key": "MU", "label": "MU", "value": 14},
                    {"key": "KL", "label": "KL", "value": 15},
                    {"key": "IN", "label": "IN", "value": 14},
                    {"key": "CH", "label": "CH", "value": 13},
                    {"key": "FF", "label": "FF", "value": 12},
                    {"key": "GE", "label": "GE", "value": 12},
                    {"key": "KO", "label": "KO", "value": 13},
                    {"key": "KK", "label": "KK", "value": 11},
                ],
                "skills": [
                    {"id": "magiekunde", "name": "Magiekunde", "attrKey": "KL,KL,IN", "value": 11, "proficient": True},
                    {"id": "sinn", "name": "Sinnesschärfe", "attrKey": "KL,IN,IN", "value": 8, "proficient": True},
                    {"id": "wille", "name": "Willenskraft", "attrKey": "MU,IN,CH", "value": 9, "proficient": True},
                ],
                "attacks": [
                    {"id": "magierstab", "name": "Magierstab (Flammenschwert)", "attackValue": 13, "damageFormula": "1d6+4", "notes": "Magisch / Feuer"},
                ],
                "abilities": [
                    {"id": "ignifaxius", "name": "Ignifaxius Flammenstrahl", "cost": "8 AsP", "description": "2W6 + QS×2 Feuerschaden auf bis zu 16 Schritt."},
                ],
                "equipment": "Magierrobe, gebundener Magierstab, Vademecum, 48 Dukaten",
                "notes": "90 AP frei verfügbar für nächste Steigerungsphase.",
                "campaignProgression": {
                    "xpCurrent": 0,
                    "xpTarget": 100,
                    "goldOrCash": 48,
                    "karmaOrIp": 0,
                    "apTotal": 1350,
                    "apSpent": 1260,
                    "essenceOrHumanity": 6,
                    "lifestyle": "Stand: Gelehrter",
                    "deathSavesSuccess": 0,
                    "deathSavesFail": 0,
                    "dyingValue": 0,
                    "woundedValue": 0,
                    "attunementsOrRunes": [],
                    "phobiasAndScars": [],
                    "dsaConditions": {"Schmerz": 1, "Betäubung": 1, "Furcht": 0, "Paralyse": 0, "Verwirrung": 0},
                    "contacts": [],
                },
            },
        },
    )

    sr_samurai = _upsert_special_list(
        admin_user,
        name="Razorwire (Street Samurai)",
        system="Shadowrun",
        faction="Chromed Razor / Infiltrator",
        points=24,
        roster_data={
            "kind": "rpg_character",
            "subtitle": "Human • Seattle Street Samurai (24 Karma)",
            "sheet": {
                "roleOrClass": "Street Samurai",
                "ancestryOrOrigin": "Human • Redmond Barrens",
                "level": 24,
                "hpCurrent": 10,
                "hpMax": 11,
                "defenseLabel": "REA+INT",
                "defenseValue": 11,
                "speedOrInitiative": "11 + 3d6 • Phys Limit 7",
                "resources": [
                    {"key": "stun", "label": "Stun Track", "current": 9, "max": 10},
                    {"key": "edge", "label": "Edge", "current": 3, "max": 4},
                ],
                "attributes": [
                    {"key": "BOD", "label": "BOD", "value": 5},
                    {"key": "AGI", "label": "AGI", "value": 7},
                    {"key": "REA", "label": "REA", "value": 6},
                    {"key": "STR", "label": "STR", "value": 5},
                    {"key": "WIL", "label": "WIL", "value": 4},
                    {"key": "LOG", "label": "LOG", "value": 3},
                    {"key": "INT", "label": "INT", "value": 5},
                    {"key": "CHA", "label": "CHA", "value": 3},
                    {"key": "EDG", "label": "EDG", "value": 4},
                ],
                "skills": [
                    {"id": "pistols", "name": "Pistols (Semi-Auto)", "attrKey": "AGI", "value": 6, "proficient": True},
                    {"id": "blades", "name": "Blades (Katana)", "attrKey": "AGI", "value": 6, "proficient": True},
                    {"id": "sneak", "name": "Sneaking (Urban)", "attrKey": "AGI", "value": 5, "proficient": True},
                ],
                "attacks": [
                    {"id": "ares", "name": "Ares Predator V (Smartlink)", "attackValue": 15, "damageFormula": "2d6+4", "notes": "8P • AP -1"},
                    {"id": "mono", "name": "Monofilament Katana", "attackValue": 13, "damageFormula": "2d6+5", "notes": "10P • AP -3"},
                ],
                "abilities": [
                    {"id": "wired2", "name": "Wired Reflexes (Rating 2)", "cost": "3.0 Essence", "description": "+2 Reaction and +2d6 Initiative Dice."},
                    {"id": "smart", "name": "Cybereyes + Smartlink", "cost": "0.2 Essence", "description": "+2 Dice Pool with Smartgun systems, Thermographic vision."},
                ],
                "equipment": "Lined Coat (9), Fake SIN Rating 4 (Kenji Sato), DocWagon Gold Contract, 18,500 ¥",
                "notes": "Hired for the Renraku Arcology Sub-Level 14 extraction.",
                "campaignProgression": {
                    "xpCurrent": 0,
                    "xpTarget": 100,
                    "goldOrCash": 18500,
                    "karmaOrIp": 24,
                    "apTotal": 0,
                    "apSpent": 0,
                    "essenceOrHumanity": 2.8,
                    "lifestyle": "Middle Lifestyle (5,000 ¥/mo)",
                    "deathSavesSuccess": 0,
                    "deathSavesFail": 0,
                    "dyingValue": 0,
                    "woundedValue": 0,
                    "attunementsOrRunes": [],
                    "phobiasAndScars": ["Renraku Red Samurai Vendetta"],
                    "dsaConditions": {},
                    "contacts": [
                        {"id": "sr-c1", "name": "Mr. Takahashi", "role": "Downtown Fixer", "connection": 5, "loyalty": 3},
                        {"id": "sr-c2", "name": "Dr. Elena 'Stitch' Novak", "role": "Shadow Clinic Cyberdoc", "connection": 3, "loyalty": 4},
                    ],
                },
            },
        },
    )

    _upsert_special_list(
        admin_user,
        name="Valerie 'Vex' Kovacs",
        system="Cyberpunk RED",
        faction="Solo (Combat Awareness 5)",
        points=5,
        roster_data={
            "kind": "rpg_character",
            "subtitle": "Night City Edgerunner • Solo Rank 5",
            "sheet": {
                "roleOrClass": "Solo",
                "ancestryOrOrigin": "Watson Kabuki Streetkid",
                "level": 5,
                "hpCurrent": 38,
                "hpMax": 45,
                "defenseLabel": "SP",
                "defenseValue": 11,
                "speedOrInitiative": "MOVE 7 • Ref +8",
                "resources": [
                    {"key": "humanity", "label": "Humanity", "current": 44, "max": 60},
                    {"key": "luck", "label": "Luck Pool", "current": 5, "max": 7},
                ],
                "attributes": [
                    {"key": "INT", "label": "INT", "value": 6},
                    {"key": "REF", "label": "REF", "value": 8},
                    {"key": "DEX", "label": "DEX", "value": 7},
                    {"key": "TECH", "label": "TECH", "value": 5},
                    {"key": "COOL", "label": "COOL", "value": 7},
                    {"key": "WILL", "label": "WILL", "value": 6},
                    {"key": "LUCK", "label": "LUCK", "value": 7},
                    {"key": "MOVE", "label": "MOVE", "value": 7},
                    {"key": "BODY", "label": "BODY", "value": 8},
                    {"key": "EMP", "label": "EMP", "value": 6},
                ],
                "skills": [
                    {"id": "handgun", "name": "Handgun", "attrKey": "REF", "value": 6, "proficient": True},
                    {"id": "evasion", "name": "Evasion", "attrKey": "DEX", "value": 6, "proficient": True},
                    {"id": "streetwise", "name": "Streetwise", "attrKey": "COOL", "value": 5, "proficient": True},
                ],
                "attacks": [
                    {"id": "malorian", "name": "Excellent Heavy Pistol", "attackValue": 15, "damageFormula": "3d6", "notes": "ROF 2 • AP Ammo"},
                ],
                "abilities": [
                    {"id": "sandevistan", "name": "Kerenzikov Speedware", "cost": "14 HL", "description": "Permanent +2 to Initiative Rolls."},
                ],
                "equipment": "Subdermal Armor (SP 11), Agent, Medscanner, 3,200 eb",
                "notes": "",
                "campaignProgression": {
                    "xpCurrent": 0,
                    "xpTarget": 100,
                    "goldOrCash": 3200,
                    "karmaOrIp": 140,
                    "apTotal": 0,
                    "apSpent": 0,
                    "essenceOrHumanity": 44,
                    "lifestyle": "Cube Hotel / Kibble (1,000 eb/mo)",
                    "deathSavesSuccess": 0,
                    "deathSavesFail": 0,
                    "dyingValue": 0,
                    "woundedValue": 0,
                    "attunementsOrRunes": [],
                    "phobiasAndScars": ["Crushed Fingers (2D6:11)"],
                    "dsaConditions": {},
                    "contacts": [
                        {"id": "cp-c1", "name": "Wakako Okada", "role": "Westbrook Fixer", "connection": 6, "loyalty": 3},
                    ],
                },
            },
        },
    )

    # Party companion sheets for fellow players in Barovia & Shadowrun
    clara_wiz = _upsert_special_list(
        users["AzoriusClara"],
        name="Lyra Dawnwhisper",
        system="D&D 5e",
        faction="Order of Scribes Wizard",
        points=5,
        roster_data={
            "kind": "rpg_character",
            "subtitle": "High Elf • Wizard Lv.5",
            "sheet": {
                "roleOrClass": "Wizard (Scribes)",
                "ancestryOrOrigin": "High Elf",
                "level": 5,
                "hpCurrent": 30,
                "hpMax": 32,
                "defenseLabel": "AC",
                "defenseValue": 15,
                "speedOrInitiative": "30 ft",
                "resources": [{"key": "arcane_rec", "label": "Lv.3 Slots", "current": 2, "max": 2}],
                "attributes": [{"key": "INT", "label": "INT", "value": 18}],
                "skills": [],
                "attacks": [],
                "abilities": [],
                "equipment": "",
                "notes": "",
            },
        },
    )

    mira_decker = _upsert_special_list(
        users["NecronMira"],
        name="ZeroCool (Matrix Decker)",
        system="Shadowrun",
        faction="Elf Decker",
        points=22,
        roster_data={
            "kind": "rpg_character",
            "subtitle": "Elf • Matrix Decker",
            "sheet": {
                "roleOrClass": "Decker",
                "ancestryOrOrigin": "Elf",
                "level": 22,
                "hpCurrent": 9,
                "hpMax": 9,
                "defenseLabel": "REA+INT",
                "defenseValue": 9,
                "speedOrInitiative": "9 + 4d6 (Hot-Sim)",
                "resources": [
                    {"key": "stun", "label": "Stun Track", "current": 10, "max": 10},
                    {"key": "edge", "label": "Edge", "current": 2, "max": 3},
                ],
                "attributes": [{"key": "LOG", "label": "LOG", "value": 7}],
                "skills": [],
                "attacks": [],
                "abilities": [],
                "equipment": "Renraku Tsurugi Cyberdeck",
                "notes": "",
            },
        },
    )

    # =========================================================================
    # 4. LIVE MULTIPLAYER CAMPAIGNS POPULATED FOR ALL 5 ARCHETYPES
    # =========================================================================
    iron_bastion = clubs["iron_bastion"]
    rhinefall = clubs["rhinefall_cologne"]
    citadel_berlin = clubs["citadel_berlin"]
    leipzig = clubs["leipzig_spellforge"]
    neckar = clubs["neckar_arena"]

    # --- ARCHETYPE A1: NECROMUNDA DOMINION CAMPAIGN ---
    camp_necro = _ensure_campaign_with_sessions(
        club=iron_bastion,
        creator=admin_user,
        dm=admin_user,
        name="Underhive Dominion: Schlacht um Sektor 7",
        system="Necromunda",
        category="wargaming",
        campaign_type="Dominion Campaign",
        setting="Hive Primus — Sump Dock 7",
        description="Narrative 6-Zyklen-Dominion-Kampagne mit bemalten Gangs, D66-Verletzungen, Territorien-Einkommen und illustrierter Kampagnen-Chronik.",
        current_chapter=3,
        total_chapters=6,
        cadence="Wöchentlich (Mittwochs)",
        status="In Progress",
        now=now,
        sessions=[
            (1, "Zyklus 1: Landnahme im Sumpf-Dock", "Besetzung der unbeanspruchten Promethium-Raffinerien.", -14, "Completed"),
            (2, "Zyklus 2: Nacht der langen Stilette", "Hinterhalte in den Lüftungsschächten unter Sektor 7.", -7, "Completed"),
            (3, "Zyklus 3: Downtime & Kopfgeldjagd", "Erholung, Handel auf dem Schwarzmarkt und Showdown am Säurebecken.", 2, "Scheduled"),
        ],
    )
    _ensure_campaign_participant(camp_necro, admin_user, role="Arbitrator & Player", faction_or_character="Sump Queens of Sector 7", army_list=escher_gang)
    _ensure_campaign_participant(camp_necro, users["CommanderVex"], role="Player", faction_or_character="Iron Spiders Prime", army_list=vansaar_gang)
    _ensure_campaign_participant(camp_necro, users["ArchonKael"], role="Player", faction_or_character="Crimson Harvest Lodge", army_list=cgc_gang)
    _upsert_archetype_board(
        camp_necro,
        CampaignArchetype.SKIRMISH_LEAGUE,
        {
            "phase_name": "Zyklus 3 — Downtime & Takeover",
            "standings": [
                {"id": "st-1", "name": "Sump Queens of Sector 7 (Escher)", "wins": 4, "draws": 0, "losses": 1, "turf": 3, "pts": 12},
                {"id": "st-2", "name": "Iron Spiders Prime (Van Saar)", "wins": 3, "draws": 1, "losses": 1, "turf": 2, "pts": 10},
                {"id": "st-3", "name": "Crimson Harvest Lodge (Corpse Grinders)", "wins": 2, "draws": 0, "losses": 3, "turf": 1, "pts": 6},
            ],
        },
    )
    _ensure_journal_entry(
        camp_necro,
        admin_user,
        entry_type="gm_chronicle",
        chapter_number=1,
        title="Die Lichter in Kuppel 7 erlöschen",
        body="Als die alten Plasmageneratoren der Gilde ausfielen, strömten drei Gangs gleichzeitig in die verlassenen Docks. Wer die Promethium-Leitungen kontrolliert, regiert den Sumpf.",
        image_url=_svg_banner("KAPITEL I • ARBITRATOR-CHRONIK", "Kuppel 7 im Dunkeln", "Hive Primus — Sump Dock 7", "#3b0764", "#09090b", "#f472b6"),
    )
    _ensure_journal_entry(
        camp_necro,
        users["CommanderVex"],
        entry_type="mission_log",
        chapter_number=2,
        title="Einsatzbericht: Hinterhalt am Säurekran",
        body="Prime Viktor Rho meldet: Die Escher-Königin nutzte den giftigen Nebel für einen Flankenangriff. Wir mussten das Tech-Relikt räumen, konnten aber zwei Chymisten ausschalten.",
    )
    _ensure_journal_entry(
        camp_necro,
        admin_user,
        entry_type="gm_chronicle",
        chapter_number=3,
        title="Halbzeit-Dekret des Arbitrators: Kopfgeld auf Malakor",
        body="Die Leichenmühlen-Gilde setzt 150 Credits Kopfgeld auf den Schlächterfürsten Malakor aus. In Zyklus 3 erhält jede Gang einen freien Söldner-Slot.",
        image_url=_svg_banner("KAPITEL III • KOPFGELD-EDIKT", "Jagd im Unterhive", "150 Credits Kopfgeld der Gilde", "#7f1d1d", "#09090b", "#fb923c"),
    )

    # --- ARCHETYPE A2: BLOOD BOWL SEASONAL LEAGUE ---
    camp_bb = _ensure_campaign_with_sessions(
        club=rhinefall,
        creator=admin_user,
        dm=admin_user,
        name="Rheinland Superbowl XXIV — Blood Bowl Liga",
        system="Blood Bowl",
        category="wargaming",
        campaign_type="Seasonal League",
        setting="Altdorf & Rheinland Cabalvision Circuit",
        description="Offizielle Vereins-Liga mit Starspielerpunkten (SPP), D16-Verletzungstabelle, Stadion-Einnahmen und Playoff-KO-Runde.",
        current_chapter=2,
        total_chapters=5,
        cadence="Alle 2 Wochen",
        status="In Progress",
        now=now,
        sessions=[
            (1, "Spieltag 1: Kickoff im Altdorf-Oval", "Eröffnungsspieltag vor 24.000 tobenden Fans.", -10, "Completed"),
            (2, "Spieltag 2: Matsch & Knochenbruch", "Schlechtwetter-Runde mit doppeltem Publikums-Ruhm.", 4, "Scheduled"),
        ],
    )
    _ensure_campaign_participant(camp_bb, admin_user, role="League Commissioner", faction_or_character="Altdorf Royal Griffons", army_list=bb_admin_force)
    _ensure_campaign_participant(camp_bb, users["WaaaghKalle"], role="Player", faction_or_character="Gorgoth Black Gougers", army_list=bb_rival_force)
    _upsert_archetype_board(
        camp_bb,
        CampaignArchetype.SKIRMISH_LEAGUE,
        {
            "phase_name": "Reguläre Saison — Spieltag 2",
            "standings": [
                {"id": "bb-s1", "name": "Altdorf Royal Griffons", "wins": 2, "draws": 0, "losses": 0, "turf": 5, "pts": 6},
                {"id": "bb-s2", "name": "Gorgoth Black Gougers", "wins": 1, "draws": 0, "losses": 1, "turf": 2, "pts": 3},
            ],
        },
    )
    _ensure_journal_entry(
        camp_bb,
        admin_user,
        entry_type="gm_chronicle",
        chapter_number=1,
        title="Cabalvision Highlights: Der 60-Yard-Pass von Gräfin Helena",
        body="In der 8. Runde der zweiten Halbzeit warf Gräfin Helena #4 den Ball über zwei Schwarzorks hinweg direkt in die Hände von Baron Heinrich zum 2:1-Siegtouchdown!",
        image_url=_svg_banner("CABALVISION SPORTS • SPIELTAG 1", "Touchdown in letzter Sekunde!", "Altdorf Royal Griffons 2 : 1 Gorgoth Gougers", "#1e3a8a", "#0f172a", "#facc15"),
    )

    # --- ARCHETYPE B: WARHAMMER 40K CRUSADE & AOS PATH TO GLORY ---
    pariah_camp = Campaign.query.filter_by(name="Pariah Nexus Crusade — Sektor München").first()
    if pariah_camp:
        pariah_camp.dm_id = admin_user.id
        _ensure_campaign_participant(
            pariah_camp,
            admin_user,
            role="Campaign Master",
            faction_or_character="Taskforce Omnissiah (Iron Hands)",
            army_list=crusade_40k_admin,
        )
        _upsert_archetype_board(
            pariah_camp,
            CampaignArchetype.ARMY_NARRATIVE,
            {
                "phase_name": "Phase 2 — Eskalation (1500 Pkt)",
                "supply_cap": 1500,
                "territories": [
                    {"id": "pn-1", "name": "Noctilith-Pylon Alpha", "controller": "Imperium Allianz", "boon": "+1 RP pro Schlacht", "contested": False},
                    {"id": "pn-2", "name": "Manufactorum Ferrum IX", "controller": "Taskforce Omnissiah", "boon": "Freie Fahrzeug-Reparatur", "contested": False},
                    {"id": "pn-3", "name": "Gruftkomplex Sautekh", "controller": "Necron Dynastie", "boon": "Reanimations-Relais", "contested": True},
                    {"id": "pn-4", "name": "Asche-Autobahn Süd", "controller": "Chaos & Speedwaaagh", "boon": "Flankenangriff-Bonus", "contested": True},
                ],
            },
        )
        _ensure_journal_entry(
            pariah_camp,
            admin_user,
            entry_type="gm_chronicle",
            chapter_number=1,
            title="Sektor-Befehl 01: Das Erwachen der Schwarzen Pylone",
            body="Ein unnatürliches Nullfeld breitet sich über Sektor München-Ost aus. Das Versorgungslimit steigt ab sofort auf 1.500 Punkte; umkämpfte Noctilith-Knoten gewähren +1 Anforderungspunkt.",
            image_url=_svg_banner("KREUZZUGS-CHRONIK • SEKTOR MÜNCHEN", "Pariah Nexus Eskalation", "Versorgungslimit erhöht auf 1.500 Pkt", "#0f172a", "#022c22", "#2dd4bf"),
        )
        _ensure_journal_entry(
            pariah_camp,
            users["CommanderVex"],
            entry_type="mission_log",
            chapter_number=1,
            title="Gefechtsprotokoll: Verteidigung von Manufactorum IX",
            body="Unser Redemptor-Dreadnought hielt die Nordbrücke vier Runden lang gegen den Ansturm der Schwarzen Legion. Kampfehre 'Ehrwürdiges Chassis' verliehen.",
        )

    aqshy_camp = Campaign.query.filter_by(name="Pfad des Ruhms: Asche von Aqshy").first()
    if aqshy_camp:
        _ensure_campaign_participant(
            aqshy_camp,
            admin_user,
            role="Player",
            faction_or_character="Anvils of Aqshy",
            army_list=aos_ptg_admin,
        )
        _upsert_archetype_board(
            aqshy_camp,
            CampaignArchetype.ARMY_NARRATIVE,
            {
                "phase_name": "Kapitel 1 — Vorposten in den Flammen",
                "supply_cap": 1250,
                "territories": [
                    {"id": "aq-1", "name": "Glutstein-Pass", "controller": "Ordnung", "boon": "+2 Ruhmespunkte", "contested": False},
                    {"id": "aq-2", "name": "Ruinen von Vostarg", "controller": "Umkämpft", "boon": "Artefakt-Schmiede", "contested": True},
                ],
            },
        )

    # --- ARCHETYPE C: STAR WARS: LEGION BRANCHING MISSION TREE ---
    camp_swl = _ensure_campaign_with_sessions(
        club=citadel_berlin,
        creator=admin_user,
        dm=admin_user,
        name="Befreiung von Ryloth — Outer Rim Operation",
        system="Star Wars: Legion",
        category="wargaming",
        campaign_type="Special Operations Tree",
        setting="Ryloth — Lessu & Nabat Korridor",
        description="Verzweigte Missionsbaum-Kampagne: Jeder Sieg oder Rückzug entscheidet über das nächste Szenario und die Nachschubkarten im Finale.",
        current_chapter=2,
        total_chapters=4,
        cadence="Alle 2 Wochen",
        status="In Progress",
        now=now,
        sessions=[
            (1, "Mission M1: Landezone Nabat", "Durchbruch durch das orbitale Sperrfeuer.", -9, "Completed"),
            (2, "Mission M2A: Konvoi durch die Jixuan-Wüste", "Eskorte der Schildgeneratoren Richtung Hauptstadt.", 3, "Scheduled"),
        ],
    )
    _ensure_campaign_participant(camp_swl, admin_user, role="Campaign Commander", faction_or_character="501st Ryloth Taskforce", army_list=swl_admin_force)
    _ensure_campaign_participant(camp_swl, users["ValkyrieSora"], role="Player", faction_or_character="Separatist Droid Garrison", army_list=None)
    _upsert_archetype_board(
        camp_swl,
        CampaignArchetype.MISSION_TREE,
        {
            "active_node_id": "m2a",
            "nodes": [
                {"id": "m1", "code": "M1", "title": "Landezone Nabat (Abgeschlossen: Sieg Republik)", "winNext": "Sieg → M2A", "bonus": "+1 Nachschub-Token für M2A"},
                {"id": "m2a", "code": "M2A", "title": "Konvoi durch die Jixuan-Wüste (Aktiv)", "winNext": "Sieg → M3A (Brückensturm)", "bonus": "Schildgenerator online"},
                {"id": "m2b", "code": "M2B", "title": "Partisanen-Hinterhalt in den Höhlen (Übersprungen)", "winNext": "Sieg → M3B", "bonus": "Tarn-Aufstellung"},
                {"id": "m3a", "code": "M3A", "title": "Finale: Sturm auf die Plasmabrücke von Lessu", "winNext": "Sektor befreit", "bonus": "Luftunterstützung"},
            ],
        },
    )
    _ensure_journal_entry(
        camp_swl,
        admin_user,
        entry_type="gm_chronicle",
        chapter_number=1,
        title="Holonetz-Übertragung: Landezone Nabat gesichert",
        body="Die 501. Taskforce durchbrach die Droiden-Blockade bei Nabat! Damit verzweigt der Kampagnenbaum auf Route M2A (Konvoi durch die Jixuan-Wüste) mit +1 Nachschub-Vorteil.",
        image_url=_svg_banner("HOLONET BRIEFING • MISSION M1 → M2A", "Durchbruch bei Nabat", "Republik wählt nördlichen Wüstenkorridor", "#172554", "#09090b", "#38bdf8"),
    )

    # --- ARCHETYPE D: D&D 5E HEROIC LEVEL CAMPAIGN ---
    strahd_camp = Campaign.query.filter_by(name="Fluch des Strahd — Barovia Kampagne").first()
    if strahd_camp:
        _ensure_campaign_participant(
            strahd_camp,
            admin_user,
            role="Player",
            faction_or_character="Ser Vaelen Thorne (Paladin Lv.5)",
            army_list=dnd_paladin,
        )
        _ensure_campaign_participant(
            strahd_camp,
            users["AzoriusClara"],
            role="Player",
            faction_or_character="Lyra Dawnwhisper (Wizard Lv.5)",
            army_list=clara_wiz,
        )
        _upsert_archetype_board(
            strahd_camp,
            CampaignArchetype.RPG_HEROIC_LEVEL,
            {
                "party_level": 5,
                "party_gold": 840,
                "bastion_or_camp": "Gasthaus 'Blaues Wasser' (Vallaki Stützpunkt)",
                "quests": [
                    {"id": "q-1", "title": "Die Gebeine des Heiligen Andral bergen", "reward": "Geweihte Zuflucht in Vallaki", "done": True},
                    {"id": "q-2", "title": "Das Sonnenschwert im Bernstein-Tempel erwecken", "reward": "Meilenstein Level 6", "done": False},
                    {"id": "q-3", "title": "Weingut 'Zauberer der Weine' von Druiden befreien", "reward": "Freundschaft der Wer-Raben", "done": False},
                ],
            },
        )
        _ensure_journal_entry(
            strahd_camp,
            users["LoreMasterTarik"],
            entry_type="gm_chronicle",
            chapter_number=2,
            title="Die Prophezeiung der Madam Eva am Tser-Pool",
            body="Im flackernden Kerzenschein legte Madam Eva fünf Tarokka-Karten auf das Samttuch: Die Klinge des Sonnenlichts ruht hoch im eisigen Pass, bewacht von uralten Geheimnissen.",
            image_url=_svg_banner("RAVENLOFT CHRONIK • KAPITEL II", "Die fünf Tarokka-Karten", "Tser-Pool Lager — Barovia", "#450a0a", "#09090b", "#f87171"),
        )
        _ensure_journal_entry(
            strahd_camp,
            admin_user,
            entry_type="mission_log",
            chapter_number=2,
            title="Tagebuch des Ser Vaelen: Der Schwur von Vallaki",
            body="Wir erreichten Vallaki kurz vor Einbruch der Dunkelheit. Meine Rüstung trägt noch die Krallenspuren der Schattenwölfe, doch das Licht des Morgenfürsten brennt ungebrochen.",
        )

    # --- ARCHETYPE E: SHADOWRUN & CALL OF CTHULHU (GIGS, CLUES & THREAT CLOCK) ---
    camp_sr = _ensure_campaign_with_sessions(
        club=leipzig,
        creator=admin_user,
        dm=admin_user,
        name="Seattle 2080: Projekt Blackwall",
        system="Shadowrun",
        category="rpg",
        campaign_type="Sprawl Heist Campaign",
        setting="Seattle Metroplex — Downtown & Redmond Barrens",
        description="Cyberpunk-Fantasy-Heist-Kampagne: Matrix-Einbrüche, Konzern-Intrigen zwischen Renraku und Saeder-Krupp sowie Karma- & Nuyen-Progression.",
        current_chapter=2,
        total_chapters=6,
        cadence="Wöchentlich (Freitags)",
        status="In Progress",
        now=now,
        sessions=[
            (1, "Run #01: Übergabe im Neon-Regen", "Treffen mit Mr. Takahashi im Soy-Nudelstand von Tacoma.", -8, "Completed"),
            (2, "Run #02: Sub-Level 14 Black-Site", "Infiltration des abgeschirmten Renraku-Forschungslabors.", 4, "Scheduled"),
        ],
    )
    _ensure_campaign_participant(camp_sr, admin_user, role="GM & Runner", faction_or_character="Razorwire (Street Samurai)", army_list=sr_samurai)
    _ensure_campaign_participant(camp_sr, users["NecronMira"], role="Player", faction_or_character="ZeroCool (Matrix Decker)", army_list=mira_decker)
    _upsert_archetype_board(
        camp_sr,
        CampaignArchetype.RPG_SKILL_GIG,
        {
            "threat_clock": 4,
            "threat_clock_max": 6,
            "threat_label": "Renraku Red Samurai Konzern-Alarmstufe",
            "leads_or_gigs": [
                {"id": "sr-l1", "title": "Verschlüsselter Matrix-Paydata-Kern entschlüsselt", "detail": "8.000 ¥ + 6 Karma ausgezahlt", "done": True},
                {"id": "sr-l2", "title": "Run #02: Extraktion von Dr. Sato aus Sub-Level 14", "detail": "25.000 ¥ + 8 Karma • Hohe Sicherheit", "done": False},
                {"id": "sr-l3", "title": "Spur: Maulwurf im Hafen von Tacoma identifizieren", "detail": "Kontakt Mr. Takahashi (C5/L3)", "done": False},
            ],
        },
    )
    _ensure_journal_entry(
        camp_sr,
        admin_user,
        entry_type="gm_chronicle",
        chapter_number=1,
        title="Shadowland BBS // Datei #BLACKWALL-01",
        body=">>> LOGIN AKZEPTIERT. Passt im Raum Tacoma auf eure Rückspiegel auf, Chummer. Nach dem Einbruch ins Lagerhaus hat Renraku zwei Knight-Errant-Drohnengeschwader in Alarmbereitschaft versetzt (Uhr auf 4/6).",
        image_url=_svg_banner("SHADOWLAND BBS • SEATTLE 2080", "Konzern-Alarmstufe 4 / 6", "Renraku Arcology — Projekt Blackwall", "#042f2e", "#09090b", "#2dd4bf"),
    )

    camp_coc = _ensure_campaign_with_sessions(
        club=neckar,
        creator=admin_user,
        dm=admin_user,
        name="Schatten über Innsmouth 1928",
        system="Call of Cthulhu 7e",
        category="rpg",
        campaign_type="Investigative Horror",
        setting="Neuengland — Arkham & Innsmouth (1928)",
        description="Klassische kosmische Horror-Ermittlungskampagne mit Sanity-Erosion, Hinweistafel und Fertigkeits-Entwicklungsphasen.",
        current_chapter=2,
        total_chapters=5,
        cadence="Alle 2 Wochen",
        status="In Progress",
        now=now,
        sessions=[
            (1, "Akte 1: Das verschwundene Golddiadem", "Nachforschungen in der Orne-Bibliothek der Miskatonic University.", -12, "Completed"),
            (2, "Akte 2: Der Abendbus nach Innsmouth", "Quartier im baufälligen Gilman House Hotel.", 5, "Scheduled"),
        ],
    )
    _ensure_campaign_participant(camp_coc, admin_user, role="Keeper & Investigator", faction_or_character="Prof. Arthur Pendelton", army_list=coc_investigator)
    _upsert_archetype_board(
        camp_coc,
        CampaignArchetype.RPG_SKILL_GIG,
        {
            "threat_clock": 3,
            "threat_clock_max": 6,
            "threat_label": "Aufmerksamkeit des Esoterischen Ordens von Dagon",
            "leads_or_gigs": [
                {"id": "coc-1", "title": " Schiffsregister der 'Sumatra Queen' (1846) gefunden", "detail": "Orne-Archiv • +5% Okkultismus-Hinweis", "done": True},
                {"id": "coc-2", "title": "Befragung von Zadok Allen am alten Hafen", "detail": "Benötigt eine Flasche Schmuggel-Whisky", "done": False},
            ],
        },
    )
    _ensure_journal_entry(
        camp_coc,
        admin_user,
        entry_type="gm_chronicle",
        chapter_number=1,
        title="Aus den Akten der Miskatonic University, Oktober 1928",
        body="Das metallische Diadem aus dem Nachlass der Familie Marsh besteht aus keiner uns bekannten irdischen Legierung. Wer es länger betrachtet, hört im Traum das Rauschen der Brandung vor dem Teufelsriff.",
        image_url=_svg_banner("ARKHAM ARCHIV • OKTOBER 1928", "Das Diadem vom Teufelsriff", "Miskatonic University — Orne Library", "#1e1b4b", "#020617", "#818cf8"),
    )

    # =========================================================================
    # 5. SAMPLE TCG DECKS FOR ADMIN SO /account/systems/tcg IS POPULATED TOO
    # =========================================================================
    for tcg_sys, deck_name, fmt in [
        ("Magic: The Gathering", "Izzet Murktide Tempo", "Modern"),
        ("Yu-Gi-Oh!", "Snake-Eye Fire King", "Advanced"),
        ("Pokémon TCG", "Charizard ex / Pidgeot ex", "Standard"),
        ("One Piece Card Game", "Roronoa Zoro Red Rush", "Standard"),
        ("Lorcana", "Ruby / Amethyst Bounce Control", "Core Constructed"),
        ("Flesh and Blood", "Katsu, the Wanderer Ninja", "Classic Constructed"),
        ("Star Wars: Unlimited", "Boba Fett / Tarkintown", "Premier"),
    ]:
        _upsert_special_list(
            admin_user,
            name=deck_name,
            system=tcg_sys,
            faction=fmt,
            points=60,
            roster_data={
                "kind": "tcg_deck",
                "format_id": fmt,
                "cards": [],
            },
        )
