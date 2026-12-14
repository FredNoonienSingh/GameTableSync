import { permanentRedirect } from 'next/navigation';

const DOCS_ALIAS_MAP: Record<string, string> = {
  'discord-setup': 'discord-bot',
  'discord-bot': 'discord-bot',
  discord: 'discord-bot',
  storefront: 'club-storefront',
  'club-storefront': 'club-storefront',
  'club-setup': 'club-setup',
  'club-tables': 'club-tables',
  tables: 'club-tables',
  'club-operations': 'club-operations',
  shifts: 'club-operations',
  banlist: 'club-operations',
  clubs: 'club-setup',
  'getting-started': 'getting-started',
  'pickup-games': 'pickup-games',
  games: 'pickup-games',
  'organized-play': 'organized-play',
  tournaments: 'organized-play',
  campaigns: 'organized-play',
  deckbuilders: 'deckbuilders',
  deckbuilder: 'deckbuilders',
  tcg: 'deckbuilders',
  companions: 'companions',
  wargaming: 'companions',
  rpg: 'companions',
  necromunda: 'companions',
  'newrecruit-import': 'companions',
  features: 'features',
};

export default async function DocsSubpathAliasPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string[] }>;
}) {
  const { locale, slug } = await params;
  const first = (slug?.[0] || '').toLowerCase();
  const target = DOCS_ALIAS_MAP[first];
  permanentRedirect(
    target ? `/${locale}/documentation/${target}` : `/${locale}/documentation`
  );
}
