import {
  fetchBackendJson,
  formatOgDate,
  OG_CONTENT_TYPE,
  OG_IMAGE_SIZE,
  renderOgCard,
} from '../../../../lib/ogHelpers';

export const size = OG_IMAGE_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const runtime = 'nodejs';

interface TournamentOg {
  name?: string;
  system?: string;
  format_type?: string | null;
  pairing_system?: string;
  schedule_mode?: string;
  round_duration_days?: number;
  round_duration_hours?: number;
  is_virtual?: boolean;
  status?: string;
  start_date?: string | null;
  participants_count?: number;
  max_players?: number;
  club?: { name?: string | null } | null;
}

export default async function TournamentOpenGraphImage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  const tourney = await fetchBackendJson<TournamentOg>(
    `/api/tournaments/${encodeURIComponent(id)}`
  );

  const pairing = (tourney?.pairing_system || 'swiss').toLowerCase() === 'ko' ? 'KO Bracket' : 'Swiss System';
  const mode =
    tourney?.schedule_mode === 'async'
      ? `${tourney.round_duration_days || 7}d Async`
      : `${tourney?.round_duration_hours || 3}h Live`;
  const dateStr = formatOgDate(tourney?.start_date, locale);

  const chips: string[] = [];
  if (tourney?.format_type) chips.push(tourney.format_type);
  chips.push(pairing);
  chips.push(mode);
  if (typeof tourney?.participants_count === 'number' && typeof tourney?.max_players === 'number') {
    chips.push(`${tourney.participants_count} / ${tourney.max_players} Players`);
  }
  chips.push(tourney?.is_virtual ? 'Online / Virtual' : 'In-Person');

  return renderOgCard({
    accentColor: '#f59f00',
    eyebrow: 'TOURNAMENT',
    statusBadge: tourney?.status || 'ORGANIZED PLAY',
    title: tourney?.name || 'GameTableSync Tournament',
    subtitle: [tourney?.system, dateStr].filter(Boolean).join(' · ') || 'Competitive Organized Play',
    description: `Join the ${pairing} tournament on GameTableSync — live pairings, match hand-ins, and ELO-ranked standings.`,
    chips,
    footerLeft: tourney?.club?.name ? `Hosted by ${tourney.club.name}` : 'Competitive Organized Play',
  });
}
