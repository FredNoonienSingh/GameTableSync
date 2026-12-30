import {
  fetchBackendJson,
  OG_CONTENT_TYPE,
  OG_IMAGE_SIZE,
  renderOgCard,
} from '../../../../lib/ogHelpers';

export const size = OG_IMAGE_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const runtime = 'nodejs';

interface PublicClubOg {
  name?: string;
  description?: string | null;
  is_virtual?: boolean;
  opening_hours_on_request?: boolean;
  address?: { city?: string | null; country?: string | null } | null;
  game_systems?: string[];
  members_count?: number;
  tables?: unknown[];
  tournaments?: unknown[];
  campaigns?: unknown[];
}

export default async function StoreOpenGraphImage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { slug } = await params;
  const club = await fetchBackendJson<PublicClubOg>(
    `/api/clubs/${encodeURIComponent(slug)}/public`
  );

  const city = club?.address?.city;
  const subtitle = club?.is_virtual
    ? 'Online / Virtual Community'
    : [city, club?.address?.country].filter(Boolean).join(', ') || 'Tabletop, TCG & RPG Store';

  const chips: string[] = [];
  if (club?.tables?.length && !club?.is_virtual) {
    chips.push(`${club.tables.length} Tables`);
  }
  if (club?.members_count) {
    chips.push(`${club.members_count} Members`);
  }
  if (club?.tournaments?.length) {
    chips.push(`${club.tournaments.length} Tournaments`);
  }
  if (club?.campaigns?.length) {
    chips.push(`${club.campaigns.length} Campaigns`);
  }
  for (const sys of (club?.game_systems || []).slice(0, Math.max(0, 5 - chips.length))) {
    chips.push(sys);
  }

  return renderOgCard({
    accentColor: '#1864ff',
    eyebrow: club?.is_virtual ? 'VIRTUAL CLUB' : 'STORE & CLUB',
    statusBadge: club?.opening_hours_on_request ? 'ON REQUEST' : 'OPEN ON GTS',
    title: club?.name || slug,
    subtitle,
    description:
      club?.description ||
      'Book gaming tables, join pickup games, tournaments, seasonal leagues, and campaigns.',
    chips,
    footerLeft: (club?.game_systems || []).slice(0, 3).join(' · ') || 'Storefront & Table Booking',
  });
}
