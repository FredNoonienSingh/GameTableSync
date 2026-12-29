import type { Metadata } from 'next';
import {
  fetchBackendJson,
  getPublicSiteOrigin,
  truncateText,
} from '../../../../lib/ogHelpers';

interface PublicClubMeta {
  name?: string;
  slug?: string;
  description?: string | null;
  is_virtual?: boolean;
  opening_hours_on_request?: boolean;
  address?: { city?: string | null; country?: string | null } | null;
  game_systems?: string[];
  members_count?: number;
  tables?: unknown[];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const club = await fetchBackendJson<PublicClubMeta>(
    `/api/clubs/${encodeURIComponent(slug)}/public`
  );

  const origin = getPublicSiteOrigin();
  const canonicalUrl = `${origin}/${locale}/s/${encodeURIComponent(slug)}`;
  const name = club?.name || slug;
  const city = club?.address?.city;
  const systems = (club?.game_systems || []).slice(0, 3).join(', ');
  const venueLabel = club?.is_virtual ? 'Online / Virtual' : city || '';

  const fallbackDesc = [
    venueLabel,
    systems ? `Systems: ${systems}` : null,
    club?.tables?.length ? `${club.tables.length} Tables` : null,
    'GameTableSync',
  ]
    .filter(Boolean)
    .join(' · ');

  const title = `${name}${venueLabel ? ` (${venueLabel})` : ''} | GameTableSync`;
  const description = truncateText(club?.description || fallbackDesc, 160);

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

export default function StorefrontLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
