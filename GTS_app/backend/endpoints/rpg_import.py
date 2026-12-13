import json
import math
import requests

_HEADERS = {
    "User-Agent": "GameTableSync/1.0 (https://gametablesync.com)",
    "Accept": "application/json",
}

# Optolith DSA 5 core attribute & common talent ID mappings
_OPTOLITH_ATTR_MAP = {
    "ATTR_1": "MU",
    "ATTR_2": "KL",
    "ATTR_3": "IN",
    "ATTR_4": "CH",
    "ATTR_5": "FF",
    "ATTR_6": "GE",
    "ATTR_7": "KO",
    "ATTR_8": "KK",
}

_OPTOLITH_TALENTS: dict[str, tuple[str, str]] = {
    "TAL_1": ("Fliegen", "MU,IN,GE"),
    "TAL_2": ("Gaukeleien", "MU,CH,FF"),
    "TAL_3": ("Klettern", "MU,GE,KK"),
    "TAL_4": ("Körperbeherrschung", "GE,GE,KO"),
    "TAL_5": ("Kraftakt", "KO,KK,KK"),
    "TAL_6": ("Reiten", "CH,GE,KK"),
    "TAL_7": ("Schwimmen", "GE,KO,KK"),
    "TAL_8": ("Selbstbeherrschung", "MU,MU,KO"),
    "TAL_9": ("Singen", "KL,CH,KO"),
    "TAL_10": ("Sinnesschärfe", "KL,IN,IN"),
    "TAL_11": ("Tanzen", "KL,CH,GE"),
    "TAL_12": ("Taschendiebstahl", "MU,FF,GE"),
    "TAL_13": ("Verbergen", "MU,IN,GE"),
    "TAL_14": ("Zechen", "KL,KO,KK"),
    "TAL_15": ("Bekehren & Überzeugen", "MU,KL,CH"),
    "TAL_16": ("Betören", "MU,CH,CH"),
    "TAL_17": ("Einschüchtern", "MU,IN,CH"),
    "TAL_18": ("Etikette", "KL,IN,CH"),
    "TAL_19": ("Gassenwissen", "KL,IN,CH"),
    "TAL_20": ("Menschenkenntnis", "KL,IN,CH"),
    "TAL_21": ("Überreden", "MU,IN,CH"),
    "TAL_22": ("Verkleiden", "IN,CH,GE"),
    "TAL_23": ("Willenskraft", "MU,IN,CH"),
    "TAL_24": ("Fährtensuchen", "MU,IN,GE"),
    "TAL_25": ("Fesseln", "KL,FF,KK"),
    "TAL_26": ("Fischen & Angeln", "FF,GE,KO"),
    "TAL_27": ("Orientierung", "KL,IN,IN"),
    "TAL_28": ("Pflanzenkunde", "KL,FF,KO"),
    "TAL_29": ("Tierkunde", "MU,MU,CH"),
    "TAL_30": ("Wildnisleben", "MU,GE,KO"),
    "TAL_49": ("Heilkunde Wunden", "KL,FF,FF"),
    "TAL_51": ("Holzbearbeitung", "FF,GE,KK"),
    "TAL_54": ("Metallbearbeitung", "FF,KO,KK"),
    "TAL_56": ("Schlösserknacken", "IN,FF,FF"),
}

_DND5E_SKILL_MAP: dict[str, tuple[str, str]] = {
    "acr": ("Acrobatics", "DEX"),
    "ani": ("Animal Handling", "WIS"),
    "arc": ("Arcana", "INT"),
    "ath": ("Athletics", "STR"),
    "dec": ("Deception", "CHA"),
    "his": ("History", "INT"),
    "ins": ("Insight", "WIS"),
    "itm": ("Intimidation", "CHA"),
    "inv": ("Investigation", "INT"),
    "med": ("Medicine", "WIS"),
    "nat": ("Nature", "INT"),
    "prc": ("Perception", "WIS"),
    "prf": ("Performance", "CHA"),
    "per": ("Persuasion", "CHA"),
    "rel": ("Religion", "INT"),
    "slt": ("Sleight of Hand", "DEX"),
    "ste": ("Stealth", "DEX"),
    "sur": ("Survival", "WIS"),
}

