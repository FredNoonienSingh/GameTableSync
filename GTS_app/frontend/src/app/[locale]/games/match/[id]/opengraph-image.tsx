import {
  fetchBackendJson,
  formatOgDate,
  OG_CONTENT_TYPE,
  OG_IMAGE_SIZE,
  renderOgCard,
} from '../../../../../lib/ogHelpers';

export const size = OG_IMAGE_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const runtime = 'nodejs';

interface GameOg {
  system?: string;
  format_type?: string | null;
  points?: number | null;
  uses_points?: boolean;
  status?: string;
  start_time?: string | null;
  is_virtual?: boolean;
  club_name?: string | null;
  club_city?: string | null;
  description?: string | null;
  players?: Array<{ display_name?: string; army?: string | null; team?: string | null }>;
}

export default async function GameOpenGraphImage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  const game = await fetchBackendJson<GameOg>(`/api/games/${encodeURIComponent(id)}`);

  const points =
    game?.uses_points !== false && typeof game?.points === 'number' && game.points > 0
      ? `${game.points} PTS`
      : null;
  const dateStr = formatOgDate(game?.start_time, locale);
  const place = game?.is_virtual
    ? 'Online / Virtual'
    : [game?.club_name, game?.club_city].filter(Boolean).join(', ') || 'Store / Club Table';

  const players = game?.players || [];
  const p1 = players[0];
  const p2 = players[1];
  const leftSlot = p1
    ? `${p1.display_name || 'Host'}${p1.army ? ` (${p1.army})` : ''}`
    : 'Open Slot';
  const rightSlot = p2
    ? `${p2.display_name || 'Challenger'}${p2.army ? ` (${p2.army})` : ''}`
    : 'Open Challenger Slot';

  const chips: string[] = [];
  if (game?.format_type) chips.push(game.format_type);
  if (points) chips.push(points);
  if (dateStr) chips.push(dateStr);
  chips.push(place);

  return renderOgCard({
    accentColor: '#29d4ff',
    eyebrow: 'PICKUP GAME',
    statusBadge: game?.status || 'OPEN',
    title: game?.system || 'Pickup Game Challenge',
    subtitle: [game?.format_type, points, dateStr].filter(Boolean).join(' · ') || 'Find & Join Matches',
    highlightRow: {
      left: leftSlot,
      center: 'VS',
      right: rightSlot,
    },
    chips,
    footerLeft: game?.club_name ? `Venue: ${game.club_name}` : place,
  });
}
