import base64
import json
import re
import struct
import urllib.parse
from collections import OrderedDict
from concurrent.futures import ThreadPoolExecutor

import requests

from .tcg_catalog_data import (
    _fetch_pkmn_detail,
    _get_fab_cards,
    _get_optcg_cards,
    _normalize_fab_card,
    _normalize_lorcana_card,
    _normalize_mtg_card,
    _normalize_optcg_card,
    _normalize_pkmn_card,
    _normalize_swu_card,
    _normalize_ygo_card,
)

_HEADERS = {
    "User-Agent": "GameTableSync/1.0 (https://gametablesync.com)",
    "Accept": "application/json",
}

_LORCANA_NAME_CACHE: dict[str, dict] = {}
_SWU_CARD_CACHE: dict[str, dict] = {}
_PKMN_SET_MAP_CACHE: dict[str, str] = {}


def _merge_entries(items: list[tuple[dict, str, int]]) -> list[dict]:
    """Merges duplicate (card_id, zone) rows while preserving order."""
    merged: OrderedDict[tuple[str, str], dict] = OrderedDict()
    for card, zone, qty in items:
        if qty <= 0:
            continue
        key = (str(card["id"]), zone)
        if key in merged:
            merged[key]["quantity"] += qty
        else:
            merged[key] = {"card": card, "zone": zone, "quantity": qty}
    return list(merged.values())


# ---------------------------------------------------------------------------
# 1. Yu-Gi-Oh! (.ydk, ydke://, plain text)
# ---------------------------------------------------------------------------
def _decode_ydke_section(b64_part: str) -> list[int]:
    if not b64_part:
        return []
    pad = "=" * ((4 - len(b64_part) % 4) % 4)
    raw = base64.b64decode(b64_part + pad)
    count = len(raw) // 4
    if count == 0:
        return []
    return list(struct.unpack(f"<{count}I", raw[: count * 4]))


def _import_ygo(raw_text: str) -> dict:
    text = raw_text.strip()
    id_counts: list[tuple[str, str, int]] = []  # (passcode_str, zone, qty)
    name_requests: list[tuple[str, str, int]] = []  # (name, zone, qty)
    unmatched: list[str] = []
    detected = "ydk"

    if text.lower().startswith("ydke://"):
        detected = "ydke"
        payload = text[7:].strip()
        parts = payload.split("!")
        zone_names = ["main", "extra", "side"]
        for idx, zname in enumerate(zone_names):
            if idx < len(parts) and parts[idx]:
                try:
                    ids = _decode_ydke_section(parts[idx])
                    for cid in ids:
                        id_counts.append((str(cid), zname, 1))
                except Exception:
                    unmatched.append(f"Invalid ydke section: {zname}")
    else:
        current_zone = "main"
        for raw_line in text.splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#created") or line == "%!":
                continue
            low = line.lower()
            if low in ("#main", "main", "main deck", "main:"):
                current_zone = "main"
                continue
            if low in ("#extra", "extra", "extra deck", "extra:"):
                current_zone = "extra"
                continue
            if low in ("#side", "!side", "side", "side deck", "sideboard", "side:"):
                current_zone = "side"
                continue

            if line.isdigit():
                id_counts.append((line, current_zone, 1))
                continue

            # Plain text fallback: "3x Blue-Eyes White Dragon" or "3 Blue-Eyes White Dragon"
            m = re.match(r"^(\d+)\s*[xX]?\s+(.+)$", line)
            if m:
                detected = "text"
                qty = int(m.group(1))
                cname = m.group(2).strip()
                if cname.isdigit():
                    id_counts.append((cname, current_zone, qty))
                else:
                    name_requests.append((cname, current_zone, qty))
            else:
                unmatched.append(line)

    resolved: list[tuple[dict, str, int]] = []

    if id_counts:
        unique_ids = list(OrderedDict.fromkeys(cid for cid, _, _ in id_counts))
        id_map: dict[str, dict] = {}
        # YGOPRODeck supports comma-separated batch id lookups
        for i in range(0, len(unique_ids), 60):
            chunk = unique_ids[i : i + 60]
            try:
                res = requests.get(
                    "https://db.ygoprodeck.com/api/v7/cardinfo.php",
                    params={"id": ",".join(chunk)},
                    headers=_HEADERS,
                    timeout=6.0,
                )
                if res.status_code == 200:
                    for c in res.json().get("data") or []:
                        norm = _normalize_ygo_card(c)
                        id_map[str(c.get("id"))] = norm
                        # Also map alternate art IDs from card_images
                        for img in c.get("card_images") or []:
                            if img.get("id") is not None:
                                id_map[str(img["id"])] = norm
            except Exception:
                pass

        for cid, zone, qty in id_counts:
            card = id_map.get(cid)
            if card:
                resolved.append((card, zone, qty))
            else:
                unmatched.append(f"ID {cid}")

    if name_requests:
        unique_names = list(OrderedDict.fromkeys(nm for nm, _, _ in name_requests))
        name_map: dict[str, dict] = {}
        try:
            res = requests.get(
                "https://db.ygoprodeck.com/api/v7/cardinfo.php",
                params={"name": "|".join(unique_names[:50])},
                headers=_HEADERS,
                timeout=6.0,
            )
            if res.status_code == 200:
                for c in res.json().get("data") or []:
                    norm = _normalize_ygo_card(c)
                    name_map[norm["name"].lower()] = norm
        except Exception:
            pass

        for cname, zone, qty in name_requests:
            card = name_map.get(cname.lower())
            if card:
                target_zone = zone
                if target_zone == "main" and card.get("deck_zone_hint") == "extra":
                    target_zone = "extra"
                resolved.append((card, target_zone, qty))
            else:
                unmatched.append(cname)

    return {
        "system": "Yu-Gi-Oh!",
        "detected_format": detected,
        "entries": _merge_entries(resolved),
        "unmatched": list(OrderedDict.fromkeys(unmatched)),
    }


