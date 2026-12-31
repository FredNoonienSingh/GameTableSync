"""Printable A4 vector poster generator (SVG + print-ready HTML) for stores, tournaments & campaigns."""

from __future__ import annotations

import base64
import html
import re
import textwrap
from urllib.parse import urlparse

from services.totp import GTS_LOGO_EMBLEM_PATHS, generate_qr_svg_bytes

POSTER_COPY: dict[str, dict[str, str]] = {
    "de": {
        "tagline": "TISCHE · TURNIERE · PICKUP GAMES",
        "scan_hint": "SCANNEN & DIREKT MITSPIELEN",
        "tournament_badge": "TURNIER",
        "campaign_badge": "KAMPAGNE",
        "print_btn": "Drucken / PDF speichern",
        "download_svg_btn": "Als SVG laden",
        "switch_dark": "Dunkel",
        "switch_light": "Hell",
        "print_tip": "Drucktipp: A4 Hochformat und Hintergrundgrafiken aktivieren.",
    },
    "en": {
        "tagline": "TABLES · TOURNAMENTS · PICKUP GAMES",
        "scan_hint": "SCAN & JOIN THE TABLE",
        "tournament_badge": "TOURNAMENT",
        "campaign_badge": "CAMPAIGN",
        "print_btn": "Print / Save PDF",
        "download_svg_btn": "Download SVG",
        "switch_dark": "Dark",
        "switch_light": "Light",
        "print_tip": "Print tip: Select A4 Portrait and enable Background Graphics.",
    },
    "fr": {
        "tagline": "TABLES · TOURNOIS · PARTIES PICKUP",
        "scan_hint": "SCANNEZ & REJOIGNEZ LA TABLE",
        "tournament_badge": "TOURNOI",
        "campaign_badge": "CAMPAGNE",
        "print_btn": "Imprimer / PDF",
        "download_svg_btn": "Télécharger SVG",
        "switch_dark": "Sombre",
        "switch_light": "Clair",
        "print_tip": "Conseil : Choisissez A4 Portrait et activez les graphiques d'arrière-plan.",
    },
    "pl": {
        "tagline": "STOŁY · TURNIEJE · GRY PICKUP",
        "scan_hint": "ZESKANUJ I DOŁĄCZ DO STOŁU",
        "tournament_badge": "TURNIEJ",
        "campaign_badge": "KAMPANIA",
        "print_btn": "Drukuj / Zapisz PDF",
        "download_svg_btn": "Pobierz SVG",
        "switch_dark": "Ciemny",
        "switch_light": "Jasny",
        "print_tip": "Wskazówka: Wybierz A4 pionowo i włącz grafikę tła.",
    },
}

CATEGORY_PILLS: tuple[dict[str, object], ...] = (
    {
        "key": "wargaming",
        "label": "WARGAMING",
        "width": 176,
        "dark": {"bg": "#101b33", "stroke": "#1864ff", "text": "#29d4ff"},
        "light": {"bg": "#eff6ff", "stroke": "#3b82f6", "text": "#1d4ed8"},
    },
    {
        "key": "tcg",
        "label": "TCG",
        "width": 110,
        "dark": {"bg": "#241d0f", "stroke": "#e5c158", "text": "#f5c84c"},
        "light": {"bg": "#fffbeb", "stroke": "#d97706", "text": "#b45309"},
    },
    {
        "key": "rpg",
        "label": "RPG",
        "width": 110,
        "dark": {"bg": "#1e1633", "stroke": "#8b5cf6", "text": "#c4b5fd"},
        "light": {"bg": "#f5f3ff", "stroke": "#7c3aed", "text": "#6d28d9"},
    },
)

