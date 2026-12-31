/**
 * Maps a game system name to a broad category.
 * Mirrors infer_table_category() in GTS_app/backend/models/club.py
 * (backend "tabletop" == frontend "wargaming").
 */
export type GameCategorySlug = 'wargaming' | 'tcg' | 'rpg';

const TCG_KEYWORDS = [
  'magic',
  'mtg',
  'pokémon',
  'pokemon',
  'yu-gi-oh',
  'yugioh',
  'one piece',
  'lorcana',
  'flesh and blood',
  'star wars: unlimited',
  'tcg',
];

const RPG_KEYWORDS = [
  'd&d',
  'dungeons',
  'pathfinder',
  'call of cthulhu',
  'shadowrun',
  'warhammer fantasy roleplay',
  'pen & paper',
  'rpg',
];

export function inferGameCategory(system: string | null | undefined): GameCategorySlug {
  const s = (system || '').toLowerCase().trim();
  if (TCG_KEYWORDS.some((k) => s.includes(k))) return 'tcg';
  if (RPG_KEYWORDS.some((k) => s.includes(k))) return 'rpg';
  return 'wargaming';
}

export const GAME_CATEGORIES: GameCategorySlug[] = ['wargaming', 'tcg', 'rpg'];
