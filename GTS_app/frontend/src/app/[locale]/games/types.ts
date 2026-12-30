import { type GameFilterValues, type UIGame } from '@gts/ui';
import { type GameCategory } from '../../../lib/gameCategory';

export type GamesScope = 'open' | 'mine';

export interface GamesBoardProps {
  scope?: GamesScope;
  category?: GameCategory;
}

export interface SystemRestrictionOptionDto {
  id: string;
  value: string;
  label: string;
  label_en?: string;
  label_de?: string;
  sort_order: number;
}

export interface SystemRestrictionDefDto {
  id: string;
  key: string;
  label: string;
  label_en?: string;
  label_de?: string;
  field_type: 'boolean' | 'select' | 'number' | 'text';
  default_value: string | null;
  is_required: boolean;
  sort_order: number;
  options: SystemRestrictionOptionDto[];
}

export interface GameSystemConfigDto {
  id: string;
  name: string;
  category: GameCategory;
  uses_points: boolean;
  default_points: number | null;
  uses_army_lists: boolean;
  is_active: boolean;
  restrictions: SystemRestrictionDefDto[];
}

export interface ClubDirectoryItem {
  id: string;
  name: string;
  slug: string;
  tier: string;
  is_private?: boolean;
  is_virtual?: boolean;
  opening_hours_on_request?: boolean;
  allow_virtual_games?: boolean;
  accepts_virtual_games?: boolean;
  is_outpost?: boolean;
  categories?: string[];
  game_systems?: string[];
  membership_status?: 'Pending' | 'Approved' | null;
  is_owner_or_staff?: boolean;
}

export interface ApiGame extends Omit<UIGame, 'id' | 'created_by_id' | 'players'> {
  id: string;
  created_by_id: string;
  end_time?: string | null;
  is_virtual: boolean;
  category?: string;
  uses_points?: boolean;
  points?: number | null;
  players: Array<UIGame['players'][number] & { user_id: string }>;
}

export interface ArmyListOption {
  id: string;
  name: string;
  system?: string;
  faction?: string;
  points?: number;
}

export const EMPTY_FILTERS: GameFilterValues = {
  system: null,
  venue: 'all',
  maxPoints: '',
  dateFrom: '',
  dateTo: '',
  sortBy: 'soonest',
  restrictions: {},
};

export const HEADER_KEYS: Record<string, string> = {
  open: 'headerOpen',
  mine: 'headerMine',
  wargaming: 'headerWargaming',
  tcg: 'headerTcg',
  rpg: 'headerRpg',
};

export { haversineKm } from '../../../lib/geo';
export { authHeaders } from '../../../lib/apiClient';
