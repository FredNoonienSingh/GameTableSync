import type { Metadata } from 'next';
import {
  fetchBackendJson,
  formatOgDate,
  getPublicSiteOrigin,
  truncateText,
} from '../../../../lib/ogHelpers';

interface TournamentMeta {
  name?: string;
  system?: string;
  format_type?: string | null;
  pairing_system?: string;
  schedule_mode?: string;
  is_virtual?: boolean;
  status?: string;
  start_date?: string | null;
  participants_count?: number;
  max_players?: number;
  club?: { name?: string | null } | null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<Metadata> {
  const { locale, id } = await params;
  const tourney = await fetchBackendJson<TournamentMeta>(
    `/api/tournaments/${encodeURIComponent(id)}`
  );

  const origin = getPublicSiteOrigin();
  const canonicalUrl = `${origin}/${locale}/tournaments/${encodeURIComponent(id)}`;
  const name = tourney?.name || 'Tournament';
  const system = tourney?.system || '';
  const pairing = (tourney?.pairing_system || 'swiss').toUpperCase();
  const slots =
    typeof tourney?.participants_count === 'number' && typeof tourney?.max_players === 'number'
      ? `${tourney.participants_count}/${tourney.max_players} Players`
      : null;
  const dateStr = formatOgDate(tourney?.start_date, locale);

  const title = `${name}${system ? ` · ${system}` : ''} | GameTableSync`;
  const description = truncateText(
    [
      tourney?.format_type,
      pairing,
      slots,
      tourney?.is_virtual ? 'Online / Virtual' : tourney?.club?.name,
      dateStr,
    ]
      .filter(Boolean)
      .join(' · ') || 'Organized Play Tournament on GameTableSync',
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

export default function TournamentDetailLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
