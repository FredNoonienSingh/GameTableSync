import { redirect } from 'next/navigation';
import { getLegalPageUrl } from '../../../lib/legalUrl';

export default async function PrivacyRedirectPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  redirect(getLegalPageUrl(locale, 'privacy'));
}