# Exact GameTableSync Design Tokens from packages/ui/styles/variables.css & layout.css
THEMES: dict[str, dict[str, str]] = {
    "dark": {
        "page_bg": "#0f100c",          # --gts-bg-canvas (dark)
        "panel_bg": "#14161b",         # --gts-bg-panel base
        "panel_opacity": "0.86",
        "card_bg": "#0f100c",          # --gts-bg-card base
        "card_opacity": "0.88",
        "grid_stroke": "#1864ff",      # --gts-primary
        "grid_opacity": "0.18",        # crisp print-visible version of --gts-grid-opacity (0.14)
        "beam_primary": "#1864ff",     # --gts-primary
        "beam_accent": "#29d4ff",      # --gts-accent
        "border_outer": "#1864ff",
        "border_outer_opacity": "0.38",
        "border_inner": "#1864ff",
        "border_inner_opacity": "0.26",
        "accent": "#29d4ff",           # --gts-accent
        "primary": "#1864ff",          # --gts-primary
        "emblem_fill": "#1864ff",
        "brand_text": "#ffffff",       # --gts-text-heading
        "heading_text": "#ffffff",     # --gts-text-heading
        "muted_text": "#c1c2c5",       # --gts-text-secondary
        "subtle_text": "#909296",      # --gts-text-muted
        "qr_card_bg": "#ffffff",
        "qr_card_stroke": "#29d4ff",
        "badge_bg": "#101b33",
        "badge_stroke": "#1864ff",
        "badge_text": "#29d4ff",
        "scan_pill_bg": "#1864ff",
        "scan_pill_text": "#ffffff",
        "glow_opacity": "0.22",
    },
    "light": {
        "page_bg": "#f4f6fb",          # --gts-bg-canvas (light)
        "panel_bg": "#ffffff",
        "panel_opacity": "0.92",
        "card_bg": "#ffffff",
        "card_opacity": "0.94",
        "grid_stroke": "#0052e0",
        "grid_opacity": "0.08",
        "beam_primary": "#0052e0",
        "beam_accent": "#0087b8",
        "border_outer": "#cbd5e1",
        "border_outer_opacity": "1",
        "border_inner": "#cbd5e1",
        "border_inner_opacity": "0.85",
        "accent": "#0052e0",
        "primary": "#0052e0",
        "emblem_fill": "#0052e0",
        "brand_text": "#0f172a",
        "heading_text": "#0f172a",
        "muted_text": "#334155",
        "subtle_text": "#64748b",
        "qr_card_bg": "#ffffff",
        "qr_card_stroke": "#0052e0",
        "badge_bg": "#eff6ff",
        "badge_stroke": "#93c5fd",
        "badge_text": "#0052e0",
        "scan_pill_bg": "#0052e0",
        "scan_pill_text": "#ffffff",
        "glow_opacity": "0.08",
    },
}


def get_poster_copy(locale: str) -> dict[str, str]:
    loc = (locale or "de").strip().lower()
    return POSTER_COPY.get(loc, POSTER_COPY["de"])


def _extract_qr_inner(qr_svg_bytes: bytes) -> tuple[str, str]:
    """Return (viewBox, inner_xml) from a generated QR SVG document."""
    text = qr_svg_bytes.decode("utf-8")
    text = re.sub(r"^\s*<\?xml[^>]*\?>\s*", "", text)
    vb_match = re.search(r'viewBox="([^"]+)"', text)
    view_box = vb_match.group(1) if vb_match else "0 0 100 100"
    open_end = text.find(">")
    close_start = text.rfind("</svg>")
    if open_end == -1 or close_start == -1:
        return view_box, ""
    inner = text[open_end + 1 : close_start]
    return view_box, inner


def _wrap_store_name(name: str) -> tuple[list[str], int]:
    """Wrap a store/club name to at most 2 crisp lines and choose a balanced font size."""
    clean = " ".join((name or "GameTableSync").split()).strip()
    if len(clean) <= 18:
        return [clean], 54
    if len(clean) <= 26:
        return [clean], 42

    lines = textwrap.wrap(clean, width=22, break_long_words=True, break_on_hyphens=True)
    if len(lines) == 1:
        return lines, 38
    if len(lines) > 2:
        second = " ".join(lines[1:])
        if len(second) > 24:
            second = second[:21].rstrip() + "..."
        lines = [lines[0], second]
    font_size = 40 if max(len(line) for line in lines) <= 20 else 34
    return lines, font_size


def _format_display_url(url: str) -> str:
    parsed = urlparse(url)
    host = parsed.netloc or ""
    path = parsed.path or ""
    short = f"{host}{path}".rstrip("/")
    if len(short) > 54:
        short = short[:51] + "..."
    return short or url


