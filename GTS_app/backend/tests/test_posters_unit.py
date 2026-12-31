"""Unit tests for printable A4 SVG & HTML poster generation (services/posters.py)."""

from __future__ import annotations

import xml.etree.ElementTree as ET

from services.posters import (
    generate_poster_html,
    generate_poster_svg_bytes,
    generate_poster_svg_data_uri,
)


def test_poster_svg_defaults_to_app_dark_mode_grid_and_valid_xml():
    svg_bytes = generate_poster_svg_bytes(
        "https://app.gametablesync.com/de/s/iron-dice",
        "Iron Dice Store",
        subtitle="Berlin",
        categories=["wargaming", "tcg"],
        locale="de",
    )
    svg_text = svg_bytes.decode("utf-8")

    # Parses cleanly as valid XML/SVG
    root = ET.fromstring(svg_bytes)
    assert root.attrib["width"] == "210mm"
    assert root.attrib["height"] == "297mm"
    assert root.attrib["viewBox"] == "0 0 840 1188"

    # Reproduces the exact app dark-mode background (#0f100c + 80x80 #1864ff tactical grid + beams)
    assert "#0f100c" in svg_text
    assert 'id="gts-tactical-grid"' in svg_text
    assert 'id="gts-beam-v-primary"' in svg_text
    assert 'id="gts-beam-v-accent"' in svg_text

    # Category pills replace generic "STORE & CLUB" badge
    assert "STORE &amp; CLUB" not in svg_text
    assert 'id="gts-poster-categories"' in svg_text
    assert ">WARGAMING<" in svg_text
    assert ">TCG<" in svg_text
    assert ">RPG<" not in svg_text

    # Top brand header, middle branded QR code, bottom store name
    assert "GAMETABLESYNC" in svg_text
    assert 'id="gts-poster-header"' in svg_text
    assert 'id="gts-poster-qr"' in svg_text
    assert 'id="gts-qr-logo"' in svg_text
    assert 'id="gts-poster-store"' in svg_text
    assert "Iron Dice Store" in svg_text
    assert "Berlin" in svg_text


def test_poster_svg_omits_category_group_when_store_has_no_categories():
    svg_bytes = generate_poster_svg_bytes(
        "https://app.gametablesync.com/de/s/empty-cats",
        "Minimal Store",
        categories=[],
        locale="de",
    )
    ET.fromstring(svg_bytes)
    svg_text = svg_bytes.decode("utf-8")
    assert 'id="gts-poster-categories"' not in svg_text
    assert "STORE &amp; CLUB" not in svg_text


def test_poster_svg_escapes_special_characters_and_wraps_long_names():
    svg_bytes = generate_poster_svg_bytes(
        "https://app.gametablesync.com/en/s/dragons-dice",
        "Dragon's <Lair> & Tabletop Wargaming Club of Northern Bavaria",
        kind="tournament",
        headline="Spring GT <2026> & Open",
        subtitle="Warhammer 40k · 1v1",
        locale="en",
        theme="light",
    )
    # Must parse cleanly as strict XML with zero injection
    ET.fromstring(svg_bytes)
    svg_text = svg_bytes.decode("utf-8")
    assert "&lt;Lair&gt;" in svg_text
    assert "&amp;" in svg_text
    assert "#f4f6fb" in svg_text  # light theme canvas


def test_poster_html_wrapper_embeds_svg_and_print_rules():
    svg_bytes = generate_poster_svg_bytes(
        "https://app.gametablesync.com/fr/s/table-nord",
        "La Table du Nord",
        locale="fr",
        theme="dark",
    )
    html_doc = generate_poster_html(
        svg_bytes,
        document_title="La Table du Nord",
        locale="fr",
        theme="dark",
        download_svg_url="/api/qr/poster?kind=store&target=table-nord&format=svg",
        alternate_theme_url="/api/qr/poster?kind=store&target=table-nord&theme=light&format=html",
    )
    assert "<!doctype html>" in html_doc.lower()
    assert "@page" in html_doc
    assert "size: A4 portrait" in html_doc
    assert "window.print()" in html_doc
    assert "#0f100c" in html_doc
    assert "La Table du Nord" in html_doc
    assert "<svg" in html_doc


def test_poster_svg_data_uri_prefix():
    uri = generate_poster_svg_data_uri(
        "https://app.gametablesync.com/pl/s/kostka",
        "Klub Kostka",
        locale="pl",
    )
    assert uri.startswith("data:image/svg+xml;base64,")
