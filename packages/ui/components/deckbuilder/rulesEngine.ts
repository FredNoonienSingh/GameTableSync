import type { TcgCardItem } from '../companions/TcgCardDatabasePanel';
import type {
  TcgBanStatus,
  TcgCardLimitInfo,
  TcgDeckCardEntry,
  TcgDeckValidationResult,
  TcgDeckZone,
  TcgFormatSpec,
  TcgRuleViolation,
  TcgSystemId,
} from './types';

export const SUPPORTED_TCG_SYSTEMS: TcgSystemId[] = [
  'Yu-Gi-Oh!',
  'Magic: The Gathering',
  'Pokémon TCG',
  'One Piece Card Game',
  'Lorcana',
  'Flesh and Blood',
  'Star Wars: Unlimited',
];

export const TCG_FORMAT_SPECS: Record<TcgSystemId, TcgFormatSpec[]> = {
  'Yu-Gi-Oh!': [
    {
      id: 'tcg',
      system: 'Yu-Gi-Oh!',
      labelKey: 'ygo_tcg',
      banlistKey: 'tcg',
      defaultMaxCopies: 3,
      zones: [
        { zone: 'main', min: 40, max: 60 },
        { zone: 'extra', min: 0, max: 15 },
        { zone: 'side', min: 0, max: 15 },
      ],
    },
    {
      id: 'ocg',
      system: 'Yu-Gi-Oh!',
      labelKey: 'ygo_ocg',
      banlistKey: 'ocg',
      defaultMaxCopies: 3,
      zones: [
        { zone: 'main', min: 40, max: 60 },
        { zone: 'extra', min: 0, max: 15 },
        { zone: 'side', min: 0, max: 15 },
      ],
    },
  ],
  'Magic: The Gathering': [
    {
      id: 'commander',
      system: 'Magic: The Gathering',
      labelKey: 'mtg_commander',
      banlistKey: 'commander',
      defaultMaxCopies: 1,
      enforceColorIdentityFrom: 'commander',
      zones: [
        { zone: 'commander', min: 1, max: 1 },
        { zone: 'main', min: 99, max: 99 },
      ],
    },
    {
      id: 'standard',
      system: 'Magic: The Gathering',
      labelKey: 'mtg_standard',
      banlistKey: 'standard',
      defaultMaxCopies: 4,
      zones: [
        { zone: 'main', min: 60, max: null },
        { zone: 'side', min: 0, max: 15 },
      ],
    },
    {
      id: 'modern',
      system: 'Magic: The Gathering',
      labelKey: 'mtg_modern',
      banlistKey: 'modern',
      defaultMaxCopies: 4,
      zones: [
        { zone: 'main', min: 60, max: null },
        { zone: 'side', min: 0, max: 15 },
      ],
    },
    {
      id: 'pioneer',
      system: 'Magic: The Gathering',
      labelKey: 'mtg_pioneer',
      banlistKey: 'pioneer',
      defaultMaxCopies: 4,
      zones: [
        { zone: 'main', min: 60, max: null },
        { zone: 'side', min: 0, max: 15 },
      ],
    },
  ],
  'Pokémon TCG': [
    {
      id: 'standard',
      system: 'Pokémon TCG',
      labelKey: 'pkmn_standard',
      banlistKey: 'standard',
      defaultMaxCopies: 4,
      maxAceSpec: 1,
      zones: [{ zone: 'main', min: 60, max: 60 }],
    },
    {
      id: 'expanded',
      system: 'Pokémon TCG',
      labelKey: 'pkmn_expanded',
      banlistKey: 'expanded',
      defaultMaxCopies: 4,
      maxAceSpec: 1,
      zones: [{ zone: 'main', min: 60, max: 60 }],
    },
  ],
  'One Piece Card Game': [
    {
      id: 'constructed',
      system: 'One Piece Card Game',
      labelKey: 'op_constructed',
      banlistKey: 'constructed',
      defaultMaxCopies: 4,
      enforceColorIdentityFrom: 'leader',
      zones: [
        { zone: 'leader', min: 1, max: 1 },
        { zone: 'main', min: 50, max: 50 },
      ],
    },
  ],
  Lorcana: [
    {
      id: 'core',
      system: 'Lorcana',
      labelKey: 'lorcana_core',
      banlistKey: 'core',
      defaultMaxCopies: 4,
      maxDeckColors: 2,
      zones: [{ zone: 'main', min: 60, max: null }],
    },
  ],
  'Flesh and Blood': [
    {
      id: 'cc',
      system: 'Flesh and Blood',
      labelKey: 'fab_cc',
      banlistKey: 'cc',
      defaultMaxCopies: 3,
      zones: [
        { zone: 'hero', min: 1, max: 1 },
        { zone: 'main', min: 60, max: 80 },
      ],
    },
    {
      id: 'blitz',
      system: 'Flesh and Blood',
      labelKey: 'fab_blitz',
      banlistKey: 'blitz',
      defaultMaxCopies: 2,
      zones: [
        { zone: 'hero', min: 1, max: 1 },
        { zone: 'main', min: 40, max: 52 },
      ],
    },
  ],
  'Star Wars: Unlimited': [
    {
      id: 'premier',
      system: 'Star Wars: Unlimited',
      labelKey: 'swu_premier',
      banlistKey: 'premier',
      defaultMaxCopies: 3,
      zones: [
        { zone: 'leader', min: 1, max: 1 },
        { zone: 'base', min: 1, max: 1 },
        { zone: 'main', min: 50, max: null },
        { zone: 'side', min: 0, max: 10 },
      ],
    },
    {
      id: 'twin_suns',
      system: 'Star Wars: Unlimited',
      labelKey: 'swu_twin_suns',
      banlistKey: 'twin_suns',
      defaultMaxCopies: 1,
      zones: [
        { zone: 'leader', min: 2, max: 2 },
        { zone: 'base', min: 1, max: 1 },
        { zone: 'main', min: 50, max: null },
      ],
    },
  ],
};