def _build_category_pills_svg(
    categories: list[str] | tuple[str, ...] | None,
    *,
    theme: str,
    brand_font: str,
    y: int = 248,
) -> str:
    """Render centered category pills (WARGAMING, TCG, RPG) for the categories played in a store/club."""
    if not categories:
        return ""
    norm = {str(c).strip().lower() for c in categories if c}
    active = [spec for spec in CATEGORY_PILLS if spec["key"] in norm]
    if not active:
        return ""

    theme_key = "light" if theme == "light" else "dark"
    gap = 18
    total_width = sum(int(spec["width"]) for spec in active) + gap * (len(active) - 1)
    cursor_x = 420.0 - (total_width / 2.0)

    parts: list[str] = ['<g id="gts-poster-categories">']
    for spec in active:
        w = int(spec["width"])
        style = spec[theme_key]
        center_x = cursor_x + (w / 2.0)
        parts.append(
            f'<rect x="{cursor_x:.1f}" y="{y}" width="{w}" height="34" rx="17" '
            f'fill="{style["bg"]}" stroke="{style["stroke"]}" stroke-width="1.6"/>'
            f'<text x="{center_x:.1f}" y="{y + 22}" text-anchor="middle" font-family="{brand_font}" '
            f'font-size="13" font-weight="800" letter-spacing="2.4" fill="{style["text"]}">'
            f'{html.escape(str(spec["label"]))}</text>'
        )
        cursor_x += w + gap
    parts.append("</g>")
    return "".join(parts)


