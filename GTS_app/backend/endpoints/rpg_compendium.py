import requests

_HEADERS = {
    "User-Agent": "GameTableSync/1.0 (https://gametablesync.com)",
    "Accept": "application/json",
}

CURATED_RPG_COMPENDIUM: dict[str, list[dict]] = {
    "D&D 5e": [
        {
            "id": "5e-fireball", "system": "D&D 5e", "category": "spells",
            "name": "Fireball", "subtitle": "Level 3 Evocation • 1 Action • 150 ft",
            "cost": "Lv. 3 • 1 Action", "damage_formula": "8d6",
            "description": "Each creature in a 20-foot-radius sphere must make a Dexterity saving throw. A target takes 8d6 fire damage on a failed save, or half as much on a successful one.",
            "add_target": "ability",
        },
        {
            "id": "5e-shield", "system": "D&D 5e", "category": "spells",
            "name": "Shield", "subtitle": "Level 1 Abjuration • 1 Reaction",
            "cost": "Lv. 1 • Reaction",
            "description": "Until the start of your next turn, you have a +5 bonus to AC, including against the triggering attack, and you take no damage from magic missile.",
            "add_target": "ability",
        },
        {
            "id": "5e-healing-word", "system": "D&D 5e", "category": "spells",
            "name": "Healing Word", "subtitle": "Level 1 Evocation • 1 Bonus Action • 60 ft",
            "cost": "Lv. 1 • Bonus", "damage_formula": "1d4+3",
            "description": "A creature of your choice that you can see within range regains hit points equal to 1d4 + your spellcasting ability modifier.",
            "add_target": "ability",
        },
        {
            "id": "5e-greatsword", "system": "D&D 5e", "category": "weapons",
            "name": "Greatsword", "subtitle": "Martial Melee • Heavy, Two-Handed",
            "cost": "50 gp", "damage_formula": "2d6+3", "default_value": 5,
            "description": "Heavy, Two-Handed slashing weapon (2d6 slashing).",
            "add_target": "attack",
        },
        {
            "id": "5e-rapier", "system": "D&D 5e", "category": "weapons",
            "name": "Rapier", "subtitle": "Martial Melee • Finesse",
            "cost": "25 gp", "damage_formula": "1d8+3", "default_value": 5,
            "description": "Finesse piercing weapon (1d8 piercing).",
            "add_target": "attack",
        },
    ],
    "Pathfinder 2e": [
        {
            "id": "pf2e-electric-arc", "system": "Pathfinder 2e", "category": "spells",
            "name": "Electric Arc", "subtitle": "Cantrip 1 • 2 Actions • 30 ft",
            "cost": "Cantrip • 2 Actions", "damage_formula": "2d4",
            "description": "An arc of lightning leaps from one target to another (up to 2 creatures). Basic Reflex save vs. 2d4 electricity damage (heightens +1d4 per rank).",
            "add_target": "ability",
        },
        {
            "id": "pf2e-heal", "system": "Pathfinder 2e", "category": "spells",
            "name": "Heal", "subtitle": "Rank 1 • 1–3 Actions",
            "cost": "Rank 1 • 1–3 Actions", "damage_formula": "1d8+8",
            "description": "Channel vital energy to heal the living or damage undead. 1 Action: 1d8 touch; 2 Actions: 1d8+8 at 30 ft; 3 Actions: 1d8 30-ft emanation.",
            "add_target": "ability",
        },
        {
            "id": "pf2e-fear", "system": "Pathfinder 2e", "category": "spells",
            "name": "Fear", "subtitle": "Rank 1 • 2 Actions • 30 ft",
            "cost": "Rank 1 • 2 Actions",
            "description": "Plant fear in a target (Will save): Success Frightened 1; Failure Frightened 2; Critical Failure Frightened 3 and Fleeing 1 round.",
            "add_target": "ability",
        },
        {
            "id": "pf2e-fireball", "system": "Pathfinder 2e", "category": "spells",
            "name": "Fireball", "subtitle": "Rank 3 • 2 Actions • 500 ft",
            "cost": "Rank 3 • 2 Actions", "damage_formula": "6d6",
            "description": "A roaring blast of fire detonates in a 20-foot burst dealing 6d6 fire damage (Basic Reflex save).",
            "add_target": "ability",
        },
        {
            "id": "pf2e-sudden-charge", "system": "Pathfinder 2e", "category": "abilities",
            "name": "Sudden Charge", "subtitle": "Fighter / Barbarian Feat 1 • 2 Actions",
            "cost": "2 Actions",
            "description": "Stride twice. If you end your movement within melee reach of at least one enemy, you can make a melee Strike against that enemy.",
            "add_target": "ability",
        },
        {
            "id": "pf2e-battle-medicine", "system": "Pathfinder 2e", "category": "abilities",
            "name": "Battle Medicine", "subtitle": "Skill Feat 1 (Medicine) • 1 Action",
            "cost": "1 Action",
            "description": "Attempt a Medicine check (DC 15/20/30/40) to restore 2d8+ HP to an adjacent ally in combat (immune for 1 day).",
            "add_target": "ability",
        },
        {
            "id": "pf2e-reactive-strike", "system": "Pathfinder 2e", "category": "abilities",
            "name": "Reactive Strike", "subtitle": "Reaction • Trigger: Manipulate / Move / Ranged",
            "cost": "Reaction",
            "description": "Make a melee Strike against the triggering creature. On a critical hit, disrupt a manipulate action.",
            "add_target": "ability",
        },
        {
            "id": "pf2e-longsword", "system": "Pathfinder 2e", "category": "weapons",
            "name": "Longsword", "subtitle": "Martial Melee • Versatile P",
            "cost": "1 gp", "damage_formula": "1d8+4", "default_value": 9,
            "description": "1d8 slashing (Versatile Piercing), 1 Bulk.",
            "add_target": "attack",
        },
        {
            "id": "pf2e-greatsword", "system": "Pathfinder 2e", "category": "weapons",
            "name": "Greatsword", "subtitle": "Martial Melee • Versatile P",
            "cost": "2 gp", "damage_formula": "1d12+4", "default_value": 9,
            "description": "1d12 slashing (Versatile Piercing), 2 Hands, 2 Bulk.",
            "add_target": "attack",
        },
        {
            "id": "pf2e-healing-potion", "system": "Pathfinder 2e", "category": "items",
            "name": "Healing Potion (Minor)", "subtitle": "Consumable • Item 1",
            "cost": "4 gp",
            "description": "Interact (1 Action) to drink and regain 1d8 Hit Points.",
            "add_target": "equipment",
        },
    ],
    "DSA 5": [
        {
            "id": "dsa-ignifaxius", "system": "DSA 5", "category": "spells",
            "name": "Ignifaxius", "subtitle": "Zauberspruch (MU/KL/CH) • 8 AsP • 16 Schritt",
            "cost": "8 AsP • 2 Aktionen", "damage_formula": "2d6+4",
            "description": "Feuerstrahl aus den Händen: 2W6 + (QS×2) TP, entzündet brennbare Ziele bei 1–3 auf W6.",
            "add_target": "ability",
        },
        {
            "id": "dsa-balsam", "system": "DSA 5", "category": "spells",
            "name": "Balsam Salabunde", "subtitle": "Zauberspruch (KL/IN/FF) • min. 4 AsP",
            "cost": "Var. AsP • 16 Aktionen",
            "description": "Heilt einen berührten Verletzten in Höhe der eingesetzten AsP (bis max. QS×3 oder FW).",
            "add_target": "ability",
        },
        {
            "id": "dsa-armatrutz", "system": "DSA 5", "category": "spells",
            "name": "Armatrutz", "subtitle": "Zauberspruch (KL/IN/FF) • 4/8/16 AsP",
            "cost": "4–16 AsP • 1 Aktion",
            "description": "Verleiht zusätzlichen magischen Rüstungsschutz (+1 / +2 / +3 RS) für QS×3 Minuten.",
            "add_target": "ability",
        },
        {
            "id": "dsa-fulminictus", "system": "DSA 5", "category": "spells",
            "name": "Fulminictus", "subtitle": "Zauberspruch (KL/IN/KO) • 8 AsP • 8 Schritt",
            "cost": "8 AsP • 1 Aktion", "damage_formula": "2d6+4",
            "description": "Unsichtbare Kraftwelle verursacht 2W6 + (QS×2) SP (ignoriert RS!).",
            "add_target": "ability",
        },
        {
            "id": "dsa-klettern", "system": "DSA 5", "category": "skills",
            "name": "Klettern", "subtitle": "Körpertalent • Probe: MU / GE / KK",
            "attr_key": "MU,GE,KK", "default_value": 4,
            "description": "Erklimmen von Wänden, Bäumen und Felswänden.",
            "add_target": "skill",
        },
        {
            "id": "dsa-selbstbeherrschung", "system": "DSA 5", "category": "skills",
            "name": "Selbstbeherrschung", "subtitle": "Körpertalent • Probe: MU / MU / KO",
            "attr_key": "MU,MU,KO", "default_value": 5,
            "description": "Widerstehen von Schmerz, Folter, Furcht und Bewusstlosigkeit.",
            "add_target": "skill",
        },
        {
            "id": "dsa-willenskraft", "system": "DSA 5", "category": "skills",
            "name": "Willenskraft", "subtitle": "Gesellschaftstalent • Probe: MU / IN / CH",
            "attr_key": "MU,IN,CH", "default_value": 5,
            "description": "Abwehr geistiger Beeinflussung, Einschüchterung und Verführung.",
            "add_target": "skill",
        },
        {
            "id": "dsa-faehrtensuchen", "system": "DSA 5", "category": "skills",
            "name": "Fährtensuchen", "subtitle": "Naturtalent • Probe: MU / IN / GE",
            "attr_key": "MU,IN,GE", "default_value": 4,
            "description": "Aufspüren und Verfolgen von Spuren in der Wildnis.",
            "add_target": "skill",
        },
        {
            "id": "dsa-zweihaender", "system": "DSA 5", "category": "weapons",
            "name": "Zweihänder", "subtitle": "Zweihandschwerter • 2W6+4 TP • Lang",
            "cost": "360 Silbertaler", "damage_formula": "2d6+4", "default_value": 13,
            "description": "Schweres Zweihandschwert (AT 0 / PA -3, L+S KK 14).",
            "add_target": "attack",
        },
        {
            "id": "dsa-kurzbogen", "system": "DSA 5", "category": "weapons",
            "name": "Kurzbogen", "subtitle": "Bögen • 1W6+4 TP • 10/50/80 Schritt",
            "cost": "45 Silbertaler", "damage_formula": "1d6+4", "default_value": 12,
            "description": "Schneller Bogen (Ladezeit 1 Aktion).",
            "add_target": "attack",
        },
        {
            "id": "dsa-heiltrank", "system": "DSA 5", "category": "items",
            "name": "Heiltrank (QS 3)", "subtitle": "Elixier • Stellt 1W6+4 LeP wieder her",
            "cost": "35 Silbertaler",
            "description": "Klassisches aventurisches Heilelixier.",
            "add_target": "equipment",
        },
    ],
    "Call of Cthulhu 7e": [
        {
            "id": "coc-spot-hidden", "system": "Call of Cthulhu 7e", "category": "skills",
            "name": "Spot Hidden", "subtitle": "Base 25% • Perception & Clues",
            "attr_key": "%", "default_value": 25,
            "description": "Notice secret doors, hidden compartments, clues, and ambushes.",
            "add_target": "skill",
        },
        {
            "id": "coc-library-use", "system": "Call of Cthulhu 7e", "category": "skills",
            "name": "Library Use", "subtitle": "Base 20% • Research & Archives",
            "attr_key": "%", "default_value": 20,
            "description": "Locate specific facts, newspaper clippings, or Mythos tomes in libraries.",
            "add_target": "skill",
        },
        {
            "id": "coc-listen", "system": "Call of Cthulhu 7e", "category": "skills",
            "name": "Listen", "subtitle": "Base 20% • Hearing",
            "attr_key": "%", "default_value": 20,
            "description": "Overhear whispered conversations or creatures lurking in the dark.",
            "add_target": "skill",
        },
        {
            "id": "coc-first-aid", "system": "Call of Cthulhu 7e", "category": "skills",
            "name": "First Aid", "subtitle": "Base 30% • Emergency Treatment",
            "attr_key": "%", "default_value": 30,
            "description": "Stabilize a dying investigator and restore 1 HP (or 1d3 with Medicine).",
            "add_target": "skill",
        },
        {
            "id": "coc-mythos", "system": "Call of Cthulhu 7e", "category": "skills",
            "name": "Cthulhu Mythos", "subtitle": "Base 0% • Forbidden Knowledge",
            "attr_key": "%", "default_value": 5,
            "description": "Understanding of cosmic horrors; reduces maximum Sanity (99 − Mythos).",
            "add_target": "skill",
        },
        {
            "id": "coc-shotgun", "system": "Call of Cthulhu 7e", "category": "weapons",
            "name": "12-Gauge Shotgun (2B)", "subtitle": "Firearms (Rifle/Shotgun) • 4d6/2d6/1d6",
            "cost": "$40 (1920s)", "damage_formula": "4d6", "default_value": 45,
            "description": "Range 10/20/50 yd • 2 Shots • Devastating at close range.",
            "add_target": "attack",
        },
        {
            "id": "coc-45-auto", "system": "Call of Cthulhu 7e", "category": "weapons",
            "name": ".45 Automatic", "subtitle": "Firearms (Handgun) • 1d10+2",
            "cost": "$40 (1920s)", "damage_formula": "1d10+2", "default_value": 50,
            "description": "Range 15 yd • 7 Shots • Malfunction 00.",
            "add_target": "attack",
        },
        {
            "id": "coc-lantern", "system": "Call of Cthulhu 7e", "category": "items",
            "name": "Electric Flashlight & Spare Batteries", "subtitle": "1920s Investigation Gear",
            "cost": "$3",
            "description": "Essential light source for basements, crypts, and Arkham alleys.",
            "add_target": "equipment",
        },
    ],
    "Cyberpunk RED": [
        {
            "id": "cp-assault-rifle", "system": "Cyberpunk RED", "category": "weapons",
            "name": "Assault Rifle", "subtitle": "Shoulder Arms • 5d6 • ROF 1 • 25 Mag",
            "cost": "500 eb", "damage_formula": "5d6", "default_value": 13,
            "description": "Autofire (4), Suppressive Fire capable. Ideal at 26–100m.",
            "add_target": "attack",
        },
        {
            "id": "cp-very-heavy-pistol", "system": "Cyberpunk RED", "category": "weapons",
            "name": "Very Heavy Pistol", "subtitle": "Handgun • 4d6 • ROF 1 • 8 Mag",
            "cost": "100 eb", "damage_formula": "4d6", "default_value": 14,
            "description": "High stopping power sidearm (cannot be concealed).",
            "add_target": "attack",
        },
        {
            "id": "cp-sandevistan", "system": "Cyberpunk RED", "category": "abilities",
            "name": "Sandevistan", "subtitle": "Neuralware Speedware • 7 (2d6) HL",
            "cost": "500 eb • Action",
            "description": "+3 to Initiative for 1 minute when activated (1 hour cooldown). Requires Neural Link.",
            "add_target": "ability",
        },
        {
            "id": "cp-kerenzikov", "system": "Cyberpunk RED", "category": "abilities",
            "name": "Kerenzikov", "subtitle": "Neuralware Speedware • 14 (4d6) HL",
            "cost": "500 eb • Passive",
            "description": "Permanent +2 bonus to Initiative. Requires Neural Link.",
            "add_target": "ability",
        },
        {
            "id": "cp-subdermal", "system": "Cyberpunk RED", "category": "abilities",
            "name": "Subdermal Armor", "subtitle": "Cyberware • SP 11 Body & Head • 14 HL",
            "cost": "1000 eb • Passive",
            "description": "Built-in SP 11 armor that repairs 1 SP per day.",
            "add_target": "ability",
        },
        {
            "id": "cp-brawling", "system": "Cyberpunk RED", "category": "skills",
            "name": "Brawling", "subtitle": "DEX Skill • Unarmed & Grappling",
            "attr_key": "DEX", "default_value": 5,
            "description": "Unarmed strikes, grabs, chokes, and resisting grapples.",
            "add_target": "skill",
        },
        {
            "id": "cp-cybertech", "system": "Cyberpunk RED", "category": "skills",
            "name": "Cybertech", "subtitle": "TECH Skill • Cyberware Repair & ID",
            "attr_key": "TECH", "default_value": 5,
            "description": "Identify, repair, and disable cyberware implants.",
            "add_target": "skill",
        },
        {
            "id": "cp-agent", "system": "Cyberpunk RED", "category": "items",
            "name": "Agent (AI Smartphone)", "subtitle": "Gear • +2 Library Search / Wardrobe",
            "cost": "100 eb",
            "description": "Self-adaptive personal AI handset standard in Night City.",
            "add_target": "equipment",
        },
    ],
    "Shadowrun": [
        {
            "id": "sr-manabolt", "system": "Shadowrun", "category": "spells",
            "name": "Manabolt", "subtitle": "Combat Spell • Direct Mana • LOS",
            "cost": "Drain F-3", "damage_formula": "1d6",
            "description": "Channels raw mana directly into a living target's aura, bypassing physical armor (Spellcasting + Magic vs. Willpower).",
            "add_target": "ability",
        },
        {
            "id": "sr-improved-invisibility", "system": "Shadowrun", "category": "spells",
            "name": "Improved Invisibility", "subtitle": "Illusion Spell • Physical • Sustained",
            "cost": "Drain F-1",
            "description": "Warps light and technological sensors (cameras, drones) around the subject.",
            "add_target": "ability",
        },
        {
            "id": "sr-wired-reflexes", "system": "Shadowrun", "category": "abilities",
            "name": "Wired Reflexes (Rating 2)", "subtitle": "Cyberware • +2 Reaction, +2d6 Initiative • 3.0 Essence",
            "cost": "149,000 ¥ • 3.0 Ess",
            "description": "Neural boosters that drastically accelerate reaction speed and initiative dice in combat.",
            "add_target": "ability",
        },
        {
            "id": "sr-smartlink", "system": "Shadowrun", "category": "abilities",
            "name": "Smartlink", "subtitle": "Cybereye / Retinal Implant • +2 Dice Pool • 0.2 Essence",
            "cost": "4,000 ¥ • 0.2 Ess",
            "description": "Projects real-time ballistic trajectories, ammo counts, and weapon diagnostics into vision (+2 dice with smartgun).",
            "add_target": "ability",
        },
        {
            "id": "sr-ares-predator", "system": "Shadowrun", "category": "weapons",
            "name": "Ares Predator V", "subtitle": "Heavy Pistol • Smartgun Integrated • AP -1",
            "cost": "725 ¥", "damage_formula": "2d6+4", "default_value": 12,
            "description": "The iconic Sixth World heavy pistol with built-in smartgun system (8P, AP -1, SA, 15(c)).",
            "add_target": "attack",
        },
        {
            "id": "sr-katana", "system": "Shadowrun", "category": "weapons",
            "name": "Monofilament Katana", "subtitle": "Blade • Reach 1 • AP -3",
            "cost": "1,000 ¥", "damage_formula": "2d6+3", "default_value": 11,
            "description": "Razor-edged street samurai blade with superior armor penetration.",
            "add_target": "attack",
        },
        {
            "id": "sr-hacking", "system": "Shadowrun", "category": "skills",
            "name": "Hacking", "subtitle": "LOG Skill • Matrix Intrusion & Brute Force",
            "attr_key": "LOG", "default_value": 6,
            "description": "Exploit Matrix hosts, place marks on icons, and crack IC defenses.",
            "add_target": "skill",
        },
        {
            "id": "sr-sneaking", "system": "Shadowrun", "category": "skills",
            "name": "Sneaking", "subtitle": "AGI Skill • Physical Infiltration",
            "attr_key": "AGI", "default_value": 5,
            "description": "Move unseen past corporate security patrols, drones, and sensors.",
            "add_target": "skill",
        },
        {
            "id": "sr-cyberdeck", "system": "Shadowrun", "category": "items",
            "name": "Renraku Tsurugi Cyberdeck", "subtitle": "Device Rating 3 • Array 6/5/5/3",
            "cost": "214,125 ¥",
            "description": "Reliable corporate-grade cyberdeck favored by professional deckers.",
            "add_target": "equipment",
        },
    ],
}