_PF2E_SKILL_ATTR: dict[str, str] = {
    "acrobatics": "DEX",
    "arcana": "INT",
    "athletics": "STR",
    "crafting": "INT",
    "deception": "CHA",
    "diplomacy": "CHA",
    "intimidation": "CHA",
    "medicine": "WIS",
    "nature": "WIS",
    "occultism": "INT",
    "performance": "CHA",
    "religion": "WIS",
    "society": "INT",
    "stealth": "DEX",
    "survival": "WIS",
    "thievery": "DEX",
    "perception": "WIS",
}


def _d20_mod(score: int) -> int:
    return math.floor((score - 10) / 2)


def _safe_int(val, default: int = 0) -> int:
    try:
        return int(val)
    except Exception:
        return default


# ---------------------------------------------------------------------------
# 1. Pathbuilder 2e JSON (Pathfinder 2e)
# ---------------------------------------------------------------------------
def _parse_pathbuilder(data: dict) -> dict:
    build = data.get("build") if isinstance(data.get("build"), dict) else data
    name = str(build.get("name") or "Imported PF2e Hero")
    cls = str(build.get("class") or "Adventurer")
    ancestry = str(build.get("ancestry") or "")
    level = _safe_int(build.get("level"), 1)

    ab = build.get("abilities") or {}
    attrs = [
        {"key": k.upper(), "label": k.upper(), "value": _safe_int(ab.get(k), 10)}
        for k in ("str", "dex", "con", "int", "wis", "cha")
    ]
    con_mod = _d20_mod(_safe_int(ab.get("con"), 10))
    attr_block = build.get("attributes") or {}
    hp_max = (
        _safe_int(attr_block.get("ancestryhp"), 8)
        + (_safe_int(attr_block.get("classhp"), 8) + con_mod + _safe_int(attr_block.get("bonushpPerLevel"), 0)) * level
        + _safe_int(attr_block.get("bonushp"), 0)
    )
    ac_total = build.get("acTotal") or {}
    ac_val = _safe_int(ac_total.get("acTotal"), 10 + level)
    speed = _safe_int(attr_block.get("speed"), 25)

    profs = build.get("proficiencies") or {}
    skills = []
    for sk_key, attr_k in _PF2E_SKILL_ATTR.items():
        prof_val = _safe_int(profs.get(sk_key), 0)
        if prof_val > 0:
            stat_score = _safe_int(ab.get(attr_k.lower()), 10)
            total_mod = _d20_mod(stat_score) + prof_val + level
            skills.append({
                "id": f"pf2e-{sk_key}",
                "name": sk_key.capitalize(),
                "attrKey": attr_k,
                "value": total_mod,
                "proficient": True,
            })

    attacks = []
    for idx, w in enumerate(build.get("weapons") or []):
        if not isinstance(w, dict):
            continue
        attacks.append({
            "id": f"pf2e-w-{idx}",
            "name": str(w.get("display") or w.get("name") or "Weapon"),
            "attackValue": _safe_int(w.get("attack"), level + 2),
            "damageFormula": f"{w.get('die', '1d6')}+{w.get('damageBonus', 0)}" if w.get("damageBonus") else str(w.get("die") or "1d6"),
            "notes": str(w.get("damageType") or ""),
        })

    abilities = []
    for idx, feat in enumerate((build.get("feats") or [])[:20]):
        if isinstance(feat, list) and len(feat) >= 1:
            abilities.append({
                "id": f"pf2e-f-{idx}",
                "name": str(feat[0]),
                "cost": str(feat[2]) if len(feat) > 2 and feat[2] else "Feat",
                "description": str(feat[1]) if len(feat) > 1 and feat[1] else "",
            })

    equip_items = []
    for eq in build.get("equipment") or []:
        if isinstance(eq, list) and eq:
            qty = eq[1] if len(eq) > 1 else 1
            equip_items.append(f"{qty}x {eq[0]}")
        elif isinstance(eq, str):
            equip_items.append(eq)

    return {
        "name": name,
        "system": "Pathfinder 2e",
        "subtitle": cls,
        "level": level,
        "detected_format": "pathbuilder_2e_json",
        "sheet": {
            "roleOrClass": cls,
            "ancestryOrOrigin": ancestry,
            "level": level,
            "hpCurrent": max(1, hp_max),
            "hpMax": max(1, hp_max),
            "defenseLabel": "AC",
            "defenseValue": ac_val,
            "speedOrInitiative": f"{speed} ft",
            "resources": [
                {"key": "hero_points", "label": "Hero Points", "current": 1, "max": 3},
            ],
            "attributes": attrs,
            "skills": skills,
            "attacks": attacks,
            "abilities": abilities,
            "equipment": ", ".join(equip_items),
            "notes": str(build.get("background") or ""),
        },
    }