def generate_poster_svg_bytes(
    url: str,
    store_name: str,
    *,
    kind: str = "store",
    headline: str | None = None,
    subtitle: str | None = None,
    categories: list[str] | tuple[str, ...] | None = None,
    locale: str = "de",
    theme: str = "dark",
) -> bytes:
    """Build a standalone pure-vector A4 portrait poster SVG (210mm x 297mm).

    Background reproduces the live GameTableSync dark-mode tactical grid canvas
    (#0f100c + 80x80 #1864ff grid + primary/accent energy beams) by default.

    Layout:
      - Top: GameTableSync vector emblem + GAMETABLESYNC wordmark + localized tagline
      - Middle: Category pills (WARGAMING / TCG / RPG for stores) or event header,
                centered branded QR code (with GTS center badge) + localized scan CTA
      - Bottom: Prominent Store / Club name + optional subtitle + short URL
    """
    resolved_theme = (theme or "dark").strip().lower()
    palette = THEMES.get(resolved_theme, THEMES["dark"])
    copy = get_poster_copy(locale)

    qr_svg_bytes = generate_qr_svg_bytes(url, box_size=10, border=3, embed_logo=True)
    qr_viewbox, qr_inner = _extract_qr_inner(qr_svg_bytes)

    emblem_paths = "".join(
        f'<path fill="{palette["emblem_fill"]}" d="{d}"/>'
        for d in GTS_LOGO_EMBLEM_PATHS
    )

    tagline_text = html.escape(copy["tagline"])
    scan_hint_text = html.escape(copy["scan_hint"])
    display_url = html.escape(_format_display_url(url))

    brand_font = "'Orbitron', 'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif"
    body_font = "'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif"

    # Event headline (for tournaments/campaigns) OR store category pills (WARGAMING / TCG / RPG)
    qr_card_y = 298
    qr_card_size = 504
    if headline and kind != "store":
        badge_key = "tournament_badge" if kind == "tournament" else "campaign_badge"
        badge_text = html.escape(copy[badge_key])
        trimmed_headline = " ".join(headline.split()).strip()
        if len(trimmed_headline) > 40:
            trimmed_headline = trimmed_headline[:37].rstrip() + "..."
        headline_svg = (
            f'<rect x="295" y="246" width="250" height="32" rx="16" '
            f'fill="{palette["badge_bg"]}" stroke="{palette["badge_stroke"]}" stroke-width="1.5"/>'
            f'<text x="420" y="267" text-anchor="middle" font-family="{brand_font}" '
            f'font-size="13" font-weight="700" letter-spacing="2.4" fill="{palette["badge_text"]}">'
            f"{badge_text}</text>"
            f'<text x="420" y="315" text-anchor="middle" font-family="{body_font}" '
            f'font-size="28" font-weight="800" fill="{palette["heading_text"]}">'
            f"{html.escape(trimmed_headline)}</text>"
        )
        qr_card_y = 342
        qr_card_size = 460
    else:
        headline_svg = _build_category_pills_svg(
            categories,
            theme=resolved_theme,
            brand_font=brand_font,
            y=248,
        )
        if not headline_svg:
            # No categories configured: nudge QR slightly upward for balanced vertical rhythm
            qr_card_y = 276

    qr_card_x = (840 - qr_card_size) / 2.0
    qr_pad = 24.0
    qr_x = qr_card_x + qr_pad
    qr_y = qr_card_y + qr_pad
    qr_w = qr_card_size - qr_pad * 2.0

    # Tactical corner ticks around QR card
    cx1, cy1 = qr_card_x - 10, qr_card_y - 10
    cx2, cy2 = qr_card_x + qr_card_size + 10, qr_card_y + qr_card_size + 10
    tick = 26
    qr_corners = (
        f'<path d="M {cx1} {cy1 + tick} L {cx1} {cy1} L {cx1 + tick} {cy1}" '
        f'fill="none" stroke="{palette["accent"]}" stroke-width="4" stroke-linecap="round"/>'
        f'<path d="M {cx2 - tick} {cy1} L {cx2} {cy1} L {cx2} {cy1 + tick}" '
        f'fill="none" stroke="{palette["accent"]}" stroke-width="4" stroke-linecap="round"/>'
        f'<path d="M {cx1} {cy2 - tick} L {cx1} {cy2} L {cx1 + tick} {cy2}" '
        f'fill="none" stroke="{palette["accent"]}" stroke-width="4" stroke-linecap="round"/>'
        f'<path d="M {cx2 - tick} {cy2} L {cx2} {cy2} L {cx2} {cy2 - tick}" '
        f'fill="none" stroke="{palette["accent"]}" stroke-width="4" stroke-linecap="round"/>'
    )

    scan_pill_y = qr_card_y + qr_card_size + 34

    # Bottom section: Store / Club Name + optional subtitle + URL
    store_lines, store_font_size = _wrap_store_name(store_name)
    footer_top_y = 928
    if len(store_lines) == 1:
        store_text_svg = (
            f'<text x="420" y="{footer_top_y + 82}" text-anchor="middle" '
            f'font-family="{brand_font}" '
            f'font-size="{store_font_size}" font-weight="900" letter-spacing="1.2" '
            f'fill="{palette["heading_text"]}">{html.escape(store_lines[0])}</text>'
        )
        subtitle_y = footer_top_y + 124
    else:
        line_gap = int(store_font_size * 1.18)
        store_text_svg = (
            f'<text x="420" y="{footer_top_y + 62}" text-anchor="middle" '
            f'font-family="{brand_font}" '
            f'font-size="{store_font_size}" font-weight="900" letter-spacing="0.9" '
            f'fill="{palette["heading_text"]}">{html.escape(store_lines[0])}</text>'
            f'<text x="420" y="{footer_top_y + 62 + line_gap}" text-anchor="middle" '
            f'font-family="{brand_font}" '
            f'font-size="{store_font_size}" font-weight="900" letter-spacing="0.9" '
            f'fill="{palette["heading_text"]}">{html.escape(store_lines[1])}</text>'
        )
        subtitle_y = footer_top_y + 62 + line_gap + 38

    subtitle_svg = ""
    if subtitle:
        clean_sub = " ".join(subtitle.split()).strip()
        if len(clean_sub) > 52:
            clean_sub = clean_sub[:49].rstrip() + "..."
        subtitle_svg = (
            f'<text x="420" y="{subtitle_y}" text-anchor="middle" '
            f'font-family="{body_font}" '
            f'font-size="21" font-weight="600" fill="{palette["muted_text"]}">'
            f"{html.escape(clean_sub)}</text>"
        )

    svg = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        '<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" '
        'viewBox="0 0 840 1188" role="img" '
        f'aria-label="GameTableSync Poster - {html.escape(store_name)}">'
        "<defs>"
        # Exact GTS AnimatedBackground tactical grid (80x80)
        '<pattern id="gts-tactical-grid" width="80" height="80" patternUnits="userSpaceOnUse">'
        f'<path d="M 80 0 L 0 0 0 80" fill="none" stroke="{palette["grid_stroke"]}" stroke-width="1"/>'
        "</pattern>"
        # Signature AnimatedBackground glowing vertical & horizontal beams
        '<linearGradient id="gts-beam-v-primary" x1="0%" y1="0%" x2="0%" y2="100%">'
        f'<stop offset="0%" stop-color="{palette["beam_primary"]}" stop-opacity="0"/>'
        f'<stop offset="50%" stop-color="{palette["beam_primary"]}" stop-opacity="0.7"/>'
        f'<stop offset="100%" stop-color="{palette["beam_primary"]}" stop-opacity="0"/>'
        "</linearGradient>"
        '<linearGradient id="gts-beam-v-accent" x1="0%" y1="0%" x2="0%" y2="100%">'
        f'<stop offset="0%" stop-color="{palette["beam_accent"]}" stop-opacity="0"/>'
        f'<stop offset="50%" stop-color="{palette["beam_accent"]}" stop-opacity="0.5"/>'
        f'<stop offset="100%" stop-color="{palette["beam_accent"]}" stop-opacity="0"/>'
        "</linearGradient>"
        '<linearGradient id="gts-beam-h-primary" x1="0%" y1="0%" x2="100%" y2="0%">'
        f'<stop offset="0%" stop-color="{palette["beam_primary"]}" stop-opacity="0"/>'
        f'<stop offset="50%" stop-color="{palette["beam_primary"]}" stop-opacity="0.45"/>'
        f'<stop offset="100%" stop-color="{palette["beam_primary"]}" stop-opacity="0"/>'
        "</linearGradient>"
        # Subtle radial command glow behind the centered QR
        '<radialGradient id="gts-center-glow" cx="50%" cy="46%" r="48%">'
        f'<stop offset="0%" stop-color="{palette["primary"]}" stop-opacity="{palette["glow_opacity"]}"/>'
        f'<stop offset="100%" stop-color="{palette["primary"]}" stop-opacity="0"/>'
        "</radialGradient>"
        # Horizontal accent divider bar
        '<linearGradient id="gts-accent-bar" x1="0%" y1="0%" x2="100%" y2="0%">'
        f'<stop offset="0%" stop-color="{palette["accent"]}" stop-opacity="0.1"/>'
        f'<stop offset="50%" stop-color="{palette["accent"]}" stop-opacity="1"/>'
        f'<stop offset="100%" stop-color="{palette["accent"]}" stop-opacity="0.1"/>'
        "</linearGradient>"
        "</defs>"
        # 1. Exact App Dark Mode Canvas (#0f100c) + Tactical Grid + Energy Beams
        '<g id="gts-app-background">'
        f'<rect x="0" y="0" width="840" height="1188" fill="{palette["page_bg"]}"/>'
        f'<rect x="0" y="0" width="840" height="1188" fill="url(#gts-tactical-grid)" opacity="{palette["grid_opacity"]}"/>'
        '<rect x="0" y="0" width="840" height="1188" fill="url(#gts-center-glow)"/>'
        # AnimatedBackground signature beams (left 20%, right 78%, horizontal 40%)
        '<rect x="160" y="140" width="2" height="420" fill="url(#gts-beam-v-primary)"/>'
        '<rect x="640" y="540" width="2" height="520" fill="url(#gts-beam-v-accent)"/>'
        '<rect x="40" y="480" width="380" height="1.5" fill="url(#gts-beam-h-primary)"/>'
        "</g>"
        # 2. Outer Tactical Print-Safe Frame (transparent fill so grid shows through!)
        f'<rect x="34" y="34" width="772" height="1120" rx="26" fill="none" '
        f'stroke="{palette["border_outer"]}" stroke-opacity="{palette["border_outer_opacity"]}" stroke-width="2"/>'
        # Top header translucent glass panel
        f'<path d="M 60 35 L 780 35 Q 805 35 805 60 L 805 224 L 35 224 L 35 60 Q 35 35 60 35 Z" '
        f'fill="{palette["panel_bg"]}" fill-opacity="{palette["panel_opacity"]}"/>'
        f'<line x1="35" y1="224" x2="805" y2="224" '
        f'stroke="{palette["border_inner"]}" stroke-opacity="{palette["border_inner_opacity"]}" stroke-width="1.5"/>'
        # Bottom store footer translucent glass panel
        f'<path d="M 35 {footer_top_y} L 805 {footer_top_y} L 805 1128 Q 805 1153 780 1153 L 60 1153 Q 35 1153 35 1128 Z" '
        f'fill="{palette["panel_bg"]}" fill-opacity="{palette["panel_opacity"]}"/>'
        f'<line x1="35" y1="{footer_top_y}" x2="805" y2="{footer_top_y}" '
        f'stroke="{palette["border_inner"]}" stroke-opacity="{palette["border_inner_opacity"]}" stroke-width="1.5"/>'
        # 3. Top GTS Vector Emblem + GAMETABLESYNC Wordmark
        '<g id="gts-poster-header">'
        '<svg x="358" y="52" width="124" height="86" viewBox="266 262 494 341" '
        'preserveAspectRatio="xMidYMid meet">'
        f"{emblem_paths}"
        "</svg>"
        f'<text x="420" y="176" text-anchor="middle" font-family="{brand_font}" '
        f'font-size="38" font-weight="900" letter-spacing="6.5" fill="{palette["brand_text"]}">'
        "GAMETABLESYNC</text>"
        f'<text x="420" y="205" text-anchor="middle" font-family="{body_font}" '
        f'font-size="14" font-weight="700" letter-spacing="3.2" fill="{palette["muted_text"]}">'
        f"{tagline_text}</text>"
        "</g>"
        # Optional badge / event headline
        f"{headline_svg}"
        # 4. Center QR Code card + tactical brackets
        '<g id="gts-poster-qr">'
        f"{qr_corners}"
        f'<rect x="{qr_card_x:.1f}" y="{qr_card_y:.1f}" width="{qr_card_size:.1f}" height="{qr_card_size:.1f}" '
        f'rx="22" fill="{palette["qr_card_bg"]}" stroke="{palette["qr_card_stroke"]}" stroke-width="2.5"/>'
        f'<svg x="{qr_x:.1f}" y="{qr_y:.1f}" width="{qr_w:.1f}" height="{qr_w:.1f}" '
        f'viewBox="{html.escape(qr_viewbox)}" preserveAspectRatio="xMidYMid meet">'
        f"{qr_inner}"
        "</svg>"
        # Scan CTA Pill
        f'<rect x="170" y="{scan_pill_y:.1f}" width="500" height="48" rx="24" fill="{palette["scan_pill_bg"]}"/>'
        f'<text x="420" y="{scan_pill_y + 30:.1f}" text-anchor="middle" font-family="{brand_font}" '
        f'font-size="16" font-weight="800" letter-spacing="2.2" fill="{palette["scan_pill_text"]}">'
        f"{scan_hint_text}</text>"
        "</g>"
        # Accent divider bar above Store Name
        f'<rect x="260" y="{footer_top_y - 2}" width="320" height="4" rx="2" fill="url(#gts-accent-bar)"/>'
        # 5. Bottom Store Name + Subtitle + Short URL
        '<g id="gts-poster-store">'
        f"{store_text_svg}"
        f"{subtitle_svg}"
        f'<text x="420" y="1126" text-anchor="middle" '
        f'font-family="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace" '
        f'font-size="17" font-weight="600" fill="{palette["subtle_text"]}">'
        f"{display_url}</text>"
        "</g>"
        "</svg>"
    )
    return svg.encode("utf-8")