# ---------------------------------------------------------------------------
# 2. Magic: The Gathering (Moxfield / Archidekt / MTGA / MTGO .txt/.dec)
# ---------------------------------------------------------------------------
def _import_mtg(raw_text: str) -> dict:
    current_zone = "main"
    parsed: list[tuple[str, str | None, str | None, str, int]] = []  # (name, set, num, zone, qty)
    unmatched: list[str] = []

    for raw_line in raw_text.splitlines():
        line = raw_line.strip()
        if not line:
            continue
        low = line.lower().lstrip("/").strip()
        if low in ("commander", "commander:", "command zone"):
            current_zone = "commander"
            continue
        if low in ("deck", "deck:", "main", "mainboard", "main deck", "mainboard:"):
            current_zone = "main"
            continue
        if low in ("sideboard", "sideboard:", "side", "side deck", "maybeboard"):
            current_zone = "side"
            continue
        if line.startswith("//"):
            continue

        zone_override = current_zone
        if line.upper().startswith("SB:"):
            zone_override = "side"
            line = line[3:].strip()

        # Strip Moxfield foil/etch markers & Archidekt [Category] tags
        line = re.sub(r"\s*\*[^*]+\*\s*", " ", line)
        line = re.sub(r"\s*\[[^\]]+\]\s*", " ", line).strip()

        m = re.match(r"^(\d+)\s*[xX]?\s+(.+)$", line)
        if not m:
            unmatched.append(raw_line.strip())
            continue

        qty = int(m.group(1))
        rest = m.group(2).strip()

        # Extract optional "(SET) 123"
        set_code = None
        collector_num = None
        m_set = re.match(r"^(.+?)\s+\(([A-Za-z0-9]{2,6})\)(?:\s+([A-Za-z0-9★\-]+))?$", rest)
        if m_set:
            card_name = m_set.group(1).strip()
            set_code = m_set.group(2).lower()
            collector_num = m_set.group(3)
        else:
            card_name = rest

        parsed.append((card_name, set_code, collector_num, zone_override, qty))

    # Resolve via Scryfall POST /cards/collection (chunks of 75)
    by_name: dict[str, dict] = {}
    unique_identifiers: list[dict] = []
    seen_keys: set[str] = set()
    for card_name, set_code, collector_num, _, _ in parsed:
        k = card_name.lower()
        if k in seen_keys:
            continue
        seen_keys.add(k)
        if set_code and collector_num:
            unique_identifiers.append({"set": set_code, "collector_number": collector_num})
        else:
            unique_identifiers.append({"name": card_name})

    fallback_names: list[str] = []
    for i in range(0, len(unique_identifiers), 75):
        chunk = unique_identifiers[i : i + 75]
        try:
            res = requests.post(
                "https://api.scryfall.com/cards/collection",
                json={"identifiers": chunk},
                headers=_HEADERS,
                timeout=6.0,
            )
            if res.status_code == 200:
                payload = res.json()
                for c in payload.get("data") or []:
                    norm = _normalize_mtg_card(c)
                    by_name[norm["name"].lower()] = norm
                    # Also index front face name for double-faced cards
                    if "//" in norm["name"]:
                        by_name[norm["name"].split("//")[0].strip().lower()] = norm
                for nf in payload.get("not_found") or []:
                    if nf.get("set") and nf.get("collector_number"):
                        # Remember set+num misses so we can retry by name
                        for cname, sc, cn, _, _ in parsed:
                            if sc == nf.get("set") and cn == nf.get("collector_number"):
                                fallback_names.append(cname)
        except Exception:
            pass

    if fallback_names:
        retry_ids = [{"name": n} for n in OrderedDict.fromkeys(fallback_names)]
        for i in range(0, len(retry_ids), 75):
            try:
                res = requests.post(
                    "https://api.scryfall.com/cards/collection",
                    json={"identifiers": retry_ids[i : i + 75]},
                    headers=_HEADERS,
                    timeout=6.0,
                )
                if res.status_code == 200:
                    for c in res.json().get("data") or []:
                        norm = _normalize_mtg_card(c)
                        by_name[norm["name"].lower()] = norm
                        if "//" in norm["name"]:
                            by_name[norm["name"].split("//")[0].strip().lower()] = norm
            except Exception:
                pass

    resolved: list[tuple[dict, str, int]] = []
    for card_name, _, _, zone, qty in parsed:
        key = card_name.lower()
        card = by_name.get(key) or by_name.get(key.split("//")[0].strip())
        if card:
            resolved.append((card, zone, qty))
        else:
            unmatched.append(card_name)

    return {
        "system": "Magic: The Gathering",
        "detected_format": "mtga_text",
        "entries": _merge_entries(resolved),
        "unmatched": list(OrderedDict.fromkeys(unmatched)),
    }


