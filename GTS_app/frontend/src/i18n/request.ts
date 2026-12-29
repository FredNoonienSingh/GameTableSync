import { getRequestConfig } from 'next-intl/server';
import { routing } from './routing';

const loadMsg = async (locale: string, relPath: string) =>
  import(`../../messages/${locale}/${relPath}`)
    .catch(() => import(`../../messages/en/${relPath}`))
    .catch(() => import(`../../messages/de/${relPath}`));

export default getRequestConfig(async ({ requestLocale }) => {
  let locale = await requestLocale;
  if (!locale || !routing.locales.includes(locale as any)) {
    locale = routing.defaultLocale;
  }

  const [
    baseMessages,
    Account,
    Billing,
    Games,
    SudoAdmin,
    Storefront,
    ClubManager,
    DashboardHub,
    Staff,
    Companions,
    BattleCompanion40k,
    BattleCompanionMtg,
    Leagues,
  ] = await Promise.all([
    import(`../messages/${locale}.json`)
      .catch(() => import('../messages/en.json'))
      .catch(() => import('../messages/de.json')),
    loadMsg(locale, 'Account.json'),
    loadMsg(locale, 'Billing.json'),
    loadMsg(locale, 'Games.json'),
    loadMsg(locale, 'SudoAdmin.json'),
    loadMsg(locale, 'Storefront.json'),
    loadMsg(locale, 'ClubManager.json'),
    loadMsg(locale, 'DashboardHub.json'),
    loadMsg(locale, 'Staff.json'),
    loadMsg(locale, 'Companions.json'),
    loadMsg(locale, 'BattleCompanion40k.json'),
    loadMsg(locale, 'BattleCompanionMtg.json'),
    loadMsg(locale, 'Leagues.json'),
  ]);

  return {
    locale,
    messages: {
      ...baseMessages.default,
      Account: {
        ...(baseMessages.default?.Account || {}),
        ...Account.default,
      },
      Billing: {
        ...(baseMessages.default?.Billing || {}),
        ...Billing.default,
      },
      Games: {
        ...(baseMessages.default?.Games || {}),
        ...Games.default,
      },
      SudoAdmin: {
        ...(baseMessages.default?.SudoAdmin || {}),
        ...SudoAdmin.default,
      },
      Storefront: {
        ...(baseMessages.default?.Storefront || {}),
        ...Storefront.default,
      },
      ClubManager: {
        ...(baseMessages.default?.ClubManager || {}),
        ...ClubManager.default,
      },
      DashboardHub: {
        ...(baseMessages.default?.DashboardHub || {}),
        ...DashboardHub.default,
      },
      Staff: {
        ...(baseMessages.default?.Staff || {}),
        ...Staff.default,
      },
      Companions: {
        ...(baseMessages.default?.Companions || {}),
        ...Companions.default,
      },
      BattleCompanion40k: {
        ...(baseMessages.default?.BattleCompanion40k || {}),
        ...BattleCompanion40k.default,
      },
      BattleCompanionMtg: {
        ...(baseMessages.default?.BattleCompanionMtg || {}),
        ...BattleCompanionMtg.default,
      },
      Leagues: {
        ...(baseMessages.default?.Leagues || {}),
        ...Leagues.default,
      },
    },
  };
})