# ---------------------------------------------------------------------------
# 2. Optolith JSON (DSA 5)
# ---------------------------------------------------------------------------
def _parse_optolith(data: dict) -> dict:
    name = str(data.get("name") or "DSA 5 Held")
    ap_total = _safe_int((data.get("ap") or {}).get("total"), 1100)
    attr_block = data.get("attr") or {}

    attr_values: dict[str, int] = {k: 8 for k in ("MU", "KL", "IN", "CH", "FF", "GE", "KO", "KK")}
    for item in attr_block.get("values") or []:
        if isinstance(item, dict):
            code = _OPTOLITH_ATTR_MAP.get(str(item.get("id")))
            if code:
                attr_values[code] = _safe_int(item.get("value"), 8)

    attrs = [{"key": k, "label": k, "value": attr_values[k]} for k in ("MU", "KL", "IN", "CH", "FF", "GE", "KO", "KK")]
    lp_max = 5 + 2 * attr_values["KO"] + _safe_int(attr_block.get("lp"), 0)
    ae_max = _safe_int(attr_block.get("ae"), 0)
    kp_max = _safe_int(attr_block.get("kp"), 0)

    skills = []
    raw_talents = data.get("talents") or {}
    if isinstance(raw_talents, dict):
        for tid, fw in raw_talents.items():
            fw_int = _safe_int(fw, 0)
            if fw_int <= 0:
                continue
            tname, triple = _OPTOLITH_TALENTS.get(str(tid), (str(tid), "MU,IN,GE"))
            skills.append({
                "id": f"dsa-{tid}",
                "name": tname,
                "attrKey": triple,
                "value": fw_int,
                "proficient": True,
            })

    equip_names = []
    items_dict = (data.get("belongings") or {}).get("items") or {}
    if isinstance(items_dict, dict):
        for it in items_dict.values():
            if isinstance(it, dict) and it.get("name"):
                amt = _safe_int(it.get("amount"), 1)
                equip_names.append(f"{amt}x {it['name']}" if amt > 1 else str(it["name"]))

    pers = data.get("pers") or {}
    prof_name = str(data.get("professionName") or pers.get("title") or "Abenteurer")

    return {
        "name": name,
        "system": "DSA 5",
        "subtitle": prof_name,
        "level": ap_total,
        "detected_format": "optolith_dsa5_json",
        "sheet": {
            "roleOrClass": prof_name,
            "ancestryOrOrigin": str(pers.get("placeofbirth") or "Aventurien"),
            "level": ap_total,
            "hpCurrent": lp_max,
            "hpMax": lp_max,
            "defenseLabel": "RS",
            "defenseValue": 0,
            "speedOrInitiative": f"GS 8 • INI {math.ceil((attr_values['MU'] + attr_values['GE']) / 2)}",
            "resources": [
                {"key": "asp", "label": "Astralenergie (AsP)", "current": ae_max, "max": ae_max},
                {"key": "kap", "label": "Karmaenergie (KaP)", "current": kp_max, "max": kp_max},
                {"key": "schips", "label": "Schicksalspunkte", "current": 3, "max": 3},
            ],
            "attributes": attrs,
            "skills": skills,
            "attacks": [],
            "abilities": [],
            "equipment": ", ".join(equip_names),
            "notes": str(pers.get("otherinfo") or ""),
        },
    }


