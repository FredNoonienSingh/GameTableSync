'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import {
  SUPPORTED_TCG_SYSTEMS,
  TcgAccountHubView,
  type SavedTcgDeckSummary,
  type TcgSystemId,
} from '@gts/ui';
import { useAuth } from '../../../../../context/AuthContext';
import { getDocsPageUrl } from '../../../../../lib/legalUrl';

export default function AccountSystemsTcgPage() {
  const locale = useLocale();
  const searchParams = useSearchParams();
  const t = useTranslations('Account.systems.tcg');
  const tDb = useTranslations('Account.systems.tcg.deckbuilder');
  const { token } = useAuth();

  const [savedDecks, setSavedDecks] = useState<SavedTcgDeckSummary[]>([]);

  const requestedTab = searchParams.get('tab');
  const initialSystem: TcgSystemId =
    requestedTab && SUPPORTED_TCG_SYSTEMS.includes(requestedTab as TcgSystemId)
      ? (requestedTab as TcgSystemId)
      : 'Magic: The Gathering';

  const getActiveToken = useCallback(
    () =>
      token ||
      (typeof window !== 'undefined' ? localStorage.getItem('token') : null),
    [token]
  );

  const loadDecks = useCallback(async () => {
    const activeToken = getActiveToken();
    if (!activeToken) return;
    try {
      const res = await fetch('/api/decks', {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) setSavedDecks(data);
      }
    } catch {
      // ignore
    }
  }, [getActiveToken]);

  useEffect(() => {
    loadDecks();
  }, [loadDecks]);

  const handleDeleteDeck = useCallback(
    async (deckId: string) => {
      const activeToken = getActiveToken();
      if (!activeToken) return false;
      const res = await fetch(`/api/armylists/${deckId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (!res.ok) return false;
      await loadDecks();
      return true;
    },
    [getActiveToken, loadDecks]
  );

  const buildNewDeckHref = (sys: TcgSystemId) =>
    `/${locale}/deckbuilder?system=${encodeURIComponent(sys)}`;

  const buildEditDeckHref = (sys: TcgSystemId, deckId: string) =>
    `/${locale}/deckbuilder?system=${encodeURIComponent(sys)}&deckId=${encodeURIComponent(deckId)}`;

  return (
    <TcgAccountHubView
      savedDecks={savedDecks}
      initialSystem={initialSystem}
      buildNewDeckHref={buildNewDeckHref}
      buildEditDeckHref={buildEditDeckHref}
      onDeleteDeck={handleDeleteDeck}
      docsHref={getDocsPageUrl(locale, 'deckbuilders')}
      docsLabel={t('docsGuide')}
      labels={{
        eyebrow: t('badge'),
        title: t('title'),
        subtitle: t('subtitle'),
        newDeckTileLabel: t('hub.newDeckTileLabel'),
        newDeckTileHint: t('hub.newDeckTileHint'),
        deleteDeckBtn: tDb('deleteDeckBtn'),
        decksCountUnit: t('hub.decksCountUnit'),
        cardsCountUnit: t('hub.cardsCountUnit'),
        legalBadge: tDb('legalBadge'),
        illegalBadge: tDb('illegalBadge'),
        formats: {
          ygo_tcg: tDb('formats.ygo_tcg'),
          ygo_ocg: tDb('formats.ygo_ocg'),
          mtg_commander: tDb('formats.mtg_commander'),
          mtg_standard: tDb('formats.mtg_standard'),
          mtg_modern: tDb('formats.mtg_modern'),
          mtg_pioneer: tDb('formats.mtg_pioneer'),
          pkmn_standard: tDb('formats.pkmn_standard'),
          pkmn_expanded: tDb('formats.pkmn_expanded'),
          op_constructed: tDb('formats.op_constructed'),
          lorcana_core: tDb('formats.lorcana_core'),
          fab_cc: tDb('formats.fab_cc'),
          fab_blitz: tDb('formats.fab_blitz'),
          swu_premier: tDb('formats.swu_premier'),
          swu_twin_suns: tDb('formats.swu_twin_suns'),
        },
      }}
    />
  );
}