# ---------------------------------------------------------------------------
# 3. Pokémon TCG (PTCGL / Limitless / RK9 text)
# ---------------------------------------------------------------------------
def _get_pkmn_set_map() -> dict[str, str]:
    if _PKMN_SET_MAP_CACHE:
        return _PKMN_SET_MAP_CACHE
    try:
        res = requests.get("https://api.tcgdex.net/v2/en/sets", headers=_HEADERS, timeout=5.0)
        if res.status_code == 200 and isinstance(res.json(), list):
            for s in res.json():
                sid = s.get("id")
                if not sid:
                    continue
                _PKMN_SET_MAP_CACHE[sid.upper()] = sid
                abbr = (s.get("abbreviation") or {}).get("official") if isinstance(s.get("abbreviation"), dict) else None
                if abbr:
                    _PKMN_SET_MAP_CACHE[abbr.upper()] = sid
    except Exception:
        pass
    # Common Scarlet & Violet / Sword & Shield PTCGL codes fallback
    defaults = {
        "SVI": "sv01", "PAL": "sv02", "OBF": "sv03", "MEW": "sv03.5", "PAR": "sv04",
        "PAF": "sv04.5", "TEF": "sv05", "TWM": "sv06", "SFA": "sv06.5", "SCR": "sv07",
        "SSP": "sv08", "PRE": "sv08.5", "SVE": "sve", "SIT": "swsh12", "CRZ": "swsh12.5",
        "LOR": "swsh11", "ASR": "swsh10", "BRS": "swsh9",
    }
    for k, v in defaults.items():
        _PKMN_SET_MAP_CACHE.setdefault(k, v)
    return _PKMN_SET_MAP_CACHE