# ---------------------------------------------------------------------------
# 3. The Dhole's House JSON (Call of Cthulhu 7e)
# ---------------------------------------------------------------------------
def _parse_dholes_house(data: dict) -> dict:
    inv = data.get("Investigator") if isinstance(data.get("Investigator"), dict) else data
    header = inv.get("Header") or {}
    chars = inv.get("Characteristics") or {}

    name = str(header.get("Name") or "Investigator")
    occ = str(header.get("Occupation") or "Investigator")
    residence = str(header.get("Residence") or "1920s")

    attrs = [
        {"key": k, "label": k, "value": _safe_int(chars.get(k), 50)}
        for k in ("STR", "CON", "SIZ", "DEX", "APP", "INT", "POW", "EDU")
    ]
    hp_cur = _safe_int(chars.get("HitPts"), 11)
    hp_max = _safe_int(chars.get("HitPtsMax"), hp_cur)
    san_cur = _safe_int(chars.get("Sanity"), _safe_int(chars.get("POW"), 50))
    san_max = _safe_int(chars.get("SanityMax"), 99)
    luck = _safe_int(chars.get("Luck"), 50)
    mp_cur = _safe_int(chars.get("MagicPts"), 10)
    mp_max = _safe_int(chars.get("MagicPtsMax"), mp_cur)
    move = _safe_int(chars.get("Move"), 8)

    raw_skills = (inv.get("Skills") or {}).get("Skill") or []
    skills = []
    for idx, sk in enumerate(raw_skills):
        if not isinstance(sk, dict):
            continue
        val = _safe_int(sk.get("value"), 0)
        if val <= 5:
            continue
        skills.append({
            "id": f"coc-{idx}",
            "name": str(sk.get("name") or f"Skill {idx}"),
            "attrKey": "%",
            "value": val,
            "proficient": val >= 40,
        })
    skills.sort(key=lambda s: s["value"], reverse=True)

    raw_weapons = (inv.get("Weapons") or {}).get("weapon") or []
    attacks = []
    for idx, w in enumerate(raw_weapons):
        if not isinstance(w, dict) or not w.get("name"):
            continue
        attacks.append({
            "id": f"coc-w-{idx}",
            "name": str(w.get("name")),
            "attackValue": _safe_int(w.get("regular"), 40),
            "damageFormula": str(w.get("damage") or "1d6"),
            "notes": f"Range {w.get('range', '-')}",
        })

    poss = (inv.get("Possessions") or {}).get("item") or []
    equip = ", ".join(str(p.get("description") or p) for p in poss if p)

    return {
        "name": name,
        "system": "Call of Cthulhu 7e",
        "subtitle": occ,
        "level": 1,
        "detected_format": "dholes_house_coc_json",
        "sheet": {
            "roleOrClass": occ,
            "ancestryOrOrigin": residence,
            "level": 1,
            "hpCurrent": hp_cur,
            "hpMax": hp_max,
            "defenseLabel": "Dodge",
            "defenseValue": _safe_int(chars.get("DEX"), 50) // 2,
            "speedOrInitiative": f"MOV {move}",
            "resources": [
                {"key": "sanity", "label": "Sanity (SAN)", "current": san_cur, "max": san_max},
                {"key": "luck", "label": "Luck", "current": luck, "max": 99},
                {"key": "mp", "label": "Magic Points", "current": mp_cur, "max": mp_max},
            ],
            "attributes": attrs,
            "skills": skills[:25],
            "attacks": attacks,
            "abilities": [],
            "equipment": equip,
            "notes": str((inv.get("Backstory") or {}).get("description") or ""),
        },
    }


