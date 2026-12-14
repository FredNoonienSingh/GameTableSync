import { getRequestConfig } from 'next-intl/server';
import { notFound } from 'next/navigation';

const locales = ['de', 'en', 'fr', 'pl'];

const loadMsg = async (locale: string, relPath: string) =>
  import(`../../messages/${locale}/${relPath}`).catch(
    () => import(`../../messages/de/${relPath}`)
  );

export default getRequestConfig(async ({ requestLocale }) => {
  const locale = await requestLocale;
  if (!locale || !locales.includes(locale)) notFound();

  const [intro, features, subpages,
      pricing, common, imprint,
      privacy, terms, PlayersPage,
      BattleCompanion40k, BattleCompanionMtg, docs, blog, faq, uiComponents
    ] = await Promise.all([
    loadMsg(locale, 'intro.json'),
    loadMsg(locale, 'features.json'),
    loadMsg(locale, 'subpages.json'),
    loadMsg(locale, 'pricing.json'),
    loadMsg(locale, 'common.json'),
    loadMsg(locale, 'legal/imprint.json'),
    loadMsg(locale, 'legal/privacy.json'),
    loadMsg(locale, 'legal/terms.json'),
    loadMsg(locale, 'PlayersPage.json'),
    loadMsg(locale, 'BattleCompanion40k.json'),
    loadMsg(locale, 'BattleCompanionMtg.json'),
    loadMsg(locale, 'docs.json'),
    loadMsg(locale, 'blog.json'),
    loadMsg(locale, 'faq.json'),
    loadMsg(locale, 'uiComponents.json'),
  ]);

  return {
    locale,
    messages: {
      HomePage: {
        ...intro.default,
        ...features.default,
        ...subpages.default,
      },
      ImprintPage:{
        ...imprint.default,
      },
      PrivacyPage:{
        ...privacy.default,
      },
      TermsPage:{
        ...terms.default,
      },
      PricingPage:{
        ...pricing.default,
      },
      Common: {
        ...common.default,
      },
      PlayersPage: {
        ...PlayersPage.default,
      },
      BattleCompanion40k: {
        ...BattleCompanion40k.default,
      },
      BattleCompanionMtg: {
        ...BattleCompanionMtg.default,
      },
      DocsPage: {
        ...docs.default,
      },
      BlogPage: {
        ...blog.default,
      },
      FaqSection: {
        ...faq.default,
      },
      ...uiComponents.default,
    },
  };
});