def _resolve_pkmn_line(item: tuple[str, str | None, str | None, int], set_map: dict[str, str]) -> tuple[dict | None, int, str]:
    cname, set_code, num, qty = item
    if set_code and num:
        tcgdex_set = set_map.get(set_code.upper())
        if tcgdex_set:
            candidates = [f"{tcgdex_set}-{num}", f"{tcgdex_set}-{num.zfill(3)}", f"{tcgdex_set}-{num.lstrip('0')}"]
            for cid in OrderedDict.fromkeys(candidates):
                detail = _fetch_pkmn_detail(cid, _HEADERS)
                if detail and detail.get("id"):
                    return _normalize_pkmn_card({"id": detail["id"], "name": detail.get("name", cname)}, detail), qty, cname

    # Fallback by card name
    try:
        res = requests.get(
            "https://api.tcgdex.net/v2/en/cards",
            params={"name": cname},
            headers=_HEADERS,
            timeout=4.0,
        )
        if res.status_code == 200 and isinstance(res.json(), list):
            hits = [c for c in res.json() if c.get("image")]
            exact = next((c for c in hits if c.get("name", "").lower() == cname.lower()), hits[0] if hits else None)
            if exact:
                detail = _fetch_pkmn_detail(str(exact["id"]), _HEADERS)
                return _normalize_pkmn_card(exact, detail), qty, cname
    except Exception:
        pass
    return None, qty, cname


def _import_pkmn(raw_text: str) -> dict:
    parsed: list[tuple[str, str | None, str | None, int]] = []
    unmatched: list[str] = []

    for raw_line in raw_text.splitlines():
        line = raw_line.strip()
        if not line:
            continue
        low = line.lower()
        if any(low.startswith(p) for p in ("pokémon:", "pokemon:", "trainer:", "energy:", "total cards:")):
            continue
        m = re.match(r"^(\d+)\s*[xX]?\s+(.+)$", line)
        if not m:
            continue
        qty = int(m.group(1))
        rest = m.group(2).strip()
        # Match "<Name> <SET> <NUM>" e.g. "Charizard ex OBF 125"
        m_code = re.match(r"^(.+?)\s+([A-Z0-9]{2,6})\s+([A-Za-z0-9\-]+)$", rest)
        if m_code:
            parsed.append((m_code.group(1).strip(), m_code.group(2), m_code.group(3), qty))
        else:
            parsed.append((rest, None, None, qty))

    set_map = _get_pkmn_set_map()
    resolved: list[tuple[dict, str, int]] = []
    with ThreadPoolExecutor(max_workers=8) as pool:
        results = list(pool.map(lambda it: _resolve_pkmn_line(it, set_map), parsed))

    for card, qty, orig_name in results:
        if card:
            resolved.append((card, "main", qty))
        else:
            unmatched.append(orig_name)

    return {
        "system": "Pokémon TCG",
        "detected_format": "ptcgl_text",
        "entries": _merge_entries(resolved),
        "unmatched": list(OrderedDict.fromkeys(unmatched)),
    }


