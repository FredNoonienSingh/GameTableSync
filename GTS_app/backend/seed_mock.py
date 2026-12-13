"""
Idempotent mock data seeder for GameTableSync.

Usage:
  flask seed-mock
  # or:
  python seed_mock.py
  # or automatically in dev when SEED_MOCK_DATA=true
"""
import json
import os
from datetime import datetime, timedelta, time as dt_time
from werkzeug.security import generate_password_hash
from sqlalchemy import func

from extensions import db
from seed_data.campaign_archetypes_mock import seed_campaign_archetypes_and_companions
from models import (
    Announcement,
    ArmyList,
    Campaign,
    CampaignParticipant,
    CampaignSession,
    Club,
    ClubEmployee,
    ClubEmployeeShift,
    ClubLicense,
    ClubMember,
    ClubTable,
    ClubTableReservation,
    ClubTableSchedule,
    Event,
    Faction,
    Game,
    GamePlayer,
    GameRestrictionValue,
    GameSystemConfig,
    LicenseStatus,
    LicenseTier,
    LicenseType,
    MembershipStatus,
    ReservationStatus,
    SystemRestrictionDef,
    SystemRestrictionOption,
    Tournament,
    TournamentJudge,
    TournamentMatch,
    TournamentParticipant,
    User,
    UserSystemElo,
)

MOCK_PASSWORD = "MockPass123!"


def _get_or_create_user(
    *,
    display_name: str,
    email: str,
    discord_account: str,
    city: str,
    bio: str,
    is_app_admin: bool = False,
) -> User:
    clean_email = email.strip().lower()
    user = User.query.filter(
        (func.lower(User.email) == clean_email)
        | (func.lower(User.display_name) == display_name.lower())
    ).first()
    if user:
        return user

    user = User(
        display_name=display_name,
        email=clean_email,
        discord_account=discord_account,
        password_hash=generate_password_hash(MOCK_PASSWORD),
        is_app_admin=is_app_admin,
        city_or_zip=city,
        bio=bio,
    )
    db.session.add(user)
    db.session.flush()
    return user


def _ensure_elo(user: User, system: str, elo: int, matches_played: int) -> None:
    entry = UserSystemElo.query.filter_by(user_id=user.id, system=system).first()
    if not entry:
        db.session.add(
            UserSystemElo(
                user_id=user.id,
                system=system,
                elo=elo,
                matches_played=matches_played,
            )
        )


def _get_or_create_license(
    *,
    owner: User,
    sub_id: str,
    tier: str,
    license_type: str,
    included_stores: int,
    price_eur: float,
) -> ClubLicense:
    lic = ClubLicense.query.filter_by(stripe_subscription_id=sub_id).first()
    if lic:
        return lic
    lic = ClubLicense(
        owner_id=owner.id,
        tier=tier,
        status=LicenseStatus.ACTIVE.value,
        license_type=license_type,
        included_stores=included_stores,
        extra_stores=0,
        billing_cycle="yearly",
        discount_percent=15,
        price_eur=price_eur,
        stripe_subscription_id=sub_id,
        is_mock=True,
        valid_until=datetime.utcnow() + timedelta(days=365),
    )
    db.session.add(lic)
    db.session.flush()
    return lic


def _get_or_create_club(
    *,
    slug: str,
    name: str,
    owner: User,
    license_obj: ClubLicense,
    description: str,
    is_private: bool,
    street: str | None = None,
    city: str | None = None,
    postal_code: str | None = None,
    lat: float | None = None,
    lng: float | None = None,
    categories: list[str],
    game_systems: list[str],
    contact_email: str,
    is_virtual: bool = False,
) -> Club:
    club = Club.query.filter_by(slug=slug).first()
    if club:
        return club
    club = Club(
        owner_id=owner.id,
        license_id=license_obj.id,
        name=name,
        slug=slug,
        description=description,
        is_private=is_private,
        is_virtual=is_virtual,
        address_street=None if is_virtual else street,
        address_city=None if is_virtual else city,
        address_postal_code=None if is_virtual else postal_code,
        address_country=None if is_virtual else "DE",
        latitude=None if is_virtual else lat,
        longitude=None if is_virtual else lng,
        geocoded_at=None if is_virtual else datetime.utcnow(),
        categories=categories,
        game_systems=game_systems,
        contact_email=contact_email,
        website_url=f"https://{slug}.gametablesync.com",
    )
    if is_virtual:
        club.opening_hours = None
    db.session.add(club)
    db.session.flush()
    return club


def _ensure_table(
    club: Club,
    name: str,
    *,
    wargaming: bool = False,
    tcg: bool = False,
    rpg: bool = False,
    dimensions: str = "44x60 Zoll",
    max_players: int = 4,
) -> ClubTable:
    table = ClubTable.query.filter_by(club_id=club.id, name=name).first()
    if table:
        return table
    table = ClubTable(
        club_id=club.id,
        name=name,
        supports_wargaming=wargaming,
        supports_tcg=tcg,
        supports_rpg=rpg,
        dimensions=dimensions,
        max_players=max_players,
        is_active=True,
    )
    db.session.add(table)
    db.session.flush()

    for dow in range(6):
        db.session.add(
            ClubTableSchedule(
                table_id=table.id,
                day_of_week=dow,
                open_time=dt_time(14, 0) if dow < 5 else dt_time(10, 0),
                close_time=dt_time(22, 0),
                is_blocked=False,
                note="Regular gaming hours",
            )
        )
    return table


def _ensure_member(club: Club, user: User, status: str = MembershipStatus.APPROVED.value) -> None:
    existing = ClubMember.query.filter_by(club_id=club.id, user_id=user.id).first()
    if not existing:
        db.session.add(ClubMember(club_id=club.id, user_id=user.id, status=status))


def _ensure_employee(
    club: Club,
    user: User,
    *,
    role_title: str,
    is_keymaster: bool = True,
    can_manage_tournaments: bool = True,
    can_manage_events: bool = True,
    now: datetime,
) -> ClubEmployee:
    emp = ClubEmployee.query.filter_by(club_id=club.id, user_id=user.id).first()
    if not emp:
        emp = ClubEmployee(
            club_id=club.id,
            user_id=user.id,
            role_title=role_title,
            weekly_hours=28.0,
            is_keymaster=is_keymaster,
            can_manage_tournaments=can_manage_tournaments,
            can_manage_events=can_manage_events,
        )
        db.session.add(emp)
        db.session.flush()
        db.session.add(
            ClubEmployeeShift(
                club_id=club.id,
                employee_id=emp.id,
                start_time=now + timedelta(days=1, hours=14),
                end_time=now + timedelta(days=1, hours=22),
                note=f"Store-Schicht & Event-Betreuung ({role_title})",
            )
        )
    return emp


def _ensure_game_systems() -> dict[str, GameSystemConfig]:
    systems_spec = [
        {
            "name": "Warhammer 40k",
            "category": "wargaming",
            "uses_points": True,
            "default_points": 2000,
            "uses_army_lists": True,
            "sort_order": 1,
            "restrictions": [
                {
                    "key": "mission_pack",
                    "label_en": "Mission Pack",
                    "label_de": "Missionspaket",
                    "field_type": "select",
                    "default_value": "pariah_nexus",
                    "options": [
                        ("pariah_nexus", "Pariah Nexus", "Pariah Nexus"),
                        ("leviathan", "Leviathan", "Leviathan"),
                        ("crusade", "Crusade Narrative", "Kreuzzug Narrativ"),
                    ],
                },
                {
                    "key": "legends_allowed",
                    "label_en": "Warhammer Legends allowed",
                    "label_de": "Warhammer Legends erlaubt",
                    "field_type": "boolean",
                    "default_value": "false",
                    "options": [],
                },
            ],
        },
        {
            "name": "Age of Sigmar",
            "category": "wargaming",
            "uses_points": True,
            "default_points": 2000,
            "uses_army_lists": True,
            "sort_order": 2,
            "restrictions": [],
        },
        {
            "name": "Kill Team",
            "category": "wargaming",
            "uses_points": False,
            "default_points": None,
            "uses_army_lists": False,
            "sort_order": 3,
            "restrictions": [],
        },
        {
            "name": "Magic: The Gathering",
            "category": "tcg",
            "uses_points": False,
            "default_points": None,
            "uses_army_lists": False,
            "sort_order": 4,
            "restrictions": [
                {
                    "key": "mtg_format",
                    "label_en": "Format",
                    "label_de": "Format",
                    "field_type": "select",
                    "default_value": "commander",
                    "options": [
                        ("commander", "Commander (EDH)", "Commander (EDH)"),
                        ("modern", "Modern", "Modern"),
                        ("standard", "Standard", "Standard"),
                        ("pioneer", "Pioneer", "Pioneer"),
                    ],
                },
            ],
        },
        {
            "name": "Dungeons & Dragons 5e",
            "category": "rpg",
            "uses_points": False,
            "default_points": None,
            "uses_army_lists": False,
            "sort_order": 5,
            "restrictions": [],
        },
    ]

    result: dict[str, GameSystemConfig] = {}
    for spec in systems_spec:
        cfg = GameSystemConfig.query.filter_by(name=spec["name"]).first()
        if not cfg:
            cfg = GameSystemConfig(
                name=spec["name"],
                category=spec["category"],
                uses_points=spec["uses_points"],
                default_points=spec["default_points"],
                uses_army_lists=spec["uses_army_lists"],
                is_active=True,
                sort_order=spec["sort_order"],
            )
            db.session.add(cfg)
            db.session.flush()

        for idx, r_spec in enumerate(spec["restrictions"]):
            r_def = SystemRestrictionDef.query.filter_by(
                system_id=cfg.id, key=r_spec["key"]
            ).first()
            if not r_def:
                r_def = SystemRestrictionDef(
                    system_id=cfg.id,
                    key=r_spec["key"],
                    label_en=r_spec["label_en"],
                    label_de=r_spec["label_de"],
                    field_type=r_spec["field_type"],
                    default_value=r_spec["default_value"],
                    sort_order=idx,
                )
                db.session.add(r_def)
                db.session.flush()

                for o_idx, (val, l_en, l_de) in enumerate(r_spec["options"]):
                    db.session.add(
                        SystemRestrictionOption(
                            restriction_id=r_def.id,
                            value=val,
                            label_en=l_en,
                            label_de=l_de,
                            sort_order=o_idx,
                        )
                    )
        result[cfg.name] = cfg
    return result