def generate_poster_svg_data_uri(
    url: str,
    store_name: str,
    *,
    kind: str = "store",
    headline: str | None = None,
    subtitle: str | None = None,
    categories: list[str] | tuple[str, ...] | None = None,
    locale: str = "de",
    theme: str = "dark",
) -> str:
    svg_bytes = generate_poster_svg_bytes(
        url,
        store_name,
        kind=kind,
        headline=headline,
        subtitle=subtitle,
        categories=categories,
        locale=locale,
        theme=theme,
    )
    encoded = base64.b64encode(svg_bytes).decode("ascii")
    return f"data:image/svg+xml;base64,{encoded}"


def generate_poster_html(
    svg_bytes: bytes,
    *,
    document_title: str,
    locale: str = "de",
    theme: str = "dark",
    download_svg_url: str = "",
    alternate_theme_url: str = "",
) -> str:
    """Wrap the pure-vector poster SVG in an A4 print-ready HTML document."""
    copy = get_poster_copy(locale)
    is_dark = (theme or "dark").strip().lower() != "light"
    toggle_label = copy["switch_light"] if is_dark else copy["switch_dark"]
    sheet_bg = "#0f100c" if is_dark else "#f4f6fb"
    safe_title = html.escape(document_title or "GameTableSync Poster")
    svg_inline = re.sub(r"^\s*<\?xml[^>]*\?>\s*", "", svg_bytes.decode("utf-8"))

    download_btn = (
        f'<a class="btn btn-secondary" href="{html.escape(download_svg_url)}" download>'
        f'{html.escape(copy["download_svg_btn"])}</a>'
        if download_svg_url
        else ""
    )
    theme_btn = (
        f'<a class="btn btn-ghost" href="{html.escape(alternate_theme_url)}">'
        f"{html.escape(toggle_label)}</a>"
        if alternate_theme_url
        else ""
    )

    return f"""<!doctype html>
<html lang="{html.escape(locale or 'de')}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>{safe_title} — GameTableSync Poster</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700;800;900&family=Orbitron:wght@700;800;900&display=swap" />
  <style>
    @page {{
      size: A4 portrait;
      margin: 0;
    }}
    * {{
      box-sizing: border-box;
    }}
    html, body {{
      margin: 0;
      padding: 0;
      background: #0f100c;
      color: #e9ecef;
      font-family: Inter, 'Segoe UI', system-ui, -apple-system, sans-serif;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }}
    .toolbar {{
      position: sticky;
      top: 0;
      z-index: 10;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 10px;
      padding: 12px 16px;
      background: rgba(15, 16, 12, 0.94);
      border-bottom: 1px solid rgba(24, 100, 255, 0.28);
      backdrop-filter: blur(8px);
    }}
    .toolbar-tip {{
      width: 100%;
      text-align: center;
      font-size: 12px;
      color: #909296;
      margin-top: 2px;
    }}
    .btn {{
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 9px 16px;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 700;
      text-decoration: none;
      cursor: pointer;
      border: 1px solid transparent;
      transition: opacity 0.15s ease;
    }}
    .btn:hover {{
      opacity: 0.9;
    }}
    .btn-primary {{
      background: #1864ff;
      color: #ffffff;
    }}
    .btn-secondary {{
      background: #14161b;
      color: #e9ecef;
      border-color: rgba(24, 100, 255, 0.4);
    }}
    .btn-ghost {{
      background: transparent;
      color: #c1c2c5;
      border-color: rgba(24, 100, 255, 0.28);
    }}
    .stage {{
      display: flex;
      justify-content: center;
      padding: 24px 16px 40px;
    }}
    .poster-sheet {{
      width: 210mm;
      max-width: calc(100vw - 32px);
      aspect-ratio: 210 / 297;
      background: {sheet_bg};
      box-shadow: 0 24px 64px rgba(0, 0, 0, 0.65);
      overflow: hidden;
    }}
    .poster-sheet > svg {{
      display: block;
      width: 100%;
      height: 100%;
    }}
    @media print {{
      html, body {{
        background: {sheet_bg};
        width: 210mm;
        height: 297mm;
      }}
      .toolbar {{
        display: none !important;
      }}
      .stage {{
        padding: 0;
        margin: 0;
        display: block;
      }}
      .poster-sheet {{
        width: 210mm;
        height: 297mm;
        max-width: none;
        box-shadow: none;
        margin: 0;
        page-break-after: avoid;
      }}
    }}
  </style>
</head>
<body>
  <div class="toolbar">
    <button type="button" class="btn btn-primary" onclick="window.print()">{html.escape(copy["print_btn"])}</button>
    {download_btn}
    {theme_btn}
    <div class="toolbar-tip">{html.escape(copy["print_tip"])}</div>
  </div>
  <main class="stage">
    <div class="poster-sheet">
      {svg_inline}
    </div>
  </main>
</body>
</html>
"""