export function getFormatSpec(system: TcgSystemId, formatId: string): TcgFormatSpec {
  const list = TCG_FORMAT_SPECS[system] || TCG_FORMAT_SPECS['Magic: The Gathering'];
  return list.find((f) => f.id === formatId) || list[0];
}

export function normalizeCardKey(card: TcgCardItem): string {
  return (card.name || card.id || '').trim().toLowerCase();
}

export function getCardBanStatus(card: TcgCardItem, format: TcgFormatSpec): TcgBanStatus {
  const raw = card.banlist?.[format.banlistKey];
  if (raw === 'banned' || raw === 'forbidden') return 'banned';
  if (raw === 'limited') return 'limited';
  if (raw === 'semi_limited' || raw === 'semi-limited') return 'semi_limited';
  if (raw === 'not_legal') return 'not_legal';
  return 'legal';
}

export function getCardLimitInfo(card: TcgCardItem, format: TcgFormatSpec): TcgCardLimitInfo {
  const banStatus = getCardBanStatus(card, format);
  const allowedZones = new Set(format.zones.map((z) => z.zone));

  let defaultZone: TcgDeckZone = 'main';
  const hint = card.deck_zone_hint as TcgDeckZone | undefined;
  if (hint && allowedZones.has(hint)) {
    defaultZone = hint;
  }

  if (banStatus === 'banned' || banStatus === 'not_legal') {
    return { max: 0, banStatus, defaultZone };
  }
  if (card.is_unlimited_copies) {
    return { max: 99, banStatus: 'legal', defaultZone };
  }
  if (banStatus === 'limited') {
    return { max: Math.min(1, format.defaultMaxCopies), banStatus, defaultZone };
  }
  if (banStatus === 'semi_limited') {
    return { max: Math.min(2, format.defaultMaxCopies), banStatus, defaultZone };
  }
  if (defaultZone === 'commander' || defaultZone === 'leader' || defaultZone === 'base' || defaultZone === 'hero') {
    return { max: 1, banStatus, defaultZone };
  }
  return { max: format.defaultMaxCopies, banStatus, defaultZone };
}

export function getCardTotalCopiesInDeck(entries: TcgDeckCardEntry[], card: TcgCardItem): number {
  const key = normalizeCardKey(card);
  return entries.reduce(
    (sum, e) => (normalizeCardKey(e.card) === key ? sum + e.quantity : sum),
    0
  );
}