# ---------------------------------------------------------------------------
# 4. One Piece Card Game (OPTCGSim 1xOP01-001 or JSON array)
# ---------------------------------------------------------------------------
def _import_optcg(raw_text: str) -> dict:
    raw_all = _get_optcg_cards(_HEADERS)
    by_code: dict[str, dict] = {}
    by_name: dict[str, dict] = {}
    for c in raw_all:
        norm = _normalize_optcg_card(c)
        code = str(c.get("card_set_id") or "").upper()
        if code and code not in by_code:
            by_code[code] = norm
        nm = norm["name"].lower()
        if nm and nm not in by_name:
            by_name[nm] = norm

    resolved: list[tuple[dict, str, int]] = []
    unmatched: list[str] = []
    text = raw_text.strip()
    detected = "optcgsim_text"

    # Support JSON array clipboard format: ["Exported from...", "OP01-001", ...]
    if text.startswith("["):
        try:
            arr = json.loads(text)
            if isinstance(arr, list):
                detected = "optcgsim_json"
                for item in arr:
                    s = str(item).strip().upper()
                    if re.match(r"^[A-Z]{1,4}\d{2}-\d{3}$", s):
                        card = by_code.get(s)
                        if card:
                            resolved.append((card, card.get("deck_zone_hint") or "main", 1))
                        else:
                            unmatched.append(s)
                return {
                    "system": "One Piece Card Game",
                    "detected_format": detected,
                    "entries": _merge_entries(resolved),
                    "unmatched": list(OrderedDict.fromkeys(unmatched)),
                }
        except Exception:
            pass

    for raw_line in text.splitlines():
        line = raw_line.strip()
        if not line or line.startswith("//") or line.startswith("#"):
            continue
        m_sim = re.match(r"^(\d+)\s*[xX]\s*([A-Za-z0-9\-]+)", line)
        if m_sim:
            qty = int(m_sim.group(1))
            code = m_sim.group(2).upper()
            card = by_code.get(code)
            if card:
                resolved.append((card, card.get("deck_zone_hint") or "main", qty))
            else:
                unmatched.append(code)
            continue

        m_txt = re.match(r"^(\d+)\s*[xX]?\s+(.+)$", line)
        if m_txt:
            qty = int(m_txt.group(1))
            rest = m_txt.group(2).strip()
            card = by_code.get(rest.upper()) or by_name.get(rest.lower())
            if card:
                resolved.append((card, card.get("deck_zone_hint") or "main", qty))
            else:
                unmatched.append(rest)
        else:
            unmatched.append(line)

    return {
        "system": "One Piece Card Game",
        "detected_format": detected,
        "entries": _merge_entries(resolved),
        "unmatched": list(OrderedDict.fromkeys(unmatched)),
    }


# ---------------------------------------------------------------------------
# 5. Disney Lorcana (Dreamborn.ink text: "4 Elsa - Spirit of Winter")
# ---------------------------------------------------------------------------
def _resolve_lorcana_line(item: tuple[str, int]) -> tuple[dict | None, int, str]:
    cname, qty = item
    key = cname.lower()
    if key in _LORCANA_NAME_CACHE:
        return _LORCANA_NAME_CACHE[key], qty, cname

    # Normalize "Elsa - Spirit of Winter" vs "Elsa — Spirit of Winter"
    base_name = re.split(r"\s+[-—]\s+", cname)[0].strip()
    version_part = re.split(r"\s+[-—]\s+", cname)[1].strip().lower() if re.search(r"\s+[-—]\s+", cname) else None
    try:
        res = requests.get(
            "https://api.lorcast.com/v0/cards/search",
            params={"q": base_name},
            headers=_HEADERS,
            timeout=4.0,
        )
        if res.status_code == 200:
            results = res.json().get("results") or []
            chosen = None
            for c in results:
                nm = (c.get("name") or "").lower()
                ver = (c.get("version") or "").lower()
                if version_part and nm == base_name.lower() and ver == version_part:
                    chosen = c
                    break
                if not version_part and nm == base_name.lower() and not ver:
                    chosen = c
                    break
            if not chosen and results:
                chosen = results[0]
            if chosen:
                norm = _normalize_lorcana_card(chosen)
                _LORCANA_NAME_CACHE[key] = norm
                return norm, qty, cname
    except Exception:
        pass
    return None, qty, cname


def _import_lorcana(raw_text: str) -> dict:
    parsed: list[tuple[str, int]] = []
    unmatched: list[str] = []
    for raw_line in raw_text.splitlines():
        line = raw_line.strip()
        if not line or line.startswith("//") or line.startswith("#"):
            continue
        m = re.match(r"^(\d+)\s*[xX]?\s+(.+)$", line)
        if m:
            parsed.append((m.group(2).strip(), int(m.group(1))))
        else:
            unmatched.append(line)

    resolved: list[tuple[dict, str, int]] = []
    with ThreadPoolExecutor(max_workers=6) as pool:
        results = list(pool.map(_resolve_lorcana_line, parsed))

    for card, qty, orig in results:
        if card:
            resolved.append((card, "main", qty))
        else:
            unmatched.append(orig)

    return {
        "system": "Lorcana",
        "detected_format": "dreamborn_text",
        "entries": _merge_entries(resolved),
        "unmatched": list(OrderedDict.fromkeys(unmatched)),
    }