def search_rpg_compendium(
    system: str,
    category: str = "all",
    query: str = "",
    limit: int = 24,
) -> tuple[list[dict], str]:
    """Queries Open5e live SRD for D&D 5e and curated SRD reference tables for all 5 RPG systems."""
    q = (query or "").strip()
    cat = (category or "all").strip().lower()

    if system == "D&D 5e":
        endpoint_map = {
            "spells": "spells",
            "weapons": "weapons",
            "abilities": "feats",
            "items": "magicitems",
            "monsters": "monsters",
        }
        ep = endpoint_map.get(cat, "spells")
        try:
            params: dict[str, str | int] = {"limit": min(30, limit)}
            if q:
                params["search"] = q
            res = requests.get(
                f"https://api.open5e.com/v1/{ep}/",
                params=params,
                headers=_HEADERS,
                timeout=4.0,
            )
            if res.status_code == 200:
                items = res.json().get("results") or []
                out = []
                for idx, it in enumerate(items[:limit]):
                    slug = str(it.get("slug") or f"open5e-{ep}-{idx}")
                    if ep == "spells":
                        out.append({
                            "id": slug,
                            "system": "D&D 5e",
                            "category": "spells",
                            "name": it.get("name", ""),
                            "subtitle": f"{it.get('level', '')} {it.get('school', '')} • {it.get('casting_time', '')} • {it.get('range', '')}".strip(" •"),
                            "cost": f"{it.get('level', '')} • {it.get('casting_time', '')}".strip(" •"),
                            "description": (it.get("desc") or "")[:500],
                            "add_target": "ability",
                        })
                    elif ep == "weapons":
                        out.append({
                            "id": slug,
                            "system": "D&D 5e",
                            "category": "weapons",
                            "name": it.get("name", ""),
                            "subtitle": f"{it.get('category', '')} • {it.get('damage_dice', '')} {it.get('damage_type', '')}".strip(" •"),
                            "cost": it.get("cost") or "",
                            "damage_formula": it.get("damage_dice") or "1d6",
                            "default_value": 5,
                            "description": ", ".join(it.get("properties") or []),
                            "add_target": "attack",
                        })
                    elif ep == "magicitems":
                        out.append({
                            "id": slug,
                            "system": "D&D 5e",
                            "category": "items",
                            "name": it.get("name", ""),
                            "subtitle": f"{it.get('type', '')} • {it.get('rarity', '')}".strip(" •"),
                            "cost": it.get("rarity") or "",
                            "description": (it.get("desc") or "")[:400],
                            "add_target": "equipment",
                        })
                    elif ep == "monsters":
                        out.append({
                            "id": slug,
                            "system": "D&D 5e",
                            "category": "monsters",
                            "name": it.get("name", ""),
                            "subtitle": f"CR {it.get('challenge_rating', '?')} • AC {it.get('armor_class', '?')} • HP {it.get('hit_points', '?')} • {it.get('size', '')} {it.get('type', '')}",
                            "cost": f"CR {it.get('challenge_rating', '?')}",
                            "description": f"STR {it.get('strength')} DEX {it.get('dexterity')} CON {it.get('constitution')} INT {it.get('intelligence')} WIS {it.get('wisdom')} CHA {it.get('charisma')}",
                            "add_target": "reference",
                        })
                    else:
                        out.append({
                            "id": slug,
                            "system": "D&D 5e",
                            "category": "abilities",
                            "name": it.get("name", ""),
                            "subtitle": it.get("prerequisite") or "Feat / Feature",
                            "cost": "Feat",
                            "description": (it.get("desc") or "")[:450],
                            "add_target": "ability",
                        })
                if out:
                    return out, "live"
        except Exception:
            pass

    pool = CURATED_RPG_COMPENDIUM.get(system) or CURATED_RPG_COMPENDIUM["D&D 5e"]
    filtered = list(pool)
    if cat and cat != "all":
        filtered = [c for c in filtered if c.get("category") == cat]
    if q:
        ql = q.lower()
        filtered = [
            c for c in filtered
            if ql in c.get("name", "").lower()
            or ql in c.get("subtitle", "").lower()
            or ql in c.get("description", "").lower()
        ]
    return filtered[:limit], "srd"
