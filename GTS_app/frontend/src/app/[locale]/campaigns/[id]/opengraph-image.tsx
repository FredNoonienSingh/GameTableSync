import {
  fetchBackendJson,
  OG_CONTENT_TYPE,
  OG_IMAGE_SIZE,
  renderOgCard,
} from '../../../../lib/ogHelpers';

export const size = OG_IMAGE_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const runtime = 'nodejs';

interface CampaignOg {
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

export default async function CampaignOpenGraphImage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { id } = await params;
  const campaign = await fetchBackendJson<CampaignOg>(
    `/api/campaigns/${encodeURIComponent(id)}`
  );

  const chips: string[] = [];
  if (campaign?.campaign_type) chips.push(campaign.campaign_type);
  if (
    typeof campaign?.current_chapter === 'number' &&
    typeof campaign?.total_chapters === 'number'
  ) {
    chips.push(`Chapter ${campaign.current_chapter} / ${campaign.total_chapters}`);
  }
  if (
    typeof campaign?.participants_count === 'number' &&
    typeof campaign?.max_players === 'number'
  ) {
    chips.push(`${campaign.participants_count} / ${campaign.max_players} Players`);
  }
  if (campaign?.session_cadence) chips.push(campaign.session_cadence);
  chips.push(campaign?.is_virtual ? 'Online / Virtual' : 'In-Person');

  const subtitle = [campaign?.system, campaign?.setting].filter(Boolean).join(' · ');
  const footerParts = [
    campaign?.club?.name ? `Hosted by ${campaign.club.name}` : null,
    campaign?.dm_name ? `GM: ${campaign.dm_name}` : null,
  ].filter(Boolean);

  return renderOgCard({
    accentColor: '#a855f7',
    eyebrow: campaign?.category === 'rpg' ? 'RPG CAMPAIGN' : 'NARRATIVE CAMPAIGN',
    statusBadge: campaign?.status || 'CAMPAIGN',
    title: campaign?.name || 'GameTableSync Campaign',
    subtitle: subtitle || 'Organized Play — Narrative Campaign',
    description:
      campaign?.description ||
      'Follow chapters, chronicles, rosters, and sessions live on GameTableSync.',
    chips,
    footerLeft: footerParts.join(' · ') || 'Organized Play — Narrative',
  });
}