# ---------------------------------------------------------------------------
# 4. Foundry VTT Actor / Standard 5e JSON (D&D 5e)
# ---------------------------------------------------------------------------
def _parse_dnd5e(data: dict) -> dict:
    sys_node = data.get("system") if isinstance(data.get("system"), dict) else data
    name = str(data.get("name") or "D&D 5e Hero")

    raw_ab = sys_node.get("abilities") or {}
    attrs = []
    ab_scores: dict[str, int] = {}
    for k in ("str", "dex", "con", "int", "wis", "cha"):
        node = raw_ab.get(k) or raw_ab.get(k.upper()) or 10
        score = _safe_int(node.get("value") if isinstance(node, dict) else node, 10)
        ab_scores[k.upper()] = score
        attrs.append({"key": k.upper(), "label": k.upper(), "value": score})

    attr_node = sys_node.get("attributes") or {}
    hp_node = attr_node.get("hp") if isinstance(attr_node.get("hp"), dict) else {}
    hp_max = _safe_int(hp_node.get("max"), _safe_int(data.get("hpMax"), 20))
    hp_cur = _safe_int(hp_node.get("value"), hp_max)
    ac_node = attr_node.get("ac")
    ac_val = _safe_int(ac_node.get("value") if isinstance(ac_node, dict) else ac_node, 14)

    items = data.get("items") if isinstance(data.get("items"), list) else []
    classes = [it for it in items if isinstance(it, dict) and it.get("type") == "class"]
    level = sum(_safe_int((c.get("system") or {}).get("levels"), 1) for c in classes) or _safe_int(
        ((sys_node.get("details") or {}).get("level")), _safe_int(data.get("level"), 1)
    )
    prof_bonus = 2 + (max(1, level) - 1) // 4
    cls_label = " / ".join(str(c.get("name")) for c in classes) or str(
        (sys_node.get("details") or {}).get("class") or data.get("class") or "Adventurer"
    )
    race_label = str((sys_node.get("details") or {}).get("race") or data.get("race") or "")

    skills = []
    raw_skills = sys_node.get("skills") or {}
    if isinstance(raw_skills, dict):
        for sk_code, (sk_name, attr_k) in _DND5E_SKILL_MAP.items():
            sk_node = raw_skills.get(sk_code)
            if isinstance(sk_node, dict):
                prof_mult = float(sk_node.get("value") or 0)
                if prof_mult > 0 or sk_node.get("total") is not None:
                    mod = (
                        _safe_int(sk_node.get("total"), 0)
                        if sk_node.get("total") is not None
                        else _d20_mod(ab_scores[attr_k]) + int(prof_bonus * prof_mult)
                    )
                    skills.append({
                        "id": f"5e-{sk_code}",
                        "name": sk_name,
                        "attrKey": attr_k,
                        "value": mod,
                        "proficient": prof_mult >= 1,
                    })

    attacks = []
    abilities = []
    equip = []
    for idx, it in enumerate(items):
        if not isinstance(it, dict):
            continue
        itype = it.get("type")
        iname = str(it.get("name") or "")
        isys = it.get("system") or {}
        if itype == "weapon":
            parts = ((isys.get("damage") or {}).get("parts") or [])
            dmg = str(parts[0][0]) if parts and isinstance(parts[0], list) and parts[0] else "1d8"
            attacks.append({
                "id": f"5e-w-{idx}",
                "name": iname,
                "attackValue": _d20_mod(ab_scores["STR"]) + prof_bonus,
                "damageFormula": dmg,
                "notes": "",
            })
        elif itype in ("spell", "feat"):
            lvl = isys.get("level")
            abilities.append({
                "id": f"5e-a-{idx}",
                "name": iname,
                "cost": f"Lv.{lvl} Spell" if itype == "spell" and lvl is not None else "Feature",
                "description": "",
            })
        elif itype in ("equipment", "consumable", "loot", "backpack"):
            equip.append(iname)

    return {
        "name": name,
        "system": "D&D 5e",
        "subtitle": cls_label,
        "level": level,
        "detected_format": "foundry_dnd5e_json",
        "sheet": {
            "roleOrClass": cls_label,
            "ancestryOrOrigin": race_label,
            "level": level,
            "hpCurrent": hp_cur,
            "hpMax": hp_max,
            "defenseLabel": "AC",
            "defenseValue": ac_val,
            "speedOrInitiative": f"Prof +{prof_bonus}",
            "resources": [
                {"key": "hit_dice", "label": "Hit Dice", "current": level, "max": level},
            ],
            "attributes": attrs,
            "skills": skills,
            "attacks": attacks,
            "abilities": abilities[:25],
            "equipment": ", ".join(equip[:30]),
            "notes": "",
        },
    }


