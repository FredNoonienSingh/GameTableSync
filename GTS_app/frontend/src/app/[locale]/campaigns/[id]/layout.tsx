import type { Metadata } from 'next';
import {
  fetchBackendJson,
  getPublicSiteOrigin,
  truncateText,
} from '../../../../lib/ogHelpers';

interface CampaignMeta {
  name?: string;
  system?: string;
  category?: string;
  campaign_type?: string | null;
  setting?: string | null;
  session_cadence?: string | null;
  description?: string | null;
  status?: string;
  is_virtual?: boolean;
  current_chapter?: number;
  total_chapters?: number;
  participants_count?: number;
  max_players?: number;
  dm_name?: string | null;
  club?: { name?: string | null } | null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<Metadata> {
  const { locale, id } = await params;
  const campaign = await fetchBackendJson<CampaignMeta>(
    `/api/campaigns/${encodeURIComponent(id)}`
  );

  const origin = getPublicSiteOrigin();
  const canonicalUrl = `${origin}/${locale}/campaigns/${encodeURIComponent(id)}`;
  const name = campaign?.name || 'Campaign';
  const system = campaign?.system || '';
  const chapter =
    typeof campaign?.current_chapter === 'number' && typeof campaign?.total_chapters === 'number'
      ? `Chapter ${campaign.current_chapter}/${campaign.total_chapters}`
      : null;
  const slots =
    typeof campaign?.participants_count === 'number' && typeof campaign?.max_players === 'number'
      ? `${campaign.participants_count}/${campaign.max_players} Players`
      : null;

  const fallbackDesc = [
    campaign?.campaign_type,
    campaign?.setting,
    chapter,
    slots,
    campaign?.club?.name,
  ]
    .filter(Boolean)
    .join(' · ');

  const title = `${name}${system ? ` · ${system}` : ''} | GameTableSync`;
  const description = truncateText(
    campaign?.description || fallbackDesc || 'Narrative Campaign on GameTableSync',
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

export default function CampaignDetailLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
