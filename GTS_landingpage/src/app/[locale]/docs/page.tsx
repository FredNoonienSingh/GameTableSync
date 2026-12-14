import { permanentRedirect } from 'next/navigation';

export default async function DocsAliasPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  permanentRedirect(`/${locale}/documentation`);
}