def seed_mock_data() -> dict:
    """Populates a vibrant, realistic, idempotent dataset across all GTS tables."""
    now = datetime.utcnow().replace(minute=0, second=0, microsecond=0)

    # =========================================================================
    # 1. DEMO ACCOUNTS (24 USERS ACROSS GERMANY + PER-SYSTEM ELOS)
    # =========================================================================
    user_specs = [
        # Store & Club Owners / Keymasters
        ("IronBastionOwner", "owner@ironbastion.de", "iron_bastion_owner", "München", "Inhaber der Iron Bastion Store-Gruppe (München, Berlin, Köln).", 1580, 1520, 1510),
        ("ElbeManaOwner", "owner@elbemanahub.de", "elbe_mana_owner", "Hamburg", "Gründer der Elbe Mana Lounge — WPN Premium & Wargaming Arena.", 1510, 1710, 1490),
        ("MainhattanOwner", "owner@mainhattandice.de", "mainhattan_owner", "Frankfurt am Main", "Betreiber von Mainhattan Dice & Decks im Herzen Frankfurts.", 1620, 1605, 1540),
        ("NeckarOwner", "owner@neckararena.de", "neckar_owner", "Stuttgart", "Turnier-Veranstalter & Inhaber der Neckar Tabletop Arena.", 1655, 1490, 1590),
        ("LeipzigSpellOwner", "owner@leipzigspellforge.de", "leipzig_spell", "Leipzig", "TCG- & RPG-Store im Leipziger Westen.", 1460, 1690, 1520),
        ("FrankenHubOwner", "owner@frankenhub.de", "franken_hub", "Nürnberg", "Wargaming-Spezialist & Hobby-Treff in Nürnberg.", 1630, 1480, 1610),
        ("BlackForestOwner", "owner@blackforestden.de", "blackforest_den", "Freiburg", "Tabletop, Boardgames & Craft Coffee im Breisgau.", 1545, 1560, 1530),
        ("DiceKnightsChair", "club@diceknights.de", "dice_knights_chair", "Hamburg", "Vereinsvorstand der Dice Knights e.V.", 1590, 1500, 1575),
        ("IsarClubChair", "club@isartabletop.de", "isar_club_chair", "München", "Vorstand des Isar Tabletop Verein e.V.", 1610, 1475, 1560),
        ("SpreeClubChair", "club@spreewuerfel.de", "spree_club_chair", "Berlin", "Organisator bei Spree & Würfel e.V.", 1550, 1535, 1540),
        ("BastionKeymaster", "staff@ironbastion.de", "bastion_keymaster", "München", "Head Judge & Turnier-Orga bei Iron Bastion Tabletop.", 1675, 1560, 1620),
        ("ElbeJudge", "judge@elbemanahub.de", "elbe_judge", "Hamburg", "Level 2 MTG Judge & Commander Event Lead.", 1490, 1745, 1500),
        # Active Players
        ("CommanderVex", "commander@gts.dev", "commander_vex", "München", "Competitive Warhammer 40k & Kill Team Spieler.", 1810, 1530, 1680),
        ("ArchonKael", "archon@gts.dev", "archon_kael", "München", "Drukhari & Chaos Space Marines Veteran.", 1745, 1495, 1625),
        ("ManaWeaver", "planeswalker@gts.dev", "mana_weaver", "Berlin", "Modern, Pioneer & cEDH Grinder.", 1485, 1820, 1500),
        ("LoreMasterTarik", "dungeonmaster@gts.dev", "loremaster_tarik", "Hamburg", "D&D 5e DM & Narrative Wargamer.", 1530, 1555, 1590),
        ("ValkyrieSora", "sora@gts.dev", "valkyrie_sora", "Köln", "Adepta Sororitas & Age of Sigmar Turnierspielerin.", 1785, 1510, 1740),
        ("DreadnoughtMax", "max@gts.dev", "dreadnought_max", "Frankfurt am Main", "Iron Hands & Imperial Knights Enthusiast.", 1690, 1465, 1580),
        ("StormcastLena", "lena@gts.dev", "stormcast_lena", "Stuttgart", "Age of Sigmar & Warhammer Underworlds.", 1565, 1525, 1790),
        ("EldraziNiklas", "niklas@gts.dev", "eldrazi_niklas", "Leipzig", "MTG Modern Tron & Commander Brews.", 1440, 1775, 1480),
        ("WaaaghKalle", "kalle@gts.dev", "waaagh_kalle", "Nürnberg", "Orks Speed Freeks — mehr Dakka auf jedem GT!", 1660, 1490, 1615),
        ("NecronMira", "mira@gts.dev", "necron_mira", "Berlin", "Necrons Hypercrypt & Kill Team Spec Ops.", 1720, 1545, 1600),
        ("TyranidJonas", "jonas@gts.dev", "tyranid_jonas", "Freiburg", "Schwarmflotte Kraken & D&D Kampagnenspieler.", 1635, 1515, 1555),
        ("AzoriusClara", "clara@gts.dev", "azorius_clara", "Köln", "MTG Control Spielerin & Draft-Liebhaberin.", 1455, 1760, 1505),
    ]

    users: dict[str, User] = {}
    for uname, email, disc, city, bio, elo_40k, elo_mtg, elo_aos in user_specs:
        u = _get_or_create_user(
            display_name=uname,
            email=email,
            discord_account=disc,
            city=city,
            bio=bio,
        )
        _ensure_elo(u, "Warhammer 40k", elo_40k, 14)
        _ensure_elo(u, "Magic: The Gathering", elo_mtg, 11)
        _ensure_elo(u, "Age of Sigmar", elo_aos, 9)
        users[uname] = u

    players = [
        users["CommanderVex"],
        users["ArchonKael"],
        users["ManaWeaver"],
        users["LoreMasterTarik"],
        users["ValkyrieSora"],
        users["DreadnoughtMax"],
        users["StormcastLena"],
        users["EldraziNiklas"],
        users["WaaaghKalle"],
        users["NecronMira"],
        users["TyranidJonas"],
        users["AzoriusClara"],
    ]

    # =========================================================================
    # 2. LICENSES & 12 VIBRANT LOCATIONS (9 PUBLIC STORES + 3 PRIVATE CLUBS)
    # =========================================================================
    fortress_lic = _get_or_create_license(
        owner=users["IronBastionOwner"],
        sub_id="sub_mock_fortress_iron_bastion",
        tier=LicenseTier.FORTRESS_OF_TERRA.value,
        license_type=LicenseType.MULTI_STORE_HOST.value,
        included_stores=3,
        price_eur=126.65,
    )
    citadel_elbe = _get_or_create_license(
        owner=users["ElbeManaOwner"],
        sub_id="sub_mock_citadel_elbe",
        tier=LicenseTier.CITADEL.value,
        license_type=LicenseType.SINGLE_COMMERCIAL.value,
        included_stores=1,
        price_eur=67.15,
    )
    citadel_main = _get_or_create_license(
        owner=users["MainhattanOwner"],
        sub_id="sub_mock_citadel_mainhattan",
        tier=LicenseTier.CITADEL.value,
        license_type=LicenseType.SINGLE_COMMERCIAL.value,
        included_stores=1,
        price_eur=67.15,
    )
    citadel_neckar = _get_or_create_license(
        owner=users["NeckarOwner"],
        sub_id="sub_mock_citadel_neckar",
        tier=LicenseTier.CITADEL.value,
        license_type=LicenseType.SINGLE_COMMERCIAL.value,
        included_stores=1,
        price_eur=67.15,
    )
    stronghold_leipzig = _get_or_create_license(
        owner=users["LeipzigSpellOwner"],
        sub_id="sub_mock_stronghold_leipzig",
        tier=LicenseTier.STRONGHOLD.value,
        license_type=LicenseType.SINGLE_COMMERCIAL.value,
        included_stores=1,
        price_eur=41.65,
    )
    stronghold_franken = _get_or_create_license(
        owner=users["FrankenHubOwner"],
        sub_id="sub_mock_stronghold_franken",
        tier=LicenseTier.STRONGHOLD.value,
        license_type=LicenseType.SINGLE_COMMERCIAL.value,
        included_stores=1,
        price_eur=41.65,
    )
    stronghold_freiburg = _get_or_create_license(
        owner=users["BlackForestOwner"],
        sub_id="sub_mock_stronghold_freiburg",
        tier=LicenseTier.STRONGHOLD.value,
        license_type=LicenseType.SINGLE_COMMERCIAL.value,
        included_stores=1,
        price_eur=41.65,
    )
    outpost_dk = _get_or_create_license(
        owner=users["DiceKnightsChair"],
        sub_id="sub_mock_outpost_dice_knights",
        tier=LicenseTier.OUTPOST.value,
        license_type=LicenseType.NON_PROFIT.value,
        included_stores=1,
        price_eur=12.75,
    )
    outpost_isar = _get_or_create_license(
        owner=users["IsarClubChair"],
        sub_id="sub_mock_outpost_isar",
        tier=LicenseTier.OUTPOST.value,
        license_type=LicenseType.NON_PROFIT.value,
        included_stores=1,
        price_eur=12.75,
    )
    outpost_spree = _get_or_create_license(
        owner=users["SpreeClubChair"],
        sub_id="sub_mock_outpost_spree",
        tier=LicenseTier.OUTPOST.value,
        license_type=LicenseType.NON_PROFIT.value,
        included_stores=1,
        price_eur=12.75,
    )

    iron_bastion = _get_or_create_club(
        slug="iron-bastion",
        name="Iron Bastion Tabletop",
        owner=users["IronBastionOwner"],
        license_obj=fortress_lic,
        description="Flaggschiff-Store für Warhammer 40k, Age of Sigmar, MTG & Rollenspiel mitten in München. 12 WTC-Tische & Hobby-Lounge.",
        is_private=False,
        street="Lindwurmstraße 42",
        city="München",
        postal_code="80337",
        lat=48.1351,
        lng=11.5820,
        categories=["wargaming", "tcg", "rpg"],
        game_systems=["Warhammer 40k", "Age of Sigmar", "Kill Team", "Magic: The Gathering", "Dungeons & Dragons 5e"],
        contact_email="kontakt@ironbastion.de",
    )
    citadel_berlin = _get_or_create_club(
        slug="citadel-forge-berlin",
        name="Citadel Forge Berlin",
        owner=users["IronBastionOwner"],
        license_obj=fortress_lic,
        description="Zweiter Standort der Iron Bastion Gruppe in Berlin-Kreuzberg mit Fokus auf Turnierserien und Friday Night Magic.",
        is_private=False,
        street="Oranienstraße 88",
        city="Berlin",
        postal_code="10969",
        lat=52.5200,
        lng=13.4050,
        categories=["wargaming", "tcg"],
        game_systems=["Warhammer 40k", "Kill Team", "Magic: The Gathering"],
        contact_email="berlin@ironbastion.de",
    )
    rhinefall_cologne = _get_or_create_club(
        slug="rhinefall-wargames",
        name="Rhinefall Wargames Köln",
        owner=users["IronBastionOwner"],
        license_obj=fortress_lic,
        description="Rheinlands größte Tabletop-Arena mit 16 Turniertischen, Bemal-Studio und regelmäßigem Commander-Abend.",
        is_private=False,
        street="Aachener Straße 114",
        city="Köln",
        postal_code="50674",
        lat=50.9375,
        lng=6.9603,
        categories=["wargaming", "tcg"],
        game_systems=["Warhammer 40k", "Age of Sigmar", "Magic: The Gathering"],
        contact_email="koeln@ironbastion.de",
    )
    elbe_mana = _get_or_create_club(
        slug="elbe-mana-lounge",
        name="Elbe Mana Lounge",
        owner=users["ElbeManaOwner"],
        license_obj=citadel_elbe,
        description="Hamburgs WPN-Premium-Lounge für Modern, Commander, Drafts sowie Kill Team und Warhammer 40k.",
        is_private=False,
        street="Osterstraße 67",
        city="Hamburg",
        postal_code="20259",
        lat=53.5753,
        lng=9.9520,
        categories=["tcg", "wargaming"],
        game_systems=["Magic: The Gathering", "Warhammer 40k", "Kill Team"],
        contact_email="hello@elbemanahub.de",
    )
    mainhattan_dice = _get_or_create_club(
        slug="mainhattan-dice-decks",
        name="Mainhattan Dice & Decks",
        owner=users["MainhattanOwner"],
        license_obj=citadel_main,
        description="Zentraler Hobby-Treffpunkt am Main für Wargaming-Ligen, MTG Showdowns und wöchentliche Pen-&-Paper-Runden.",
        is_private=False,
        street="Berger Straße 122",
        city="Frankfurt am Main",
        postal_code="60385",
        lat=50.1109,
        lng=8.6821,
        categories=["wargaming", "tcg", "rpg"],
        game_systems=["Warhammer 40k", "Age of Sigmar", "Magic: The Gathering", "Dungeons & Dragons 5e"],
        contact_email="info@mainhattandice.de",
    )
    neckar_arena = _get_or_create_club(
        slug="neckar-tabletop-arena",
        name="Neckar Tabletop Arena",
        owner=users["NeckarOwner"],
        license_obj=citadel_neckar,
        description="Turnier-Hochburg in Stuttgart für Age of Sigmar, Warhammer 40k und atmosphärische D&D-Kampagnenräume.",
        is_private=False,
        street="Tübinger Straße 45",
        city="Stuttgart",
        postal_code="70178",
        lat=48.7758,
        lng=9.1829,
        categories=["wargaming", "rpg"],
        game_systems=["Age of Sigmar", "Warhammer 40k", "Dungeons & Dragons 5e"],
        contact_email="arena@neckararena.de",
    )
    leipzig_spellforge = _get_or_create_club(
        slug="leipzig-spellforge",
        name="Leipzig Spellforge",
        owner=users["LeipzigSpellOwner"],
        license_obj=stronghold_leipzig,
        description="Gemütlicher TCG- & Rollenspiel-Store in Plagwitz mit Draft-Abenden, Commander-Pods und One-Shot-Tischen.",
        is_private=False,
        street="Karl-Heine-Straße 58",
        city="Leipzig",
        postal_code="04229",
        lat=51.3397,
        lng=12.3731,
        categories=["tcg", "rpg"],
        game_systems=["Magic: The Gathering", "Dungeons & Dragons 5e"],
        contact_email="forge@leipzigspellforge.de",
    )
    franken_hub = _get_or_create_club(
        slug="franken-warhammer-hub",
        name="Franken Warhammer Hub",
        owner=users["FrankenHubOwner"],
        license_obj=stronghold_franken,
        description="Kompakte Wargaming-Festung in Nürnberg mit handgebauten WTC- und GW-Geländetischen.",
        is_private=False,
        street="Gostenhofer Hauptstraße 33",
        city="Nürnberg",
        postal_code="90443",
        lat=49.4521,
        lng=11.0767,
        categories=["wargaming"],
        game_systems=["Warhammer 40k", "Age of Sigmar", "Kill Team"],
        contact_email="hub@frankenhub.de",
    )
    black_forest = _get_or_create_club(
        slug="black-forest-gaming-den",
        name="Black Forest Gaming Den",
        owner=users["BlackForestOwner"],
        license_obj=stronghold_freiburg,
        description="Hobbyladen & Community-Lounge im Herzen Freiburgs für 40k, Commander und entspannte RPG-Abende.",
        is_private=False,
        street="Kaiser-Joseph-Straße 210",
        city="Freiburg",
        postal_code="79098",
        lat=47.9990,
        lng=7.8421,
        categories=["wargaming", "tcg", "rpg"],
        game_systems=["Warhammer 40k", "Magic: The Gathering", "Dungeons & Dragons 5e"],
        contact_email="den@blackforestden.de",
    )
    # Private Non-Profit Clubs
    dice_knights = _get_or_create_club(
        slug="dice-knights",
        name="Dice Knights e.V.",
        owner=users["DiceKnightsChair"],
        license_obj=outpost_dk,
        description="Gemeinnütziger Tabletop- und Rollenspiel-Verein in Hamburg. Vereinsabende jeden Donnerstag & Samstag.",
        is_private=True,
        street="Schanzenstraße 15",
        city="Hamburg",
        postal_code="20357",
        lat=53.5511,
        lng=9.9937,
        categories=["wargaming", "rpg"],
        game_systems=["Warhammer 40k", "Dungeons & Dragons 5e"],
        contact_email="vorstand@diceknights.de",
    )
    isar_club = _get_or_create_club(
        slug="isar-tabletop-ev",
        name="Isar Tabletop Verein e.V.",
        owner=users["IsarClubChair"],
        license_obj=outpost_isar,
        description="Eingetragener Münchner Tabletop-Verein mit eigenem Vereinsheim, Kampagnen-Ligen und Bemal-Workshops.",
        is_private=True,
        street="Tegernseer Landstraße 94",
        city="München",
        postal_code="81539",
        lat=48.1130,
        lng=11.5800,
        categories=["wargaming"],
        game_systems=["Warhammer 40k", "Age of Sigmar", "Kill Team"],
        contact_email="info@isartabletop.de",
    )
    spree_club = _get_or_create_club(
        slug="spree-und-wuerfel",
        name="Spree & Würfel e.V.",
        owner=users["SpreeClubChair"],
        license_obj=outpost_spree,
        description="Berliner Spieltreff für Pen & Paper, Brettspiele und narrative Tabletop-Kreuzzüge.",
        is_private=True,
        street="Danziger Straße 71",
        city="Berlin",
        postal_code="10435",
        lat=52.5400,
        lng=13.4210,
        categories=["wargaming", "rpg"],
        game_systems=["Warhammer 40k", "Dungeons & Dragons 5e"],
        contact_email="kontakt@spreewuerfel.de",
    )

    # Virtual / Online-Only Clubs (TTS, Foundry VTT, SpellTable, Discord)
    virtual_lic_warp = _get_or_create_license(
        owner=users["CommanderVex"],
        sub_id="sub_mock_virtual_warprift",
        tier=LicenseTier.STRONGHOLD.value,
        license_type=LicenseType.SINGLE_COMMERCIAL.value,
        included_stores=1,
        price_eur=41.65,
    )
    virtual_lic_spell = _get_or_create_license(
        owner=users["ManaWeaver"],
        sub_id="sub_mock_virtual_spelltable",
        tier=LicenseTier.OUTPOST.value,
        license_type=LicenseType.NON_PROFIT.value,
        included_stores=1,
        price_eur=12.75,
    )
    warp_rift_online = _get_or_create_club(
        slug="warp-rift-online",
        name="Warp-Rift Online Tabletop",
        owner=users["CommanderVex"],
        license_obj=virtual_lic_warp,
        description="Internationale Online-Community für Tabletop Simulator (40k, AoS, Kill Team) & Foundry VTT Rollenspiel-Kampagnen über Discord.",
        is_private=False,
        is_virtual=True,
        categories=["wargaming", "rpg"],
        game_systems=["Warhammer 40k", "Age of Sigmar", "Kill Team", "Dungeons & Dragons 5e"],
        contact_email="dispatch@warprift-online.de",
    )
    spelltable_guild = _get_or_create_club(
        slug="spelltable-commander-guild",
        name="SpellTable Commander Guild",
        owner=users["ManaWeaver"],
        license_obj=virtual_lic_spell,
        description="Virtueller Commander- & MTG-Arena-Club für abendliche Webcam-Pods, Online-Ligen und Deck-Tech-Sessions.",
        is_private=False,
        is_virtual=True,
        categories=["tcg"],
        game_systems=["Magic: The Gathering", "Yu-Gi-Oh!"],
        contact_email="pods@spelltable-guild.de",
    )

    all_public_stores = [
        iron_bastion,
        citadel_berlin,
        rhinefall_cologne,
        elbe_mana,
        mainhattan_dice,
        neckar_arena,
        leipzig_spellforge,
        franken_hub,
        black_forest,
        warp_rift_online,
        spelltable_guild,
    ]

    # =========================================================================
    # 3. TABLES, SCHEDULES, STAFF & MEMBERSHIPS
    # =========================================================================
    tables: dict[str, ClubTable] = {}
    tables["ib_wg1"] = _ensure_table(iron_bastion, "WTC Tisch #1 (Ruinen)", wargaming=True, dimensions="44x60 Zoll", max_players=4)
    tables["ib_wg2"] = _ensure_table(iron_bastion, "WTC Tisch #2 (Industrie)", wargaming=True, dimensions="44x60 Zoll", max_players=4)
    tables["ib_tcg1"] = _ensure_table(iron_bastion, "Commander Pod Alpha", tcg=True, dimensions="120x120 cm", max_players=4)
    tables["ib_rpg1"] = _ensure_table(iron_bastion, "Bastion RPG Raum", rpg=True, dimensions="200x100 cm", max_players=6)

    tables["cb_wg1"] = _ensure_table(citadel_berlin, "Berlin Arena #1", wargaming=True, dimensions="44x60 Zoll", max_players=4)
    tables["cb_tcg1"] = _ensure_table(citadel_berlin, "FNM Pod #1", tcg=True, dimensions="120x120 cm", max_players=4)

    tables["rf_wg1"] = _ensure_table(rhinefall_cologne, "Rhein Arena #1", wargaming=True, dimensions="44x60 Zoll", max_players=4)
    tables["rf_tcg1"] = _ensure_table(rhinefall_cologne, "Köln Draft Pod #1", tcg=True, dimensions="120x120 cm", max_players=4)

    tables["em_tcg1"] = _ensure_table(elbe_mana, "Elbe Mana Pod #1", tcg=True, dimensions="120x120 cm", max_players=4)
    tables["em_wg1"] = _ensure_table(elbe_mana, "Elbe Killzone #1", wargaming=True, dimensions="44x60 Zoll", max_players=4)

    tables["mh_wg1"] = _ensure_table(mainhattan_dice, "Skyline Tisch #1", wargaming=True, dimensions="44x60 Zoll", max_players=4)
    tables["mh_tcg1"] = _ensure_table(mainhattan_dice, "Mainhattan Pod #1", tcg=True, dimensions="120x120 cm", max_players=4)
    tables["mh_rpg1"] = _ensure_table(mainhattan_dice, "Taverne RPG Tisch", rpg=True, dimensions="180x100 cm", max_players=6)

    tables["nk_wg1"] = _ensure_table(neckar_arena, "Neckar AoS Tisch #1", wargaming=True, dimensions="44x60 Zoll", max_players=4)
    tables["nk_rpg1"] = _ensure_table(neckar_arena, "Stuttgart Dungeon Raum", rpg=True, dimensions="200x100 cm", max_players=6)

    tables["lz_tcg1"] = _ensure_table(leipzig_spellforge, "Spellforge Pod #1", tcg=True, dimensions="120x120 cm", max_players=4)
    tables["lz_rpg1"] = _ensure_table(leipzig_spellforge, "Plagwitz RPG Tisch", rpg=True, dimensions="180x100 cm", max_players=6)

    tables["fk_wg1"] = _ensure_table(franken_hub, "Franken WTC #1", wargaming=True, dimensions="44x60 Zoll", max_players=4)
    tables["bf_wg1"] = _ensure_table(black_forest, "Schwarzwald Tisch #1", wargaming=True, tcg=True, rpg=True, dimensions="44x60 Zoll", max_players=6)

    tables["dk_1"] = _ensure_table(dice_knights, "Vereinstisch Nord", wargaming=True, rpg=True, dimensions="44x60 Zoll", max_players=6)
    tables["is_1"] = _ensure_table(isar_club, "Isar Vereinsplatte #1", wargaming=True, dimensions="44x60 Zoll", max_players=4)
    tables["sp_1"] = _ensure_table(spree_club, "Spree Kampagnentisch", wargaming=True, rpg=True, dimensions="180x100 cm", max_players=6)

    _ensure_employee(iron_bastion, users["BastionKeymaster"], role_title="Head Keymaster & TO", now=now)
    _ensure_employee(elbe_mana, users["ElbeJudge"], role_title="Head Judge & Event Lead", now=now)

    # Memberships across stores/clubs
    for u in players[:8]:
        _ensure_member(iron_bastion, u, MembershipStatus.APPROVED.value)
    for u in players[2:7]:
        _ensure_member(citadel_berlin, u, MembershipStatus.APPROVED.value)
    for u in players[4:10]:
        _ensure_member(rhinefall_cologne, u, MembershipStatus.APPROVED.value)
    for u in players[1:6]:
        _ensure_member(elbe_mana, u, MembershipStatus.APPROVED.value)
    for u in players[5:11]:
        _ensure_member(mainhattan_dice, u, MembershipStatus.APPROVED.value)
    for u in players[6:12]:
        _ensure_member(neckar_arena, u, MembershipStatus.APPROVED.value)
    _ensure_member(dice_knights, users["LoreMasterTarik"], MembershipStatus.APPROVED.value)
    _ensure_member(dice_knights, users["CommanderVex"], MembershipStatus.PENDING.value)
    _ensure_member(isar_club, users["CommanderVex"], MembershipStatus.APPROVED.value)
    _ensure_member(isar_club, users["ArchonKael"], MembershipStatus.APPROVED.value)
    _ensure_member(spree_club, users["ManaWeaver"], MembershipStatus.APPROVED.value)
    _ensure_member(spree_club, users["NecronMira"], MembershipStatus.APPROVED.value)

    # Connect all AppAdmin users to several flagship stores so their Dashboard Feed is immediately rich
    for admin_u in User.query.filter_by(is_app_admin=True).all():
        for featured_store in [iron_bastion, citadel_berlin, rhinefall_cologne, elbe_mana, mainhattan_dice]:
            _ensure_member(featured_store, admin_u, MembershipStatus.APPROVED.value)

    # Table Reservations
    if not ClubTableReservation.query.filter_by(club_id=iron_bastion.id, user_id=users["CommanderVex"].id).first():
        db.session.add(
            ClubTableReservation(
                club_id=iron_bastion.id,
                table_id=tables["ib_wg2"].id,
                user_id=users["CommanderVex"].id,
                system="Warhammer 40k",
                start_time=now + timedelta(days=2, hours=16),
                end_time=now + timedelta(days=2, hours=19),
                status=ReservationStatus.APPROVED.value,
                note="Testspiel für das Herbst-GT",
            )
        )
    if not ClubTableReservation.query.filter_by(club_id=rhinefall_cologne.id, user_id=users["ValkyrieSora"].id).first():
        db.session.add(
            ClubTableReservation(
                club_id=rhinefall_cologne.id,
                table_id=tables["rf_wg1"].id,
                user_id=users["ValkyrieSora"].id,
                system="Age of Sigmar",
                start_time=now + timedelta(days=3, hours=17),
                end_time=now + timedelta(days=3, hours=20),
                status=ReservationStatus.PENDING.value,
                note="Spearhead + 2000 Pkt Testmatch",
            )
        )

    # =========================================================================
    # 4. GAME SYSTEM CONFIGS & ARMY LISTS
    # =========================================================================
    systems = _ensure_game_systems()

    def _ensure_army(user: User, name: str, system: str, faction: str, pts: int, detachment: str, units: list[dict]) -> ArmyList:
        al = ArmyList.query.filter_by(user_id=user.id, name=name).first()
        if al:
            return al
        al = ArmyList(
            user_id=user.id,
            name=name,
            system=system,
            faction=faction,
            points=pts,
            points_limit=2000,
            roster_data={"detachment": detachment, "units": units},
        )
        db.session.add(al)
        db.session.flush()
        return al

    list_vex = _ensure_army(
        users["CommanderVex"], "Iron Hands Gladius Spearhead", "Warhammer 40k", "Space Marines", 1995, "Gladius Task Force",
        [{"name": "Iron Father Feirros", "points": 95, "role": "Character"}, {"name": "Redemptor Dreadnought", "points": 210, "role": "Vehicle"}, {"name": "Gladiator Lancer", "points": 160, "role": "Vehicle"}],
    )
    list_kael = _ensure_army(
        users["ArchonKael"], "Black Legion Renegades", "Warhammer 40k", "Chaos Space Marines", 2000, "Renegade Raiders",
        [{"name": "Abaddon the Despoiler", "points": 280, "role": "Character"}, {"name": "Chosen (10)", "points": 250, "role": "Infantry"}, {"name": "Forgefiend", "points": 190, "role": "Vehicle"}],
    )
    list_sora = _ensure_army(
        users["ValkyrieSora"], "Order of the Bloody Rose", "Warhammer 40k", "Adepta Sororitas", 1990, "Bringers of Flame",
        [{"name": "Morvenn Vahl", "points": 170, "role": "Character"}, {"name": "Paragon Warsuits", "points": 220, "role": "Vehicle"}, {"name": "Castigator", "points": 160, "role": "Vehicle"}],
    )
    list_mira = _ensure_army(
        users["NecronMira"], "Hypercrypt Monolith Legion", "Warhammer 40k", "Necrons", 2000, "Hypercrypt Legion",
        [{"name": "C'tan Shard of the Nightbringer", "points": 295, "role": "Monster"}, {"name": "Monolith", "points": 400, "role": "Titanic"}],
    )
    list_kalle = _ensure_army(
        users["WaaaghKalle"], "Kult of Speed Dakka", "Warhammer 40k", "Orks", 1985, "War Horde",
        [{"name": "Ghazghkull Thraka", "points": 235, "role": "Character"}, {"name": "Battlewagon", "points": 160, "role": "Vehicle"}],
    )
    list_lena = _ensure_army(
        users["StormcastLena"], "Stormkeep Ruination Host", "Age of Sigmar", "Stormcast Eternals", 1990, "Sentinels of the Bleak Citadels",
        [{"name": "Ionus Cryptborn", "points": 400, "role": "Hero"}, {"name": "Reclusians (6)", "points": 280, "role": "Infantry"}],
    )

    # =========================================================================
    # 5. GAMEFINDER CHALLENGES (12 DIVERSE OPEN, MATCHED, VIRTUAL & CLUB GAMES)
    # =========================================================================
    first_faction = Faction.query.first()
    game_specs = [
        # Open public store challenges
        ("Warhammer 40k", "1v1", 2000, "[MOCK] 2000 Pkt Pariah Nexus Training — WTC Gelände", 1, 17, "Open", iron_bastion, tables["ib_wg1"], "wargaming", False, True, users["CommanderVex"], "Space Marines (Iron Hands)", list_vex, None, None, None),
        ("Warhammer 40k", "1v1", 2000, "[MOCK] GT Warmup — Suche Sparringspartner in Köln", 2, 18, "Open", rhinefall_cologne, tables["rf_wg1"], "wargaming", False, True, users["ValkyrieSora"], "Adepta Sororitas", list_sora, None, None, None),
        ("Age of Sigmar", "1v1", 2000, "[MOCK] AoS 4th Edition Matched Play — Neckar Arena", 2, 16, "Open", neckar_arena, tables["nk_wg1"], "wargaming", False, True, users["StormcastLena"], "Stormcast Eternals", list_lena, None, None, None),
        ("Magic: The Gathering", "2v2", None, "[MOCK] Commander Two-Headed Giant Pod — Elbe Mana Lounge", 3, 19, "Open", elbe_mana, tables["em_tcg1"], "tcg", False, False, users["ElbeJudge"], "Atraxa & Ur-Dragon", None, None, None, None),
        ("Warhammer 40k", "1v1", 1000, "[MOCK] 1000 Pkt Feierabend-Match in Frankfurt", 3, 17, "Open", mainhattan_dice, tables["mh_wg1"], "wargaming", False, False, users["DreadnoughtMax"], "Imperial Knights", None, None, None, None),
        ("Magic: The Gathering", "1v1", None, "[MOCK] Modern RCQ Playtesting — Leipzig Spellforge", 4, 18, "Open", leipzig_spellforge, tables["lz_tcg1"], "tcg", False, False, users["EldraziNiklas"], "Eldrazi Tron", None, None, None, None),
        ("Warhammer 40k", "1v1", 2000, "[MOCK] Orks vs Alle — WTC Training in Nürnberg", 4, 16, "Open", franken_hub, tables["fk_wg1"], "wargaming", False, True, users["WaaaghKalle"], "Orks War Horde", list_kalle, None, None, None),
        ("Dungeons & Dragons 5e", "2v2", None, "[MOCK] Einsteiger-One-Shot: Schatten über dem Schwarzwald", 5, 18, "Open", black_forest, tables["bf_wg1"], "rpg", False, False, users["TyranidJonas"], "Dungeon Master (Lvl 3)", None, None, None, None),
        # Matched game
        ("Warhammer 40k", "1v1", 2000, "[MOCK] Matched Grudge Match — Iron Hands vs Black Legion", 3, 15, "Matched", iron_bastion, tables["ib_wg2"], "wargaming", False, True, users["CommanderVex"], "Space Marines", list_vex, users["ArchonKael"], "Chaos Space Marines", list_kael),
        # Virtual remote challenges
        ("Magic: The Gathering", "2v2", None, "[MOCK] SpellTable Commander Pod — Power Level 7-8", 2, 19, "Open", None, None, "tcg", True, False, users["ManaWeaver"], "Niv-Mizzet Parun", None, None, None, None),
        ("Warhammer 40k", "1v1", 2000, "[MOCK] Tabletop Simulator 40k League Practice (Discord Voice)", 1, 20, "Open", None, None, "wargaming", True, True, users["NecronMira"], "Necrons Hypercrypt", list_mira, None, None, None),
        # Private club-only challenge
        ("Dungeons & Dragons 5e", "1v1", None, "[MOCK] Vereins-One-Shot: Die Krypta von Eiswind", 4, 18, "Open", dice_knights, tables["dk_1"], "rpg", False, False, users["LoreMasterTarik"], "Dungeon Master", None, None, None, None),
    ]

    wh_cfg = systems.get("Warhammer 40k")
    for (
        sys_name, fmt, pts, desc, day_off, hour, status, club_obj, table_obj,
        req_type, is_virt, is_open_list, p1, army1, al1, p2, army2, al2
    ) in game_specs:
        if Game.query.filter_by(description=desc).first():
            continue
        gm = Game(
            system=sys_name,
            is_structured=True,
            format_type=fmt,
            points=pts,
            description=desc,
            start_time=now + timedelta(days=day_off, hours=hour),
            end_time=now + timedelta(days=day_off, hours=hour + 3),
            status=status,
            club_id=club_obj.id if club_obj else None,
            table_id=table_obj.id if table_obj else None,
            required_table_type=req_type,
            is_virtual=is_virt,
            is_approved=True,
            is_open_list=is_open_list,
            created_by_id=p1.id,
        )
        db.session.add(gm)
        db.session.flush()
        db.session.add(
            GamePlayer(
                user_id=p1.id,
                game_id=gm.id,
                faction_id=first_faction.id if first_faction and req_type == "wargaming" else None,
                custom_army=army1,
                team="Team 1",
                army_list_id=al1.id if al1 else None,
            )
        )
        if p2:
            db.session.add(
                GamePlayer(
                    user_id=p2.id,
                    game_id=gm.id,
                    custom_army=army2,
                    team="Team 2",
                    army_list_id=al2.id if al2 else None,
                )
            )
        if sys_name == "Warhammer 40k" and wh_cfg and wh_cfg.restrictions:
            for r_def in wh_cfg.restrictions:
                if r_def.default_value is not None:
                    db.session.add(
                        GameRestrictionValue(
                            game_id=gm.id,
                            restriction_id=r_def.id,
                            value=r_def.default_value,
                        )
                    )

    # =========================================================================
    # 6. TOURNAMENTS (8 TOURNAMENTS: UPCOMING, IN PROGRESS, COMPLETED)
    # =========================================================================
    def _ensure_tournament(
        *,
        club: Club,
        name: str,
        system: str,
        category: str,
        format_type: str,
        pairing_system: str,
        schedule_mode: str,
        max_players: int,
        status: str,
        day_offset: int,
        part_list: list[tuple[User, ArmyList | None]],
        judge: User | None = None,
    ) -> Tournament:
        trn = Tournament.query.filter_by(name=name).first()
        if trn:
            return trn
        trn = Tournament(
            club_id=club.id,
            name=name,
            system=system,
            category=category,
            format_type=format_type,
            pairing_system=pairing_system,
            schedule_mode=schedule_mode,
            is_virtual=False,
            max_players=max_players,
            round_duration_days=7 if schedule_mode == "async" else 1,
            round_duration_hours=3.0 if category == "tabletop" else 1.5,
            status=status,
            start_date=now + timedelta(days=day_offset, hours=9),
        )
        db.session.add(trn)
        db.session.flush()
        if judge:
            db.session.add(
                TournamentJudge(
                    tournament_id=trn.id,
                    user_id=judge.id,
                    is_employee=True,
                    role_label="Head Judge",
                )
            )
        for seed_idx, (usr, al) in enumerate(part_list, start=1):
            db.session.add(
                TournamentParticipant(
                    tournament_id=trn.id,
                    user_id=usr.id,
                    army_list_id=al.id if al else None,
                    seed=seed_idx,
                )
            )
        return trn

    # Upcoming (Registration Open)
    _ensure_tournament(
        club=iron_bastion,
        name="Iron Bastion Autumn GT 2000",
        system="Warhammer 40k",
        category="tabletop",
        format_type="2000 Pkt Pariah Nexus",
        pairing_system="swiss",
        schedule_mode="sync",
        max_players=24,
        status="Registration",
        day_offset=10,
        part_list=[
            (users["CommanderVex"], list_vex),
            (users["ArchonKael"], list_kael),
            (users["ValkyrieSora"], list_sora),
            (users["NecronMira"], list_mira),
            (users["WaaaghKalle"], list_kalle),
            (users["DreadnoughtMax"], None),
            (users["TyranidJonas"], None),
            (users["LoreMasterTarik"], None),
        ],
        judge=users["BastionKeymaster"],
    )
    _ensure_tournament(
        club=rhinefall_cologne,
        name="Rhinefall KO Clash — 40k Invitational",
        system="Warhammer 40k",
        category="tabletop",
        format_type="2000 Pkt Single Elimination",
        pairing_system="ko",
        schedule_mode="sync",
        max_players=16,
        status="Registration",
        day_offset=14,
        part_list=[
            (users["ValkyrieSora"], list_sora),
            (users["CommanderVex"], list_vex),
            (users["DreadnoughtMax"], None),
            (users["NecronMira"], list_mira),
            (users["ArchonKael"], list_kael),
            (users["WaaaghKalle"], list_kalle),
        ],
    )
    _ensure_tournament(
        club=neckar_arena,
        name="Stuttgart Realmgate Open (AoS)",
        system="Age of Sigmar",
        category="tabletop",
        format_type="2000 Pkt General's Handbook",
        pairing_system="swiss",
        schedule_mode="sync",
        max_players=16,
        status="Registration",
        day_offset=12,
        part_list=[
            (users["StormcastLena"], list_lena),
            (users["ValkyrieSora"], None),
            (users["WaaaghKalle"], None),
            (users["TyranidJonas"], None),
        ],
    )
    _ensure_tournament(
        club=elbe_mana,
        name="Elbe Modern Regional Championship Qualifier",
        system="Magic: The Gathering",
        category="tcg",
        format_type="Modern Constructed (Swiss + Top 8)",
        pairing_system="swiss",
        schedule_mode="sync",
        max_players=32,
        status="Registration",
        day_offset=8,
        part_list=[
            (users["ManaWeaver"], None),
            (users["EldraziNiklas"], None),
            (users["AzoriusClara"], None),
            (users["ElbeJudge"], None),
            (users["LoreMasterTarik"], None),
            (users["CommanderVex"], None),
        ],
        judge=users["ElbeJudge"],
    )
    _ensure_tournament(
        club=mainhattan_dice,
        name="Mainhattan Commander Cup",
        system="Magic: The Gathering",
        category="tcg",
        format_type="Duel Commander (KO)",
        pairing_system="ko",
        schedule_mode="sync",
        max_players=16,
        status="Registration",
        day_offset=16,
        part_list=[
            (users["ManaWeaver"], None),
            (users["AzoriusClara"], None),
            (users["EldraziNiklas"], None),
            (users["DreadnoughtMax"], None),
        ],
    )

    # Live (In Progress) with Round 1 matches
    trn_live_tcg = _ensure_tournament(
        club=iron_bastion,
        name="Bastion Commander Showdown",
        system="Magic: The Gathering",
        category="tcg",
        format_type="Commander 1v1",
        pairing_system="swiss",
        schedule_mode="async",
        max_players=16,
        status="In Progress",
        day_offset=-1,
        part_list=[
            (users["ManaWeaver"], None),
            (users["AzoriusClara"], None),
            (users["EldraziNiklas"], None),
            (users["CommanderVex"], None),
            (users["ArchonKael"], None),
            (users["LoreMasterTarik"], None),
        ],
    )
    if trn_live_tcg.matches.count() == 0:
        db.session.add_all([
            TournamentMatch(
                tournament_id=trn_live_tcg.id, round_number=1,
                player1_id=users["ManaWeaver"].id, player2_id=users["AzoriusClara"].id,
                score_player1=2, score_player2=1, p1_reported_s1=2, p1_reported_s2=1,
                p2_reported_s1=2, p2_reported_s2=1, p1_submitted=True, p2_submitted=True,
                winner_id=users["ManaWeaver"].id, status="Completed",
                table_id=tables["ib_tcg1"].id, hand_in_by=now + timedelta(days=5),
            ),
            TournamentMatch(
                tournament_id=trn_live_tcg.id, round_number=1,
                player1_id=users["EldraziNiklas"].id, player2_id=users["CommanderVex"].id,
                status="Pending", table_id=tables["ib_tcg1"].id, hand_in_by=now + timedelta(days=5),
            ),
            TournamentMatch(
                tournament_id=trn_live_tcg.id, round_number=1,
                player1_id=users["ArchonKael"].id, player2_id=users["LoreMasterTarik"].id,
                status="Pending", table_id=tables["ib_tcg1"].id, hand_in_by=now + timedelta(days=5),
            ),
        ])

    trn_live_40k = _ensure_tournament(
        club=citadel_berlin,
        name="Berlin Winter Crusade League",
        system="Warhammer 40k",
        category="tabletop",
        format_type="2000 Pkt Async Swiss",
        pairing_system="swiss",
        schedule_mode="async",
        max_players=16,
        status="In Progress",
        day_offset=-3,
        part_list=[
            (users["NecronMira"], list_mira),
            (users["CommanderVex"], list_vex),
            (users["ArchonKael"], list_kael),
            (users["WaaaghKalle"], list_kalle),
        ],
    )
    if trn_live_40k.matches.count() == 0:
        db.session.add_all([
            TournamentMatch(
                tournament_id=trn_live_40k.id, round_number=1,
                player1_id=users["NecronMira"].id, player2_id=users["WaaaghKalle"].id,
                score_player1=86, score_player2=72, p1_reported_s1=86, p1_reported_s2=72,
                p2_reported_s1=86, p2_reported_s2=72, p1_submitted=True, p2_submitted=True,
                winner_id=users["NecronMira"].id, status="Completed",
                table_id=tables["cb_wg1"].id, hand_in_by=now + timedelta(days=4),
            ),
            TournamentMatch(
                tournament_id=trn_live_40k.id, round_number=1,
                player1_id=users["CommanderVex"].id, player2_id=users["ArchonKael"].id,
                status="Pending", table_id=tables["cb_wg1"].id, hand_in_by=now + timedelta(days=4),
            ),
        ])

    # Completed (Archive)
    _ensure_tournament(
        club=franken_hub,
        name="Franken Summer GT 2026 (Archive)",
        system="Warhammer 40k",
        category="tabletop",
        format_type="2000 Pkt Swiss",
        pairing_system="swiss",
        schedule_mode="sync",
        max_players=16,
        status="Completed",
        day_offset=-20,
        part_list=[
            (users["CommanderVex"], list_vex),
            (users["ValkyrieSora"], list_sora),
            (users["WaaaghKalle"], list_kalle),
            (users["DreadnoughtMax"], None),
        ],
    )

    # =========================================================================
    # 7. STORE EVENTS (10 UPCOMING COMMUNITY EVENTS)
    # =========================================================================
    event_specs = [
        (iron_bastion, "Paint & Chill Hobby-Abend", 2, "Bring deine Miniaturen mit! Kostenlose Nutzung unserer Airbrush-Stationen & Farben-Bar.", players[:4]),
        (iron_bastion, "Friday Night Magic: Modern & Draft", 4, "Wöchentlicher FNM Abend mit Promo-Boostern für alle Teilnehmer.", players[2:7]),
        (citadel_berlin, "Kill Team Einsteiger-Tag Berlin", 5, "Demo-Tische, Leih-Teams und Einführung in die neue Edition.", players[1:5]),
        (rhinefall_cologne, "Rheinland Mega-Apokalypse (10.000 Pkt)", 7, "Titanen, Superschwere Panzer und kollektives Würfelrollen über den ganzen Samstag!", players[0:6]),
        (elbe_mana, "Hamburger Commander Open Night", 3, "Casual & High-Power Pods, kostenlose Promos für alle neuen Besucher.", players[2:6]),
        (mainhattan_dice, "D&D 5e Adventurers League Abend", 6, "3 offene Tische für Level 1–5 Abenteurer — vorgefertigte Charaktere vorhanden.", players[3:7]),
        (neckar_arena, "Age of Sigmar Spearhead Blitz-Liga", 5, "Schnelle 60-Minuten-Matches ideal nach Feierabend.", players[5:9]),
        (leipzig_spellforge, "MTG Booster Draft Night", 4, "Aktuelles Set, 3 Runden Swiss, Preisbooster ab 2 Siegen.", players[7:11]),
        (franken_hub, "WTC Gelände-Bau & Bemal-Workshop", 9, "Gemeinsam neue Turnierplatten gestalten — Snacks & Getränke aufs Haus.", players[8:11]),
        (black_forest, "Boardgame & Tabletop Sonntag", 6, "Offener Spieletag für alle Systeme im Breisgau.", players[9:12]),
    ]
    for club_obj, title, offset_days, desc, att_list in event_specs:
        ev = Event.query.filter_by(club_id=club_obj.id, title=title).first()
        if not ev:
            ev = Event(
                club_id=club_obj.id,
                title=title,
                start_time=now + timedelta(days=offset_days, hours=18),
                description=desc,
            )
            db.session.add(ev)
            db.session.flush()
            for attendee in att_list:
                ev.attendees.append(attendee)

    # =========================================================================
    # 8. ANNOUNCEMENTS (2 GLOBAL SUDOADMIN + 8 STORE/CLUB ANNOUNCEMENTS)
    # =========================================================================
    admin_author = User.query.filter_by(is_app_admin=True).first() or users["IronBastionOwner"]
    mock_announcements = [
        (
            None, admin_author,
            "Willkommen im neuen GameTableSync Command Feed!",
            "Ab sofort siehst du hier alle Plattform-News, Store-Ankündigungen, Events, offenen Turniere und GameFinder-Herausforderungen auf einen Blick.",
            True,
        ),
        (
            None, admin_author,
            "Saison 2026/27: Per-System ELO & Turnier-Detailseiten sind live",
            "Jedes Turnier besitzt jetzt eine eigene Detailansicht mit dynamisch skalierendem Bracket und einer ELO-sortierten Teilnehmer-Sidebar für das jeweilige Spielsystem.",
            False,
        ),
        (
            iron_bastion.id, users["IronBastionOwner"],
            "6 neue WTC-Geländesets ab diesem Wochenende spielbar",
            "Unsere neuen lasergeschnittenen Ruinen-Sets sind fertig bemalt und stehen ab Samstag auf den Tischen #1–#6 bereit. Reserviert euch direkt euren Slot!",
            True,
        ),
        (
            iron_bastion.id, users["BastionKeymaster"],
            "Anmeldung für das Autumn GT 2000 ist geöffnet",
            "Die ersten Plätze sind bereits heiß begehrt. Bitte ladet eure 2000-Punkte Armeeliste rechtzeitig vor Turnierstart hoch.",
            False,
        ),
        (
            citadel_berlin.id, users["IronBastionOwner"],
            "Verlängerte Öffnungszeiten am Freitag bis 23:00 Uhr",
            "Für unsere Friday Night Magic Pods bleiben die Tore in Berlin-Kreuzberg ab sofort jeden Freitag eine Stunde länger geöffnet.",
            False,
        ),
        (
            rhinefall_cologne.id, users["IronBastionOwner"],
            "Rhinefall KO Clash: Anmeldung & Preispool veröffentlicht",
            "16 Plätze im K.-o.-System — der Sieger erhält einen Store-Gutschein sowie den begehrten Rhinefall-Wanderpokal!",
            False,
        ),
        (
            elbe_mana.id, users["ElbeManaOwner"],
            "WPN Premium Status bestätigt — RCQ Slots jetzt buchbar",
            "Wir freuen uns riesig über unsere RCQ-Zulassung! Sichert euch jetzt euren Platz im Modern Qualifier direkt über den Turnier-Tab.",
            True,
        ),
        (
            mainhattan_dice.id, users["MainhattanOwner"],
            "Neuer klimatisierter RPG-Raum in Frankfurt eröffnet",
            "Ab dieser Woche könnt ihr unseren separaten Pen-&-Paper-Raum mit Sound-System und digitaler Battlemap reservieren.",
            False,
        ),
        (
            neckar_arena.id, users["NeckarOwner"],
            "Age of Sigmar Realmgate Open — Terrain-Layout online",
            "Alle 8 Tische für das Stuttgarter AoS-Turnier sind mit komplett neuem Ghur- & Aqshy-Gelände ausgestattet.",
            False,
        ),
        (
            dice_knights.id, users["DiceKnightsChair"],
            "Vereinsabend am Donnerstag: D&D One-Shot & 40k Tische",
            "Meldet euch bitte kurz über die Spielsuche an, damit wir genügend Tische im Vereinsheim aufbauen können.",
            False,
        ),
    ]

    for club_id, author, title, body, pinned in mock_announcements:
        existing_ann = Announcement.query.filter_by(club_id=club_id, title=title).first()
        if not existing_ann:
            db.session.add(
                Announcement(
                    club_id=club_id,
                    author_id=author.id,
                    title=title,
                    body=body,
                    is_pinned=pinned,
                )
            )

    # =========================================================================
    # 9. NARRATIVE CAMPAIGNS (WARGAMING CRUSADES & RPG CAMPAIGNS)
    # =========================================================================
    campaign_specs = [
        (
            iron_bastion, users["BastionKeymaster"],
            "Pariah Nexus Crusade — Sektor München", "Warhammer 40k", "wargaming", "Crusade",
            "Nephilim & Pariah Nexus Sektor",
            "6-Kapitel Narrative-Kreuzzug mit wachsenden Armeen (1000 → 2000 Pkt), Schlachtnarben und eigenem Sektor-Kartenverlauf.",
            False, 12, 2, 6, "Alle 2 Wochen", "In Progress", -7,
            [
                (users["BastionKeymaster"], "Campaign Master", "Imperium Arbitrator", None),
                (users["CommanderVex"], "Player", "Iron Hands 3rd Company", list_vex),
                (users["ArchonKael"], "Player", "Black Legion Warband", list_kael),
                (users["NecronMira"], "Player", "Sautekh Dynasty", list_mira),
                (users["WaaaghKalle"], "Player", "Evil Sunz Speedwaaagh", list_kalle),
            ],
            [
                (1, "Landung im Nephilim-Sektor", "Erste Erkundungsgefechte um die versunkenen Relais-Stationen.", -7, "Completed"),
                (2, "Belagerung der Eisernen Zitadelle", "Angriff auf die befestigten Munitionsdepots im Zentrum.", 3, "Scheduled"),
            ],
        ),
        (
            neckar_arena, users["NeckarOwner"],
            "Pfad des Ruhms: Asche von Aqshy", "Age of Sigmar", "wargaming", "Path to Glory",
            "Reiche der Sterblichen — Aqshy",
            "Einsteigerfreundliche Path-to-Glory-Kampagne mit narrativen Belagerungsschlachten und benannten Helden.",
            False, 10, 1, 5, "Alle 2 Wochen", "Registration", 9,
            [
                (users["NeckarOwner"], "Campaign Master", "Chronist von Aqshy", None),
                (users["StormcastLena"], "Player", "Hallowed Knights", list_lena),
                (users["ValkyrieSora"], "Player", "Daughters of Khaine", None),
            ],
            [
                (1, "Auftakt: Das brennende Tor", "Aufbau der eigenen Vorposten-Garnison (1000 Pkt).", 9, "Scheduled"),
            ],
        ),
        (
            mainhattan_dice, users["LoreMasterTarik"],
            "Fluch des Strahd — Barovia Kampagne", "Dungeons & Dragons 5e", "rpg", "Long-Term Campaign",
            "Ravenloft — Barovia",
            "Atmosphärische Gothic-Horror-Kampagne im neuen RPG-Raum in Frankfurt. Level 1 bis 10, perfekt für Rollenspiel-Fans.",
            False, 6, 3, 12, "Wöchentlich (Donnerstags)", "In Progress", -14,
            [
                (users["LoreMasterTarik"], "GM", "Dungeon Master", None),
                (users["TyranidJonas"], "Player", "Kaelen (Paladin Lvl 4)", None),
                (users["AzoriusClara"], "Player", "Lyra (Wizard Lvl 4)", None),
                (users["DreadnoughtMax"], "Player", "Bram (Fighter Lvl 4)", None),
            ],
            [
                (1, "Im Nebel von Barovia", "Die Gruppe betritt das Dorf Barovia und trifft Ismark.", -14, "Completed"),
                (2, "Das Todeshaus", "Erkundung des verfluchten Anwesens am Stadtrand.", -7, "Completed"),
                (3, "Kartenlegung bei Madam Eva", "Reise zum Tser-Pool-Lager und Enthüllung der Tarokka-Prophezeiung.", 2, "Scheduled"),
            ],
        ),
        (
            black_forest, users["TyranidJonas"],
            "Chroniken der Schwertküste (Einsteiger-RPG)", "Dungeons & Dragons 5e", "rpg", "West Marches",
            "Forgotten Realms — Phandalin",
            "Offene Einsteiger-Kampagne im Breisgau mit flexibler Tisch-Anmeldung pro Kapitel.",
            False, 8, 1, 8, "Alle 2 Wochen", "Registration", 6,
            [
                (users["TyranidJonas"], "GM", "Dungeon Master", None),
                (users["StormcastLena"], "Player", "Elara (Ranger Lvl 1)", None),
            ],
            [
                (1, "Session Zero & Charakterbau", "Gemeinsamer Charakterbau und erster Auftrag nach Phandalin.", 6, "Scheduled"),
            ],
        ),
        (
            None, users["ManaWeaver"],
            "Virtual Foundry VTT: Schatten über Waterdeep", "Dungeons & Dragons 5e", "rpg", "Online Campaign",
            "Waterdeep — Dragon Heist",
            "Online-Kampagne über Foundry VTT & Discord Voice. Intrigen, Gildenkriege und Schatzsuche in der Stadt der Pracht.",
            True, 5, 1, 10, "Wöchentlich (Dienstags)", "Registration", 5,
            [
                (users["ManaWeaver"], "GM", "Dungeon Master", None),
                (users["EldraziNiklas"], "Player", "Vex (Rogue Lvl 2)", None),
                (users["NecronMira"], "Player", "Seraphina (Warlock Lvl 2)", None),
            ],
            [
                (1, "Ein Abend im Klaffenden Portal", "Erste Begegnung in der berühmtesten Taverne Waterdeeps.", 5, "Scheduled"),
            ],
        ),
        (
            franken_hub, users["FrankenHubOwner"],
            "Octarius Sektor Finale (Archiv)", "Warhammer 40k", "wargaming", "Crusade",
            "Octarius Sektor",
            "Abgeschlossene Sommer-Kampagne 2026 zwischen Orks, Tyraniden und dem Imperium.",
            False, 8, 6, 6, "Alle 2 Wochen", "Completed", -45,
            [
                (users["FrankenHubOwner"], "Campaign Master", "Sektor-Leitung", None),
                (users["WaaaghKalle"], "Player", "Kult of Speed", list_kalle),
                (users["TyranidJonas"], "Player", "Hive Fleet Kraken", None),
            ],
            [
                (6, "Endschlacht um Octaria", "Finales 2v2 Mega-Gefecht um das Zentrum des Sektors.", -20, "Completed"),
            ],
        ),
    ]

    for (
        club_obj, creator, name, system, cat, ctype, setting, desc, is_virt,
        max_p, cur_ch, tot_ch, cadence, status, day_off, part_rows, sess_rows
    ) in campaign_specs:
        camp = Campaign.query.filter_by(name=name).first()
        if not camp:
            camp = Campaign(
                club_id=club_obj.id if club_obj else None,
                created_by_id=creator.id,
                name=name,
                system=system,
                category=cat,
                campaign_type=ctype,
                setting=setting,
                description=desc,
                is_virtual=is_virt,
                max_players=max_p,
                current_chapter=cur_ch,
                total_chapters=tot_ch,
                session_cadence=cadence,
                status=status,
                start_date=now + timedelta(days=day_off, hours=18),
            )
            db.session.add(camp)
            db.session.flush()
            for u, role, foc, al in part_rows:
                db.session.add(
                    CampaignParticipant(
                        campaign_id=camp.id,
                        user_id=u.id,
                        role=role,
                        faction_or_character=foc,
                        army_list_id=al.id if al else None,
                    )
                )
            for ch_num, s_title, s_sum, s_off, s_stat in sess_rows:
                db.session.add(
                    CampaignSession(
                        campaign_id=camp.id,
                        chapter_number=ch_num,
                        title=s_title,
                        summary=s_sum,
                        scheduled_at=now + timedelta(days=s_off, hours=18),
                        status=s_stat,
                    )
                )

    # =========================================================================
    # 10. RICH ADMIN (admin@admin.de) TEST DATA: DEMO-40K ARMIES, MULTI-GAME
    #     ORGANIZED PLAY ELO HISTORY, ACTIVE TOURNAMENTS, TABLE RESERVATIONS,
    #     PICKUP GAMES, JUDGE & DM DUTIES, AND STAFF SHIFTS
    # =========================================================================
    admin_user = (
        User.query.filter(func.lower(User.email) == "admin@admin.de").first()
        or User.query.filter_by(is_app_admin=True).first()
    )
    if not admin_user:
        admin_user = _get_or_create_user(
            display_name="AdminFrederic",
            email="admin@admin.de",
            discord_account="admin_frederic",
            city="München",
            bio="GTS Platform Architect & Competitive 40k / MTG / AoS Commander.",
            is_app_admin=True,
        )

    def _upsert_elo(u: User, sys_name: str, rating: int, played: int) -> None:
        row = UserSystemElo.query.filter_by(user_id=u.id, system=sys_name).first()
        if not row:
            db.session.add(
                UserSystemElo(user_id=u.id, system=sys_name, elo=rating, matches_played=played)
            )
        else:
            row.elo = rating
            row.matches_played = played

    _upsert_elo(admin_user, "Warhammer 40k", 1642, 6)
    _upsert_elo(admin_user, "Magic: The Gathering", 1578, 3)
    _upsert_elo(admin_user, "Age of Sigmar", 1536, 3)

    # Load full demo-40k JSON rosters from seed_data/
    seed_dir = os.path.join(os.path.dirname(__file__), "seed_data")
    admech_json_path = os.path.join(seed_dir, "archmagos_fred.json")
    chaos_json_path = os.path.join(seed_dir, "big_forge.json")

    def _ensure_json_army(
        u: User, name: str, system: str, faction: str, pts: int, json_path: str, fallback_data: dict
    ) -> ArmyList:
        existing_al = ArmyList.query.filter_by(user_id=u.id, name=name).first()
        if existing_al:
            return existing_al
        roster_payload = fallback_data
        if os.path.exists(json_path):
            try:
                with open(json_path, "r", encoding="utf-8") as jf:
                    roster_payload = json.load(jf)
            except Exception:
                roster_payload = fallback_data
        al = ArmyList(
            user_id=u.id,
            name=name,
            system=system,
            faction=faction,
            points=pts,
            points_limit=2000,
            roster_data=roster_payload,
        )
        db.session.add(al)
        db.session.flush()
        return al

    admin_list_admech = _ensure_json_army(
        admin_user,
        "Omnissiahs Vengeance (Demo 40k AdMech)",
        "Warhammer 40k",
        "Adeptus Mechanicus",
        1995,
        admech_json_path,
        {"detachment": "Skitarii Hunter Cohort", "units": [{"name": "Skitarii Marshal", "points": 55, "role": "Character"}]},
    )
    admin_list_chaos = _ensure_json_army(
        admin_user,
        "Big Forge Warpack (Demo 40k Chaos)",
        "Warhammer 40k",
        "Chaos Space Marines",
        1995,
        chaos_json_path,
        {"detachment": "Soulforged Warpack", "units": [{"name": "Vashtorr the Arkifane", "points": 190, "role": "Monster"}]},
    )
    admin_list_aos = _ensure_army(
        admin_user,
        "Hammers of Sigmar Ruination Host",
        "Age of Sigmar",
        "Stormcast Eternals",
        1980,
        "Sentinels of the Bleak Citadels",
        [
            {"name": "Lord-Vigilant on Gryph-stalker", "points": 180, "role": "Hero"},
            {"name": "Liberators (10)", "points": 220, "role": "Infantry"},
            {"name": "Prosecutors (3)", "points": 140, "role": "Infantry"},
        ],
    )

    # Ensure admin is a member & staff at Iron Bastion so Dashboard & Staff tabs are populated
    for store in [iron_bastion, citadel_berlin, rhinefall_cologne, elbe_mana, mainhattan_dice, neckar_arena]:
        _ensure_member(store, admin_user, MembershipStatus.APPROVED.value)
    _ensure_employee(
        iron_bastion,
        admin_user,
        role_title="Senior Keymaster & Head Judge",
        is_keymaster=True,
        can_manage_tournaments=True,
        can_manage_events=True,
        now=now,
    )

    # Table Reservations for admin@admin.de
    admin_reservations = [
        (
            iron_bastion,
            tables["ib_wg1"],
            "Warhammer 40k",
            2,
            17,
            20,
            ReservationStatus.APPROVED.value,
            "2000 Pkt AdMech (Omnissiahs Vengeance) vs. Chaos Training",
        ),
        (
            elbe_mana,
            tables["em_tcg1"],
            "Magic: The Gathering",
            4,
            18,
            22,
            ReservationStatus.APPROVED.value,
            "High-Power Commander Pod Abend (4 Spieler)",
        ),
        (
            mainhattan_dice,
            tables["mh_rpg1"],
            "Dungeons & Dragons 5e",
            6,
            18,
            22,
            ReservationStatus.PENDING.value,
            "Kampagnen-Abend Kapitel 3: Das Lager am Tser-Pool",
        ),
    ]
    for r_club, r_table, r_sys, d_off, h_start, h_end, r_stat, r_note in admin_reservations:
        if not ClubTableReservation.query.filter_by(
            club_id=r_club.id, user_id=admin_user.id, note=r_note
        ).first():
            db.session.add(
                ClubTableReservation(
                    club_id=r_club.id,
                    table_id=r_table.id,
                    user_id=admin_user.id,
                    system=r_sys,
                    start_time=now + timedelta(days=d_off, hours=h_start),
                    end_time=now + timedelta(days=d_off, hours=h_end),
                    status=r_stat,
                    note=r_note,
                )
            )

    # Enroll admin@admin.de in tournaments & seed Organized Play rated match history across 40k, MTG & AoS
    def _ensure_participant(trn: Tournament, u: User, al: ArmyList | None = None) -> None:
        if not TournamentParticipant.query.filter_by(tournament_id=trn.id, user_id=u.id).first():
            db.session.add(
                TournamentParticipant(
                    tournament_id=trn.id,
                    user_id=u.id,
                    army_list_id=al.id if al else None,
                    seed=trn.participants.count() + 1,
                )
            )

    # 1) Warhammer 40k Completed Archive GT + 4 Rated Matches + Active Live League (2 Completed + 1 Pending)
    trn_archive_40k = Tournament.query.filter_by(name="Franken Summer GT 2026 (Archive)").first()
    if trn_archive_40k:
        _ensure_participant(trn_archive_40k, admin_user, admin_list_admech)
        if not TournamentMatch.query.filter_by(
            tournament_id=trn_archive_40k.id, player1_id=admin_user.id
        ).first():
            archive_40k_matches = [
                (1, admin_user, users["DreadnoughtMax"], 88, 64, admin_user.id, -22),
                (2, admin_user, users["WaaaghKalle"], 92, 71, admin_user.id, -21),
                (3, admin_user, users["CommanderVex"], 74, 85, users["CommanderVex"].id, -20),
                (4, admin_user, users["ValkyrieSora"], 91, 78, admin_user.id, -19),
            ]
            for r_num, p1_u, p2_u, s1, s2, win_id, d_off in archive_40k_matches:
                db.session.add(
                    TournamentMatch(
                        tournament_id=trn_archive_40k.id,
                        round_number=r_num,
                        player1_id=p1_u.id,
                        player2_id=p2_u.id,
                        score_player1=s1,
                        score_player2=s2,
                        p1_reported_s1=s1,
                        p1_reported_s2=s2,
                        p2_reported_s1=s1,
                        p2_reported_s2=s2,
                        p1_submitted=True,
                        p2_submitted=True,
                        winner_id=win_id,
                        status="Completed",
                        elo_processed=True,
                        scheduled_at=now + timedelta(days=d_off),
                    )
                )

    if trn_live_40k:
        _ensure_participant(trn_live_40k, admin_user, admin_list_admech)
        if not TournamentMatch.query.filter_by(
            tournament_id=trn_live_40k.id, player1_id=admin_user.id
        ).first():
            db.session.add_all([
                TournamentMatch(
                    tournament_id=trn_live_40k.id,
                    round_number=1,
                    player1_id=admin_user.id,
                    player2_id=users["ArchonKael"].id,
                    score_player1=89,
                    score_player2=70,
                    p1_reported_s1=89,
                    p1_reported_s2=70,
                    p2_reported_s1=89,
                    p2_reported_s2=70,
                    p1_submitted=True,
                    p2_submitted=True,
                    winner_id=admin_user.id,
                    status="Completed",
                    elo_processed=True,
                    scheduled_at=now - timedelta(days=3),
                ),
                TournamentMatch(
                    tournament_id=trn_live_40k.id,
                    round_number=2,
                    player1_id=admin_user.id,
                    player2_id=users["NecronMira"].id,
                    score_player1=94,
                    score_player2=80,
                    p1_reported_s1=94,
                    p1_reported_s2=80,
                    p2_reported_s1=94,
                    p2_reported_s2=80,
                    p1_submitted=True,
                    p2_submitted=True,
                    winner_id=admin_user.id,
                    status="Completed",
                    elo_processed=True,
                    scheduled_at=now - timedelta(days=1),
                ),
                # Pending Round 3 match awaiting score submission from admin@admin.de
                TournamentMatch(
                    tournament_id=trn_live_40k.id,
                    round_number=3,
                    player1_id=admin_user.id,
                    player2_id=users["CommanderVex"].id,
                    status="Pending",
                    table_id=tables["cb_wg1"].id,
                    hand_in_by=now + timedelta(days=3),
                    scheduled_at=now + timedelta(days=1),
                ),
            ])

    # 2) Magic: The Gathering Live Tournament Rated Matches + Pending Round Match
    if trn_live_tcg:
        _ensure_participant(trn_live_tcg, admin_user, None)
        if not TournamentMatch.query.filter_by(
            tournament_id=trn_live_tcg.id, player1_id=admin_user.id
        ).first():
            db.session.add_all([
                TournamentMatch(
                    tournament_id=trn_live_tcg.id,
                    round_number=1,
                    player1_id=admin_user.id,
                    player2_id=users["EldraziNiklas"].id,
                    score_player1=2,
                    score_player2=0,
                    p1_reported_s1=2,
                    p1_reported_s2=0,
                    p2_reported_s1=2,
                    p2_reported_s2=0,
                    p1_submitted=True,
                    p2_submitted=True,
                    winner_id=admin_user.id,
                    status="Completed",
                    elo_processed=True,
                    scheduled_at=now - timedelta(days=4),
                ),
                TournamentMatch(
                    tournament_id=trn_live_tcg.id,
                    round_number=2,
                    player1_id=admin_user.id,
                    player2_id=users["ManaWeaver"].id,
                    score_player1=1,
                    score_player2=2,
                    p1_reported_s1=1,
                    p1_reported_s2=2,
                    p2_reported_s1=1,
                    p2_reported_s2=2,
                    p1_submitted=True,
                    p2_submitted=True,
                    winner_id=users["ManaWeaver"].id,
                    status="Completed",
                    elo_processed=True,
                    scheduled_at=now - timedelta(days=2),
                ),
                TournamentMatch(
                    tournament_id=trn_live_tcg.id,
                    round_number=3,
                    player1_id=admin_user.id,
                    player2_id=users["AzoriusClara"].id,
                    score_player1=2,
                    score_player2=1,
                    p1_reported_s1=2,
                    p1_reported_s2=1,
                    p2_reported_s1=2,
                    p2_reported_s2=1,
                    p1_submitted=True,
                    p2_submitted=True,
                    winner_id=admin_user.id,
                    status="Completed",
                    elo_processed=True,
                    scheduled_at=now - timedelta(days=1),
                ),
            ])

    # 3) Age of Sigmar Completed Archive Cup + Upcoming Registration + Judge Assignment
    trn_archive_aos = _ensure_tournament(
        club=neckar_arena,
        name="Neckar Spring Realmgate Cup (Archive)",
        system="Age of Sigmar",
        category="tabletop",
        format_type="2000 Pkt General's Handbook",
        pairing_system="swiss",
        schedule_mode="sync",
        max_players=16,
        status="Completed",
        day_offset=-15,
        part_list=[
            (admin_user, admin_list_aos),
            (users["StormcastLena"], list_lena),
            (users["ValkyrieSora"], None),
            (users["WaaaghKalle"], None),
        ],
    )
    if trn_archive_aos.matches.count() == 0:
        for r_num, opp_u, s1, s2, win_id, d_off in [
            (1, users["WaaaghKalle"], 28, 18, admin_user.id, -15),
            (2, users["StormcastLena"], 22, 26, users["StormcastLena"].id, -14),
            (3, users["ValkyrieSora"], 30, 20, admin_user.id, -13),
        ]:
            db.session.add(
                TournamentMatch(
                    tournament_id=trn_archive_aos.id,
                    round_number=r_num,
                    player1_id=admin_user.id,
                    player2_id=opp_u.id,
                    score_player1=s1,
                    score_player2=s2,
                    p1_reported_s1=s1,
                    p1_reported_s2=s2,
                    p2_reported_s1=s1,
                    p2_reported_s2=s2,
                    p1_submitted=True,
                    p2_submitted=True,
                    winner_id=win_id,
                    status="Completed",
                    elo_processed=True,
                    scheduled_at=now + timedelta(days=d_off),
                )
            )

    # Also register admin in upcoming tournaments & assign as Judge on active tournaments
    for up_name in [
        "Iron Bastion Autumn GT 2000",
        "Stuttgart Realmgate Open (AoS)",
        "Elbe Modern Regional Championship Qualifier",
    ]:
        up_t = Tournament.query.filter_by(name=up_name).first()
        if up_t:
            _ensure_participant(
                up_t,
                admin_user,
                admin_list_admech if up_t.system == "Warhammer 40k" else (admin_list_aos if up_t.system == "Age of Sigmar" else None),
            )

    if trn_live_40k and not TournamentJudge.query.filter_by(
        tournament_id=trn_live_40k.id, user_id=admin_user.id
    ).first():
        db.session.add(
            TournamentJudge(
                tournament_id=trn_live_40k.id,
                user_id=admin_user.id,
                is_employee=True,
                role_label="Head Judge",
            )
        )

    # Assign admin as DM on Pariah Nexus Crusade campaign
    pariah_camp = Campaign.query.filter_by(name="Pariah Nexus Crusade — Sektor München").first()
    if pariah_camp:
        pariah_camp.dm_id = admin_user.id
        if not CampaignParticipant.query.filter_by(
            campaign_id=pariah_camp.id, user_id=admin_user.id
        ).first():
            db.session.add(
                CampaignParticipant(
                    campaign_id=pariah_camp.id,
                    user_id=admin_user.id,
                    role="Campaign Master",
                    faction_or_character="Archmagos Dominus (Adeptus Mechanicus)",
                    army_list_id=admin_list_admech.id,
                )
            )

    # Matched Pickup Game for admin@admin.de (using Demo 40k AdMech vs Big Forge Chaos) awaiting score submission
    admin_matched_desc = "[MOCK] Demo 40k Showdown: Omnissiahs Vengeance vs. Big Forge Warpack"
    if not Game.query.filter_by(description=admin_matched_desc).first():
        admin_gm = Game(
            system="Warhammer 40k",
            is_structured=True,
            format_type="1v1",
            points=2000,
            description=admin_matched_desc,
            start_time=now + timedelta(days=1, hours=18),
            end_time=now + timedelta(days=1, hours=21),
            status="Matched",
            club_id=iron_bastion.id,
            table_id=tables["ib_wg1"].id,
            required_table_type="wargaming",
            is_virtual=False,
            is_approved=True,
            is_open_list=True,
            created_by_id=admin_user.id,
        )
        db.session.add(admin_gm)
        db.session.flush()
        db.session.add_all([
            GamePlayer(
                user_id=admin_user.id,
                game_id=admin_gm.id,
                custom_army="Adeptus Mechanicus",
                team="Team 1",
                army_list_id=admin_list_admech.id,
            ),
            GamePlayer(
                user_id=users["ArchonKael"].id,
                game_id=admin_gm.id,
                custom_army="Chaos Space Marines",
                team="Team 2",
                army_list_id=admin_list_chaos.id,
            ),
        ])

    seed_campaign_archetypes_and_companions(
        admin_user=admin_user,
        users=users,
        clubs={
            "iron_bastion": iron_bastion,
            "citadel_berlin": citadel_berlin,
            "rhinefall_cologne": rhinefall_cologne,
            "leipzig_spellforge": leipzig_spellforge,
            "neckar_arena": neckar_arena,
        },
        now=now,
    )

    # =========================================================================
    # 11. PUBLIC DEMO ACCOUNT (demo@demo.de / pw: demo)
    #     Full access to all platform features (Player, Campaigns, Companions,
    #     Tournaments, Pickup Games, Staff Portal, Multi-Store Fortress Club
    #     Admin) EXCEPT the Sudo/Superuser panel (is_app_admin=False).
    # =========================================================================
    demo_email = "demo@demo.de"
    demo_user = User.query.filter(func.lower(User.email) == demo_email).first()
    if not demo_user:
        demo_user = User(
            display_name="DemoCommander",
            email=demo_email,
            discord_account="demo_commander",
            password_hash=generate_password_hash("demo"),
            is_app_admin=False,
            is_salesman=False,
            city_or_zip="München",
            bio="Public GameTableSync Demo Account — Store Owner, Staff Keymaster, Judge, Campaign GM & Player.",
        )
        db.session.add(demo_user)
        db.session.flush()
    else:
        demo_user.password_hash = generate_password_hash("demo")
        demo_user.is_app_admin = False
        demo_user.is_salesman = False
        db.session.flush()

    # Grant ownership of the flagship 3-store Fortress commercial license & stores
    # so /club/* (Tables, Members, Staff, Catalog, POS, Billing, Storefront, etc.) is fully unlocked.
    fortress_lic.owner_id = demo_user.id
    for owned_store in [iron_bastion, citadel_berlin, rhinefall_cologne]:
        owned_store.owner_id = demo_user.id

    # Approved member across all public flagship stores + private club
    for featured_store in [
        iron_bastion,
        citadel_berlin,
        rhinefall_cologne,
        elbe_mana,
        mainhattan_dice,
        neckar_arena,
        leipzig_spellforge,
        franken_hub,
        black_forest,
        isar_club,
    ]:
        _ensure_member(featured_store, demo_user, MembershipStatus.APPROVED.value)

    # Staff & Keymaster roles so /staff portal is populated with shifts & permissions
    _ensure_employee(
        iron_bastion,
        demo_user,
        role_title="Store Manager & Head Judge",
        is_keymaster=True,
        can_manage_tournaments=True,
        can_manage_events=True,
        now=now,
    )
    _ensure_employee(
        elbe_mana,
        demo_user,
        role_title="Guest Event Judge & Keymaster",
        is_keymaster=True,
        can_manage_tournaments=True,
        can_manage_events=True,
        now=now,
    )

    # Multi-game ELO ratings
    _upsert_elo(demo_user, "Warhammer 40k", 1628, 7)
    _upsert_elo(demo_user, "Magic: The Gathering", 1590, 4)
    _upsert_elo(demo_user, "Age of Sigmar", 1548, 3)

    # Uploaded 40k / AoS Army Lists
    demo_list_admech = _ensure_json_army(
        demo_user,
        "Omnissiahs Vengeance (Demo 40k AdMech)",
        "Warhammer 40k",
        "Adeptus Mechanicus",
        1995,
        admech_json_path,
        {"detachment": "Skitarii Hunter Cohort", "units": [{"name": "Skitarii Marshal", "points": 55, "role": "Character"}]},
    )
    demo_list_chaos = _ensure_json_army(
        demo_user,
        "Big Forge Warpack (Demo 40k Chaos)",
        "Warhammer 40k",
        "Chaos Space Marines",
        1995,
        chaos_json_path,
        {"detachment": "Soulforged Warpack", "units": [{"name": "Vashtorr the Arkifane", "points": 190, "role": "Monster"}]},
    )
    demo_list_aos = _ensure_army(
        demo_user,
        "Hammers of Sigmar Ruination Host",
        "Age of Sigmar",
        "Stormcast Eternals",
        1980,
        "Sentinels of the Bleak Citadels",
        [
            {"name": "Lord-Vigilant on Gryph-stalker", "points": 180, "role": "Hero"},
            {"name": "Liberators (10)", "points": 220, "role": "Infantry"},
            {"name": "Prosecutors (3)", "points": 140, "role": "Infantry"},
        ],
    )

    # Table Reservations across Wargaming, TCG & RPG
    demo_reservations = [
        (
            iron_bastion,
            tables["ib_wg2"],
            "Warhammer 40k",
            2,
            17,
            20,
            ReservationStatus.APPROVED.value,
            "Demo 2000 Pkt AdMech vs. Chaos Match",
        ),
        (
            elbe_mana,
            tables["em_tcg1"],
            "Magic: The Gathering",
            3,
            18,
            22,
            ReservationStatus.APPROVED.value,
            "Demo Commander Pod Abend (4 Spieler)",
        ),
        (
            mainhattan_dice,
            tables["mh_rpg1"],
            "Dungeons & Dragons 5e",
            5,
            18,
            22,
            ReservationStatus.PENDING.value,
            "Demo Kampagnen-Session: Curse of Strahd",
        ),
    ]
    for r_club, r_table, r_sys, d_off, h_start, h_end, r_stat, r_note in demo_reservations:
        if not ClubTableReservation.query.filter_by(
            club_id=r_club.id, user_id=demo_user.id, note=r_note
        ).first():
            db.session.add(
                ClubTableReservation(
                    club_id=r_club.id,
                    table_id=r_table.id,
                    user_id=demo_user.id,
                    system=r_sys,
                    start_time=now + timedelta(days=d_off, hours=h_start),
                    end_time=now + timedelta(days=d_off, hours=h_end),
                    status=r_stat,
                    note=r_note,
                )
            )

    # Enroll demo_user in active, archive & upcoming tournaments + Head Judge duty
    for up_name in [
        "Iron Bastion Autumn GT 2000",
        "Stuttgart Realmgate Open (AoS)",
        "Elbe Modern Regional Championship Qualifier",
        "Franken Summer GT 2026 (Archive)",
    ]:
        up_t = Tournament.query.filter_by(name=up_name).first()
        if up_t:
            _ensure_participant(
                up_t,
                demo_user,
                demo_list_admech if up_t.system == "Warhammer 40k" else (demo_list_aos if up_t.system == "Age of Sigmar" else None),
            )

    if trn_live_40k:
        _ensure_participant(trn_live_40k, demo_user, demo_list_admech)
        if not TournamentJudge.query.filter_by(
            tournament_id=trn_live_40k.id, user_id=demo_user.id
        ).first():
            db.session.add(
                TournamentJudge(
                    tournament_id=trn_live_40k.id,
                    user_id=demo_user.id,
                    is_employee=True,
                    role_label="Head Judge",
                )
            )
        if not TournamentMatch.query.filter_by(
            tournament_id=trn_live_40k.id, player1_id=demo_user.id
        ).first():
            db.session.add(
                TournamentMatch(
                    tournament_id=trn_live_40k.id,
                    round_number=1,
                    player1_id=demo_user.id,
                    player2_id=users["CommanderVex"].id,
                    score_player1=86,
                    score_player2=72,
                    p1_reported_s1=86,
                    p1_reported_s2=72,
                    p2_reported_s1=86,
                    p2_reported_s2=72,
                    p1_submitted=True,
                    p2_submitted=True,
                    winner_id=demo_user.id,
                    status="Completed",
                    elo_processed=True,
                    scheduled_at=now - timedelta(days=2),
                )
            )

    if trn_live_tcg:
        _ensure_participant(trn_live_tcg, demo_user, None)
        if not TournamentMatch.query.filter_by(
            tournament_id=trn_live_tcg.id, player1_id=demo_user.id
        ).first():
            db.session.add(
                TournamentMatch(
                    tournament_id=trn_live_tcg.id,
                    round_number=1,
                    player1_id=demo_user.id,
                    player2_id=users["AzoriusClara"].id,
                    score_player1=2,
                    score_player2=1,
                    p1_reported_s1=2,
                    p1_reported_s2=1,
                    p2_reported_s1=2,
                    p2_reported_s2=1,
                    p1_submitted=True,
                    p2_submitted=True,
                    winner_id=demo_user.id,
                    status="Completed",
                    elo_processed=True,
                    scheduled_at=now - timedelta(days=1),
                )
            )

    # Assign demo_user as DM & participant on Pariah Nexus Crusade
    if pariah_camp:
        pariah_camp.dm_id = demo_user.id
        if not CampaignParticipant.query.filter_by(
            campaign_id=pariah_camp.id, user_id=demo_user.id
        ).first():
            db.session.add(
                CampaignParticipant(
                    campaign_id=pariah_camp.id,
                    user_id=demo_user.id,
                    role="Campaign Master",
                    faction_or_character="Archmagos Dominus (Adeptus Mechanicus)",
                    army_list_id=demo_list_admech.id,
                )
            )

    # Matched Pickup Game for demo@demo.de awaiting score submission
    demo_matched_desc = "[MOCK] DemoCommander 40k Match: Omnissiahs Vengeance vs. Big Forge Warpack"
    if not Game.query.filter_by(description=demo_matched_desc).first():
        demo_gm = Game(
            system="Warhammer 40k",
            is_structured=True,
            format_type="1v1",
            points=2000,
            description=demo_matched_desc,
            start_time=now + timedelta(days=1, hours=19),
            end_time=now + timedelta(days=1, hours=22),
            status="Matched",
            club_id=iron_bastion.id,
            table_id=tables["ib_wg2"].id,
            required_table_type="wargaming",
            is_virtual=False,
            is_approved=True,
            is_open_list=True,
            created_by_id=demo_user.id,
        )
        db.session.add(demo_gm)
        db.session.flush()
        db.session.add_all([
            GamePlayer(
                user_id=demo_user.id,
                game_id=demo_gm.id,
                custom_army="Adeptus Mechanicus",
                team="Team 1",
                army_list_id=demo_list_admech.id,
            ),
            GamePlayer(
                user_id=users["ArchonKael"].id,
                game_id=demo_gm.id,
                custom_army="Chaos Space Marines",
                team="Team 2",
                army_list_id=demo_list_chaos.id,
            ),
        ])

    # Populate all 5 Campaign Archetypes, Necromunda Gangs, 9 Wargaming Forces,
    # 6 RPG Characters, 7 TCG Decks & Illustrated Chronicles for demo@demo.de
    seed_campaign_archetypes_and_companions(
        admin_user=demo_user,
        users=users,
        clubs={
            "iron_bastion": iron_bastion,
            "citadel_berlin": citadel_berlin,
            "rhinefall_cologne": rhinefall_cologne,
            "leipzig_spellforge": leipzig_spellforge,
            "neckar_arena": neckar_arena,
        },
        now=now,
    )

    db.session.commit()
    return {
        "users": User.query.count(),
        "clubs": Club.query.count(),
        "tables": ClubTable.query.count(),
        "events": Event.query.count(),
        "games": Game.query.count(),
        "tournaments": Tournament.query.count(),
        "campaigns": Campaign.query.count(),
        "announcements": Announcement.query.count(),
        "army_lists": ArmyList.query.count(),
    }


if __name__ == "__main__":
    from app import app, init_db_and_admin

    init_db_and_admin()
    with app.app_context():
        summary = seed_mock_data()
        print(f"✅ Mock data seeded successfully: {summary}")