# ---------------------------------------------------------------------------
# 5. Cyberpunk RED Companion JSON
# ---------------------------------------------------------------------------
def _parse_cyberpunk(data: dict) -> dict:
    name = str(data.get("handle") or data.get("name") or "Edgerunner")
    role = str(data.get("role") or "Solo")
    rank = _safe_int(data.get("roleRank") or data.get("level"), 4)
    raw_stats = data.get("stats") or data.get("attributes") or {}

    keys = ("INT", "REF", "DEX", "TECH", "COOL", "WILL", "LUCK", "MOVE", "BODY", "EMP")
    attrs = [
        {"key": k, "label": k, "value": _safe_int(raw_stats.get(k) or raw_stats.get(k.lower()), 6)}
        for k in keys
    ]
    hp_max = _safe_int(data.get("maxHp") or data.get("hpMax"), 40)
    hp_cur = _safe_int(data.get("hp") or data.get("hpCurrent"), hp_max)
    hum_max = _safe_int(data.get("maxHumanity"), 60)
    hum_cur = _safe_int(data.get("humanity"), hum_max)
    luck_val = _safe_int(raw_stats.get("LUCK") or raw_stats.get("luck"), 6)
    sp = _safe_int(data.get("sp") or data.get("armor"), 11)

    skills = []
    raw_skills = data.get("skills") or []
    if isinstance(raw_skills, list):
        for idx, sk in enumerate(raw_skills):
            if isinstance(sk, dict) and sk.get("name"):
                skills.append({
                    "id": f"cp-s-{idx}",
                    "name": str(sk["name"]),
                    "attrKey": str(sk.get("stat") or sk.get("attrKey") or "REF").upper(),
                    "value": _safe_int(sk.get("level") or sk.get("value"), 4),
                    "proficient": True,
                })

    attacks = []
    for idx, w in enumerate(data.get("weapons") or []):
        if isinstance(w, dict) and w.get("name"):
            attacks.append({
                "id": f"cp-w-{idx}",
                "name": str(w["name"]),
                "attackValue": _safe_int(w.get("attack") or w.get("skillBase"), 12),
                "damageFormula": str(w.get("damage") or "3d6"),
                "notes": str(w.get("notes") or ""),
            })

    abilities = []
    for idx, cw in enumerate(data.get("cyberware") or []):
        if isinstance(cw, dict) and cw.get("name"):
            abilities.append({
                "id": f"cp-c-{idx}",
                "name": str(cw["name"]),
                "cost": "Cyberware",
                "description": str(cw.get("description") or ""),
            })

    return {
        "name": name,
        "system": "Cyberpunk RED",
        "subtitle": role,
        "level": rank,
        "detected_format": "cyberpunk_red_json",
        "sheet": {
            "roleOrClass": role,
            "ancestryOrOrigin": str(data.get("origin") or "Night City"),
            "level": rank,
            "hpCurrent": hp_cur,
            "hpMax": hp_max,
            "defenseLabel": "SP",
            "defenseValue": sp,
            "speedOrInitiative": f"MOVE {attrs[7]['value']}",
            "resources": [
                {"key": "humanity", "label": "Humanity", "current": hum_cur, "max": hum_max},
                {"key": "luck", "label": "Luck Pool", "current": luck_val, "max": luck_val},
            ],
            "attributes": attrs,
            "skills": skills,
            "attacks": attacks,
            "abilities": abilities,
            "equipment": ", ".join(str(g) for g in (data.get("gear") or [])),
            "notes": str(data.get("notes") or ""),
        },
    }


def _parse_shadowrun(data: dict) -> dict:
    ch = data.get("character") if isinstance(data.get("character"), dict) else data
    name = str(ch.get("name") or ch.get("alias") or "Street Runner")
    archetype = str(ch.get("archetype") or ch.get("role") or "Street Samurai")
    metatype = str(ch.get("metatype") or ch.get("origin") or "Human")
    karma = _safe_int(ch.get("karma") or ch.get("total_karma"), 0)

    raw_attrs = ch.get("attributes") if isinstance(ch.get("attributes"), dict) else {}
    attr_keys = [
        ("BOD", "Body", 4),
        ("AGI", "Agility", 5),
        ("REA", "Reaction", 5),
        ("STR", "Strength", 4),
        ("WIL", "Willpower", 4),
        ("LOG", "Logic", 3),
        ("INT", "Intuition", 4),
        ("CHA", "Charisma", 3),
        ("EDG", "Edge", 3),
    ]
    attrs = [
        {
            "key": k,
            "label": lbl,
            "value": _safe_int(raw_attrs.get(k) or raw_attrs.get(k.lower()) or raw_attrs.get(lbl.lower()), dflt),
        }
        for k, lbl, dflt in attr_keys
    ]
    bod = attrs[0]["value"]
    wil = attrs[4]["value"]
    rea = attrs[2]["value"]
    intu = attrs[6]["value"]
    edge = attrs[8]["value"]
    phys_max = 8 + math.ceil(bod / 2)
    stun_max = 8 + math.ceil(wil / 2)

    skills = []
    for idx, sk in enumerate(ch.get("skills") or []):
        if isinstance(sk, dict):
            skills.append({
                "id": f"sr-sk-{idx}",
                "name": str(sk.get("name") or "Pistols"),
                "attrKey": str(sk.get("attr") or sk.get("attribute") or "AGI").upper(),
                "value": _safe_int(sk.get("rating") or sk.get("value"), 4),
                "proficient": True,
            })

    attacks = []
    for idx, wp in enumerate(ch.get("weapons") or []):
        if isinstance(wp, dict):
            attacks.append({
                "id": f"sr-wp-{idx}",
                "name": str(wp.get("name") or "Ares Predator V"),
                "attackValue": _safe_int(wp.get("pool") or wp.get("dicePool"), 11),
                "damageFormula": str(wp.get("damage") or "8P"),
                "notes": str(wp.get("ap") or ""),
            })

    abilities = []
    for idx, cw in enumerate((ch.get("cyberware") or []) + (ch.get("spells") or [])):
        if isinstance(cw, dict):
            abilities.append({
                "id": f"sr-ab-{idx}",
                "name": str(cw.get("name") or "Augmentation"),
                "cost": str(cw.get("essence") or cw.get("drain") or ""),
                "description": str(cw.get("notes") or cw.get("description") or ""),
            })

    return {
        "name": name,
        "system": "Shadowrun",
        "subtitle": f"{metatype} {archetype}".strip(),
        "level": max(1, karma or 1),
        "detected_format": "shadowrun_json",
        "sheet": {
            "roleOrClass": archetype,
            "ancestryOrOrigin": metatype,
            "level": max(1, karma or 1),
            "hpCurrent": phys_max,
            "hpMax": phys_max,
            "defenseLabel": "REA+INT",
            "defenseValue": rea + intu,
            "speedOrInitiative": f"{rea + intu}+1d6",
            "resources": [
                {"key": "stun", "label": "Stun Track", "current": stun_max, "max": stun_max},
                {"key": "edge", "label": "Edge", "current": edge, "max": edge},
            ],
            "attributes": attrs,
            "skills": skills,
            "attacks": attacks,
            "abilities": abilities,
            "equipment": ", ".join(str(g) for g in (ch.get("gear") or [])),
            "notes": str(ch.get("notes") or ""),
        },
    }