# ---------------------------------------------------------------------------
# 6. Flesh and Blood (Fabrary text: "3 Command and Conquer (red)")
# ---------------------------------------------------------------------------
def _import_fab(raw_text: str) -> dict:
    raw_all = _get_fab_cards(_HEADERS)
    by_name_color: dict[tuple[str, str], dict] = {}
    by_name: dict[str, dict] = {}
    for c in raw_all:
        norm = _normalize_fab_card(c)
        nm = norm["name"].lower()
        col = (norm.get("colors") or [""])[0].lower()
        if (nm, col) not in by_name_color:
            by_name_color[(nm, col)] = norm
        if nm not in by_name:
            by_name[nm] = norm

    resolved: list[tuple[dict, str, int]] = []
    unmatched: list[str] = []
    for raw_line in raw_text.splitlines():
        line = raw_line.strip()
        if not line or line.startswith("//") or line.startswith("#"):
            continue
        low = line.lower()
        if low.startswith(("name:", "hero:", "format:", "arena cards", "deck cards", "class:")):
            if low.startswith("hero:"):
                hero_name = line.split(":", 1)[1].strip()
                card = by_name.get(hero_name.lower())
                if card:
                    resolved.append((card, "hero", 1))
                elif hero_name:
                    unmatched.append(hero_name)
            continue

        m = re.match(r"^(\d+)\s*[xX]?\s+(.+)$", line)
        if not m:
            continue
        qty = int(m.group(1))
        rest = m.group(2).strip()

        color = ""
        m_col = re.match(r"^(.+?)\s*\((red|yellow|blue)\)$", rest, re.IGNORECASE)
        if m_col:
            cname = m_col.group(1).strip()
            color = m_col.group(2).lower()
        else:
            cname = rest

        card = by_name_color.get((cname.lower(), color)) or by_name.get(cname.lower())
        if card:
            resolved.append((card, card.get("deck_zone_hint") or "main", qty))
        else:
            unmatched.append(rest)

    return {
        "system": "Flesh and Blood",
        "detected_format": "fabrary_text",
        "entries": _merge_entries(resolved),
        "unmatched": list(OrderedDict.fromkeys(unmatched)),
    }


# ---------------------------------------------------------------------------
# 7. Star Wars: Unlimited (SWUDB JSON & Melee.gg text)
# ---------------------------------------------------------------------------
def _resolve_swu_code(code: str) -> dict | None:
    clean = code.strip().upper().replace("_", "-")
    if clean in _SWU_CARD_CACHE:
        return _SWU_CARD_CACHE[clean]
    if "-" in clean:
        set_code, num = clean.split("-", 1)
        try:
            res = requests.get(
                f"https://api.swu-db.com/cards/{set_code.lower()}/{num.lstrip('0') or '0'}",
                headers=_HEADERS,
                timeout=4.0,
            )
            if res.status_code == 200:
                norm = _normalize_swu_card(res.json())
                _SWU_CARD_CACHE[clean] = norm
                return norm
        except Exception:
            pass
    return None


def _resolve_swu_name(name: str) -> dict | None:
    key = f"NAME:{name.lower()}"
    if key in _SWU_CARD_CACHE:
        return _SWU_CARD_CACHE[key]
    try:
        res = requests.get(
            "https://api.swu-db.com/cards/search",
            params={"q": name},
            headers=_HEADERS,
            timeout=4.0,
        )
        if res.status_code == 200:
            items = res.json().get("data") or []
            if items:
                norm = _normalize_swu_card(items[0])
                _SWU_CARD_CACHE[key] = norm
                return norm
    except Exception:
        pass
    return None