export function validateDeck(
  entries: TcgDeckCardEntry[],
  format: TcgFormatSpec
): TcgDeckValidationResult {
  const errors: TcgRuleViolation[] = [];
  const warnings: TcgRuleViolation[] = [];

  const zoneCounts: Record<TcgDeckZone, number> = {
    main: 0,
    extra: 0,
    side: 0,
    commander: 0,
    leader: 0,
    base: 0,
    hero: 0,
  };

  const copiesByName = new Map<string, { card: TcgCardItem; total: number }>();
  const allColorsSet = new Set<string>();
  let aceSpecCount = 0;
  let inkableCount = 0;
  let uninkableCount = 0;

  for (const entry of entries) {
    if (entry.quantity <= 0) continue;
    zoneCounts[entry.zone] = (zoneCounts[entry.zone] || 0) + entry.quantity;

    const key = normalizeCardKey(entry.card);
    const prev = copiesByName.get(key);
    copiesByName.set(key, {
      card: entry.card,
      total: (prev?.total || 0) + entry.quantity,
    });

    for (const col of entry.card.colors || []) {
      if (col) allColorsSet.add(col);
    }
    if (entry.card.is_ace_spec) {
      aceSpecCount += entry.quantity;
    }
    if (format.system === 'Lorcana') {
      if (entry.card.is_inkable) {
        inkableCount += entry.quantity;
      } else {
        uninkableCount += entry.quantity;
      }
    }

    // Check Yu-Gi-Oh! Extra Deck routing
    if (format.system === 'Yu-Gi-Oh!') {
      const isExtraCard = entry.card.deck_zone_hint === 'extra';
      if (isExtraCard && entry.zone === 'main') {
        errors.push({
          code: 'wrong_zone_for_card',
          severity: 'error',
          cardName: entry.card.name,
          zone: 'extra',
        });
      }
      if (!isExtraCard && entry.zone === 'extra') {
        errors.push({
          code: 'wrong_zone_for_card',
          severity: 'error',
          cardName: entry.card.name,
          zone: 'main',
        });
      }
    }
  }

  // 1. Per-card banlist & copy limit validation
  for (const { card, total } of copiesByName.values()) {
    const info = getCardLimitInfo(card, format);
    if (info.banStatus === 'banned') {
      errors.push({
        code: 'card_banned',
        severity: 'error',
        cardName: card.name,
      });
    } else if (info.banStatus === 'not_legal') {
      errors.push({
        code: 'card_not_legal',
        severity: 'error',
        cardName: card.name,
      });
    } else if (total > info.max) {
      if (info.banStatus === 'limited') {
        errors.push({
          code: 'limited_exceeded',
          severity: 'error',
          cardName: card.name,
          current: total,
          limit: 1,
        });
      } else if (info.banStatus === 'semi_limited') {
        errors.push({
          code: 'semi_limited_exceeded',
          severity: 'error',
          cardName: card.name,
          current: total,
          limit: 2,
        });
      } else {
        errors.push({
          code: 'copy_limit_exceeded',
          severity: 'error',
          cardName: card.name,
          current: total,
          limit: info.max,
        });
      }
    }
  }

  // 2. Zone min/max size checks
  for (const zr of format.zones) {
    const count = zoneCounts[zr.zone] || 0;
    if (count < zr.min) {
      errors.push({
        code: 'zone_min_not_met',
        severity: 'error',
        zone: zr.zone,
        current: count,
        limit: zr.min,
      });
    }
    if (zr.max !== null && count > zr.max) {
      errors.push({
        code: 'zone_max_exceeded',
        severity: 'error',
        zone: zr.zone,
        current: count,
        limit: zr.max,
      });
    }
  }

  // 3. Color identity check (MTG Commander & One Piece Leader)
  if (format.enforceColorIdentityFrom) {
    const anchorEntries = entries.filter(
      (e) => e.zone === format.enforceColorIdentityFrom && e.quantity > 0
    );
    if (anchorEntries.length > 0) {
      const allowedColors = new Set<string>();
      for (const ae of anchorEntries) {
        for (const c of ae.card.colors || []) {
          allowedColors.add(c);
        }
      }
      for (const entry of entries) {
        if (entry.zone === format.enforceColorIdentityFrom || entry.quantity <= 0) continue;
        const cardColors = entry.card.colors || [];
        const invalidColor = cardColors.find((c) => !allowedColors.has(c));
        if (invalidColor) {
          errors.push({
            code: 'color_identity_mismatch',
            severity: 'error',
            cardName: entry.card.name,
            detail: invalidColor,
          });
        }
      }
    }
  }

  // 4. Max deck colors (Disney Lorcana max 2 Ink colors)
  if (format.maxDeckColors && allColorsSet.size > format.maxDeckColors) {
    errors.push({
      code: 'too_many_ink_colors',
      severity: 'error',
      current: allColorsSet.size,
      limit: format.maxDeckColors,
      detail: Array.from(allColorsSet).join(', '),
    });
  }

  // 5. ACE SPEC limit (Pokémon TCG max 1 ACE SPEC total)
  if (format.maxAceSpec && aceSpecCount > format.maxAceSpec) {
    errors.push({
      code: 'ace_spec_limit',
      severity: 'error',
      current: aceSpecCount,
      limit: format.maxAceSpec,
    });
  }

  const totalCards = Object.values(zoneCounts).reduce((a, b) => a + b, 0);

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    zoneCounts,
    totalCards,
    activeColors: Array.from(allColorsSet),
    inkableCount,
    uninkableCount,
  };
}

export function formatDeckAsPlainText(
  name: string,
  format: TcgFormatSpec,
  entries: TcgDeckCardEntry[],
  zoneLabels: Record<TcgDeckZone, string>
): string {
  const lines: string[] = [`// ${name} — ${format.system} (${format.id.toUpperCase()})`, ''];
  for (const zr of format.zones) {
    const zEntries = entries.filter((e) => e.zone === zr.zone && e.quantity > 0);
    if (zEntries.length === 0) continue;
    const count = zEntries.reduce((s, e) => s + e.quantity, 0);
    lines.push(`=== ${zoneLabels[zr.zone]} (${count}) ===`);
    for (const e of zEntries) {
      lines.push(`${e.quantity}x ${e.card.name}`);
    }
    lines.push('');
  }
  return lines.join('\n').trim();
}
