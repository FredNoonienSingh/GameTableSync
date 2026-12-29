import type { Metadata } from 'next';
import {
  fetchBackendJson,
  formatOgDate,
  getPublicSiteOrigin,
  truncateText,
} from '../../../../../lib/ogHelpers';

interface GameMeta {
  id?: string;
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
  players?: Array<{ display_name?: string; army?: string | null }>;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<Metadata> {
  const { locale, id } = await params;
  const game = await fetchBackendJson<GameMeta>(`/api/games/${encodeURIComponent(id)}`);

  const origin = getPublicSiteOrigin();
  const canonicalUrl = `${origin}/${locale}/games/match/${encodeURIComponent(id)}`;
  const system = game?.system || 'Pickup Game';
  const format = game?.format_type || '';
  const points =
    game?.uses_points !== false && typeof game?.points === 'number' && game.points > 0
      ? `${game.points} pts`
      : null;
  const dateStr = formatOgDate(game?.start_time, locale);
  const place = game?.is_virtual
    ? 'Online / Virtual'
    : [game?.club_name, game?.club_city].filter(Boolean).join(', ');
  const host = game?.players?.[0]?.display_name;

  const title = `${system}${format ? ` (${format})` : ''}${points ? ` · ${points}` : ''} | GameTableSync`;
  const description = truncateText(
    game?.description ||
      [
        host ? `Host: ${host}` : null,
        place || null,
        dateStr || null,
        game?.status ? `Status: ${game.status}` : null,
      ]
        .filter(Boolean)
        .join(' · ') ||
      'Open Pickup Game challenge on GameTableSync',
    160
  );

  return {
    title,
    description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: 'GameTableSync',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  };
}

export default function SharedGameLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
