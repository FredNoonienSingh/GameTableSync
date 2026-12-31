"""Tests for GTS_discord i18n parity, translator safety, and syntax health."""

import json
import py_compile
import re
import sys
from pathlib import Path

BOT_ROOT = Path(__file__).resolve().parent.parent
if str(BOT_ROOT) not in sys.path:
    sys.path.insert(0, str(BOT_ROOT))

LOCALES_DIR = BOT_ROOT / "i18n" / "locales"
LOCALES = ("de", "en", "fr", "pl")


def _collect_leaves(obj: dict, prefix: str = "") -> dict[str, object]:
    out: dict[str, object] = {}
    for k, v in obj.items():
        full = f"{prefix}.{k}" if prefix else k
        if isinstance(v, dict):
            out.update(_collect_leaves(v, full))
        else:
            out[full] = v
    return out


def _placeholders(text: str) -> list[str]:
    return sorted(set(re.findall(r"\{[a-zA-Z0-9_]+\}", text)))


def test_discord_locales_have_full_key_and_placeholder_parity():
    de_leaves = _collect_leaves(json.loads((LOCALES_DIR / "de.json").read_text(encoding="utf-8")))
    assert len(de_leaves) > 0

    for code in LOCALES:
        catalog_path = LOCALES_DIR / f"{code}.json"
        assert catalog_path.exists(), f"Missing Discord locale catalog: {catalog_path}"
        leaves = _collect_leaves(json.loads(catalog_path.read_text(encoding="utf-8")))

        missing = set(de_leaves) - set(leaves)
        extra = set(leaves) - set(de_leaves)
        assert not missing, f"Locale '{code}' missing keys: {sorted(missing)[:10]}"
        assert not extra, f"Locale '{code}' extra keys: {sorted(extra)[:10]}"

        for key, de_val in de_leaves.items():
            loc_val = leaves[key]
            if isinstance(de_val, str) and isinstance(loc_val, str):
                assert _placeholders(de_val) == _placeholders(loc_val), (
                    f"Placeholder mismatch for '{key}' in '{code}': "
                    f"de={_placeholders(de_val)} vs {code}={_placeholders(loc_val)}"
                )


def test_translator_accepts_guild_id_kwarg_without_collision(tmp_path, monkeypatch):
    """Regression test for: TypeError: t() got multiple values for argument 'guild_id'."""
    store_file = tmp_path / "guild_locales.json"
    monkeypatch.setenv("GUILD_LOCALE_STORE_PATH", str(store_file))

    from i18n.translator import Translator, t

    # Passing guild_id as both first positional argument AND a format keyword must not raise TypeError
    result = t(123456789, "setup.link_success", guild_id=123456789, club="Test Club")
    assert isinstance(result, str)
    assert len(result) > 0

    tr = Translator()
    tr._guild_locales.clear()
    assert tr.get_guild_locale(999) in LOCALES
    assert tr.set_guild_locale(999, "en") == "en"
    assert tr.get_guild_locale(999) == "en"


def test_all_discord_python_files_compile():
    py_files = [
        p
        for p in BOT_ROOT.rglob("*.py")
        if "tests" not in p.parts and "__pycache__" not in p.parts
    ]
    assert len(py_files) > 0
    for py_file in py_files:
        py_compile.compile(str(py_file), doraise=True)


def test_required_permission_keys_are_localized_in_all_locales():
    from ops.permissions import REQUIRED_PERMISSION_KEYS

    for code in LOCALES:
        catalog = json.loads((LOCALES_DIR / f"{code}.json").read_text(encoding="utf-8"))
        perms = catalog.get("permissions") or {}
        for key in REQUIRED_PERMISSION_KEYS:
            assert isinstance(perms.get(key), str) and len(perms[key].strip()) > 0, (
                f"Missing localized permission '{key}' in Discord locale '{code}'"
            )
