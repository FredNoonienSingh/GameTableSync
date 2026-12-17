"""
Per-guild i18n translator for GTS_discord.

Loads JSON catalogs from `i18n/locales/{code}.json` (`de`, `en`, `fr`, `pl`)
and persists per-server language selections locally in `data/guild_locales.json`
(no database schema migration required).
"""

from __future__ import annotations

import json
import logging
import os
from pathlib import Path
from typing import Any

log = logging.getLogger("gts-discord.i18n")

SUPPORTED_LOCALES: tuple[str, ...] = ("de", "en", "fr", "pl")
DEFAULT_LOCALE: str = os.getenv("DEFAULT_BOT_LOCALE", "de").strip().lower()
if DEFAULT_LOCALE not in SUPPORTED_LOCALES:
    DEFAULT_LOCALE = "de"

_LOCALES_DIR = Path(__file__).resolve().parent / "locales"
_DATA_DIR = Path(__file__).resolve().parent.parent / "data"
_GUILD_STORE_PATH = Path(
    os.getenv("GUILD_LOCALE_STORE_PATH", str(_DATA_DIR / "guild_locales.json"))
)


class Translator:
    def __init__(self) -> None:
        self._catalogs: dict[str, dict[str, Any]] = {}
        self._guild_locales: dict[str, str] = {}
        self._load_catalogs()
        self._load_guild_store()

    def _load_catalogs(self) -> None:
        for code in SUPPORTED_LOCALES:
            path = _LOCALES_DIR / f"{code}.json"
            if path.exists():
                with path.open("r", encoding="utf-8") as fh:
                    self._catalogs[code] = json.load(fh)
            else:
                log.warning("Missing locale catalog: %s", path)
                self._catalogs[code] = {}

    def _load_guild_store(self) -> None:
        if not _GUILD_STORE_PATH.exists():
            self._guild_locales = {}
            return
        try:
            with _GUILD_STORE_PATH.open("r", encoding="utf-8") as fh:
                raw = json.load(fh)
            if isinstance(raw, dict):
                self._guild_locales = {
                    str(k): str(v).lower()
                    for k, v in raw.items()
                    if str(v).lower() in SUPPORTED_LOCALES
                }
        except Exception as exc:
            log.warning("Could not load guild locale store (%s): %s", _GUILD_STORE_PATH, exc)
            self._guild_locales = {}

    def _save_guild_store(self) -> None:
        try:
            _GUILD_STORE_PATH.parent.mkdir(parents=True, exist_ok=True)
            with _GUILD_STORE_PATH.open("w", encoding="utf-8") as fh:
                json.dump(self._guild_locales, fh, indent=2, sort_keys=True)
        except Exception as exc:
            log.warning("Could not save guild locale store (%s): %s", _GUILD_STORE_PATH, exc)

    def get_guild_locale(self, guild_id: int | str | None) -> str:
        if guild_id is None:
            return DEFAULT_LOCALE
        return self._guild_locales.get(str(guild_id), DEFAULT_LOCALE)

    def set_guild_locale(self, guild_id: int | str, locale: str) -> str:
        code = locale.strip().lower()
        if code not in SUPPORTED_LOCALES:
            raise ValueError(f"Unsupported locale '{locale}'")
        self._guild_locales[str(guild_id)] = code
        self._save_guild_store()
        return code

    def get_locale_meta(self, locale: str) -> dict[str, str]:
        cat = self._catalogs.get(locale, {})
        meta = cat.get("meta") if isinstance(cat, dict) else {}
        return {
            "code": locale,
            "name": str((meta or {}).get("name", locale.upper())),
            "flag": str((meta or {}).get("flag", "🌐")),
        }

    def list_locales(self) -> list[dict[str, str]]:
        return [self.get_locale_meta(code) for code in SUPPORTED_LOCALES]

    def _lookup(self, locale: str, key: str) -> str | None:
        node: Any = self._catalogs.get(locale)
        for part in key.split("."):
            if not isinstance(node, dict) or part not in node:
                return None
            node = node[part]
        return node if isinstance(node, str) else None

    def translate(
        self,
        guild_id: int | str | None,
        key: str,
        /,
        *,
        locale_override: str | None = None,
        **kwargs: Any,
    ) -> str:
        lang = locale_override or self.get_guild_locale(guild_id)
        template = (
            self._lookup(lang, key)
            or self._lookup("en", key)
            or self._lookup("de", key)
            or key
        )
        if kwargs:
            try:
                return template.format(**kwargs)
            except Exception:
                return template
        return template


translator = Translator()


def t(
    guild_id: int | str | None,
    key: str,
    /,
    *,
    locale_override: str | None = None,
    **kwargs: Any,
) -> str:
    return translator.translate(guild_id, key, locale_override=locale_override, **kwargs)