def _import_swu(raw_text: str) -> dict:
    text = raw_text.strip()
    resolved: list[tuple[dict, str, int]] = []
    unmatched: list[str] = []
    detected = "swudb_text"

    # SWUDB JSON format
    if text.startswith("{"):
        try:
            data = json.loads(text)
            detected = "swudb_json"
            tasks: list[tuple[str, str, int]] = []  # (code, zone, qty)
            if isinstance(data.get("leader"), dict) and data["leader"].get("id"):
                tasks.append((str(data["leader"]["id"]), "leader", int(data["leader"].get("count", 1))))
            if isinstance(data.get("base"), dict) and data["base"].get("id"):
                tasks.append((str(data["base"]["id"]), "base", int(data["base"].get("count", 1))))
            for item in data.get("deck") or []:
                if isinstance(item, dict) and item.get("id"):
                    tasks.append((str(item["id"]), "main", int(item.get("count", 1))))
            for item in data.get("sideboard") or []:
                if isinstance(item, dict) and item.get("id"):
                    tasks.append((str(item["id"]), "side", int(item.get("count", 1))))

            with ThreadPoolExecutor(max_workers=8) as pool:
                cards = list(pool.map(lambda t: _resolve_swu_code(t[0]), tasks))
            for card, (code, zone, qty) in zip(cards, tasks):
                if card:
                    resolved.append((card, zone, qty))
                else:
                    unmatched.append(code)
            return {
                "system": "Star Wars: Unlimited",
                "detected_format": detected,
                "entries": _merge_entries(resolved),
                "unmatched": list(OrderedDict.fromkeys(unmatched)),
            }
        except Exception:
            pass

    # Plain text / Melee.gg format: "3 Vader's Lightsaber (SOR) 203"
    current_zone = "main"
    tasks_txt: list[tuple[str | None, str, str, int]] = []  # (code, name, zone, qty)
    for raw_line in text.splitlines():
        line = raw_line.strip()
        if not line or line.startswith("//"):
            continue
        low = line.lower()
        if low in ("leaders", "leader", "leader:"):
            current_zone = "leader"
            continue
        if low in ("base", "base:"):
            current_zone = "base"
            continue
        if low in ("deck", "main", "mainboard", "deck:"):
            current_zone = "main"
            continue
        if low in ("sideboard", "side", "sideboard:"):
            current_zone = "side"
            continue
        m = re.match(r"^(\d+)\s*[xX]?\s+(.+)$", line)
        if not m:
            continue
        qty = int(m.group(1))
        rest = m.group(2).strip()
        m_code = re.match(r"^(.+?)\s+\(([A-Za-z0-9]{2,5})\)\s+(\d+)$", rest)
        if m_code:
            tasks_txt.append((f"{m_code.group(2).upper()}-{m_code.group(3)}", m_code.group(1).strip(), current_zone, qty))
        else:
            tasks_txt.append((None, rest, current_zone, qty))

    def _res_one(t: tuple[str | None, str, str, int]) -> dict | None:
        code, name, _, _ = t
        if code:
            c = _resolve_swu_code(code)
            if c:
                return c
        return _resolve_swu_name(name)

    with ThreadPoolExecutor(max_workers=8) as pool:
        cards = list(pool.map(_res_one, tasks_txt))
    for card, (_, name, zone, qty) in zip(cards, tasks_txt):
        if card:
            target_zone = zone
            if target_zone == "main" and card.get("deck_zone_hint") in ("leader", "base"):
                target_zone = card["deck_zone_hint"]
            resolved.append((card, target_zone, qty))
        else:
            unmatched.append(name)

    return {
        "system": "Star Wars: Unlimited",
        "detected_format": detected,
        "entries": _merge_entries(resolved),
        "unmatched": list(OrderedDict.fromkeys(unmatched)),
    }


def import_tcg_deck(system: str, raw_text: str) -> dict:
    if system == "Yu-Gi-Oh!":
        return _import_ygo(raw_text)
    if system == "Magic: The Gathering":
        return _import_mtg(raw_text)
    if system == "Pokémon TCG":
        return _import_pkmn(raw_text)
    if system == "One Piece Card Game":
        return _import_optcg(raw_text)
    if system == "Lorcana":
        return _import_lorcana(raw_text)
    if system == "Flesh and Blood":
        return _import_fab(raw_text)
    if system == "Star Wars: Unlimited":
        return _import_swu(raw_text)
    return {"system": system, "detected_format": "unknown", "entries": [], "unmatched": []}