def import_rpg_character(system: str, raw_json: str = "", pathbuilder_id: str = "") -> dict:
    """Parses external RPG character JSON (or Pathbuilder 2e ID) into a normalized GTS sheet."""
    data = None
    if pathbuilder_id and pathbuilder_id.strip():
        pb_id = pathbuilder_id.strip()
        res = requests.get(
            f"https://pathbuilder2e.com/json.php?id={pb_id}",
            headers=_HEADERS,
            timeout=6.0,
        )
        if res.status_code != 200:
            raise ValueError("Could not fetch character from Pathbuilder 2e.")
        data = res.json()
        if not data or not data.get("success", True):
            raise ValueError("Pathbuilder 2e returned an invalid or private character ID.")
        return _parse_pathbuilder(data)

    if not raw_json or not raw_json.strip():
        raise ValueError("Character JSON is required.")

    data = json.loads(raw_json)
    if not isinstance(data, dict):
        raise ValueError("Expected a JSON object.")

    # 1. Native GameTableSync RPG export round-trip
    if data.get("format") == "gametablesync_rpg" and isinstance(data.get("sheet"), dict):
        return {
            "name": str(data.get("name") or "Imported Character"),
            "system": str(data.get("system") or system),
            "subtitle": str(data.get("subtitle") or data["sheet"].get("roleOrClass") or ""),
            "level": _safe_int(data.get("level") or data["sheet"].get("level"), 1),
            "detected_format": "gametablesync_rpg",
            "sheet": data["sheet"],
        }

    # 2. Auto-detect by signature or active system
    if "build" in data or (system == "Pathfinder 2e" and "abilities" in data and "proficiencies" in data):
        return _parse_pathbuilder(data)
    if "Investigator" in data or (system == "Call of Cthulhu 7e" and "Characteristics" in data):
        return _parse_dholes_house(data)
    if "talents" in data and "attr" in data and isinstance(data.get("attr"), dict):
        return _parse_optolith(data)
    if "metatype" in data or (isinstance(data.get("character"), dict) and "metatype" in data["character"]):
        return _parse_shadowrun(data)
    if system == "Shadowrun":
        return _parse_shadowrun(data)
    if system == "DSA 5":
        return _parse_optolith(data)
    if system == "Call of Cthulhu 7e":
        return _parse_dholes_house(data)
    if system == "Cyberpunk RED":
        return _parse_cyberpunk(data)
    if system == "Pathfinder 2e":
        return _parse_pathbuilder(data)
    return _parse_dnd5e(data)
