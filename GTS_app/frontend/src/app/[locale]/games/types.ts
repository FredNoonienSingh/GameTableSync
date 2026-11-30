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
  is_outpost?: boolean;
  categories?: string[];
  membership_status?: 'Pending' | 'Approved' | null;
  is_owner_or_staff?: boolean;
}

export interface ApiGame extends Omit<UIGame, 'id' | 'created_by_id' | 'players'> {
  id: string;
  created_by_id: string;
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

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function authHeaders(token: string | null): HeadersInit {
  return token
    ? { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
    : { 'Content-Type': 'application/json' };
}
