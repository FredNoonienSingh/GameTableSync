import { redirect } from 'next/navigation';

export default async function LegacyGameFinderRedirect({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  redirect(`/${locale}/games`);
}
