'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { Container } from '@mantine/core';
import {
  AnimatedBackground,
  AppHeader,
  SUPPORTED_TCG_SYSTEMS,
  TcgDeckbuilderStudio,
  type SavedTcgDeckSummary,
  type TcgCardItem,
  type TcgDeckCardEntry,
  type TcgSearchFilters,
  type TcgSystemId,
} from '@gts/ui';
import { useAuth } from '../../../context/AuthContext';
import { getAuthToken } from '../../../lib/apiClient';
import { getDocsPageUrl } from '../../../lib/legalUrl';

function resolveTcgSystemParam(raw: string | null): TcgSystemId {
  if (!raw) return 'Magic: The Gathering';
  const trimmed = raw.trim();
  if (SUPPORTED_TCG_SYSTEMS.includes(trimmed as TcgSystemId)) {
    return trimmed as TcgSystemId;
  }
  const low = trimmed.toLowerCase();
  if (low.includes('lorcana')) return 'Lorcana';
  if (low.includes('magic') || low === 'mtg') return 'Magic: The Gathering';
  if (low.includes('yu-gi-oh') || low.includes('yugioh')) return 'Yu-Gi-Oh!';
  if (low.includes('pok') || low.includes('ptcg')) return 'Pokémon TCG';
  if (low.includes('one piece') || low === 'optcg') return 'One Piece Card Game';
  if (low.includes('flesh') || low === 'fab') return 'Flesh and Blood';
  if (low.includes('unlimited') || low === 'swu') return 'Star Wars: Unlimited';
  return 'Magic: The Gathering';
}

export default function FullPageTcgDeckbuilderPage() {
  const locale = useLocale();
  const searchParams = useSearchParams();
  const t = useTranslations('Account.systems.tcg.deckbuilder');
  const tTcg = useTranslations('Account.systems.tcg');
  const tHub = useTranslations('Account.systems.tcg.hub');
  const { token } = useAuth();

  const requestedSystem = searchParams.get('system');
  const requestedDeckId = searchParams.get('deckId');

  const initialSystem: TcgSystemId = resolveTcgSystemParam(requestedSystem);

  const [savedDecks, setSavedDecks] = useState<SavedTcgDeckSummary[]>([]);

  const getActiveToken = useCallback(
    () => token || getAuthToken(),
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

  const handleSearchCards = useCallback(
    async (
      system: string,
      query: string,
      filters?: TcgSearchFilters
    ): Promise<{ cards: TcgCardItem[]; source_mode: 'live' | 'curated' }> => {
      const params = new URLSearchParams({ system, q: query, limit: '48' });
      if (filters?.cardType && filters.cardType !== 'all') params.set('card_type', filters.cardType);
      if (filters?.attribute) params.set('attribute', filters.attribute);
      if (filters?.race) params.set('race', filters.race);
      if (filters?.level) params.set('level', filters.level);
      if (filters?.atkMin) params.set('atk_min', filters.atkMin);
      if (filters?.atkMax) params.set('atk_max', filters.atkMax);
      if (filters?.defMin) params.set('def_min', filters.defMin);
      if (filters?.defMax) params.set('def_max', filters.defMax);
      if (filters?.color) params.set('color', filters.color);
      if (filters?.costMin) params.set('cost_min', filters.costMin);
      if (filters?.costMax) params.set('cost_max', filters.costMax);
      if (filters?.hpMin) params.set('hp_min', filters.hpMin);
      if (filters?.hpMax) params.set('hp_max', filters.hpMax);
      if (filters?.inkable && filters.inkable !== 'all') params.set('inkable', filters.inkable);
      if (filters?.loreMin) params.set('lore_min', filters.loreMin);
      if (filters?.pitch) params.set('pitch', filters.pitch);
      if (filters?.arena && filters.arena !== 'all') params.set('arena', filters.arena);
      if (filters?.stage && filters.stage !== 'all') params.set('stage', filters.stage);
      if (filters?.rarity && filters.rarity !== 'all') params.set('rarity', filters.rarity);
      if (filters?.archetype) params.set('archetype', filters.archetype);
      if (filters?.banlistStatus && filters.banlistStatus !== 'all') {
        params.set('banlist_status', filters.banlistStatus);
      }
      if (filters?.format) params.set('format', filters.format);
      if (filters?.sort) params.set('sort', filters.sort);

      const res = await fetch(`/api/tcg/cards/search?${params.toString()}`);
      if (!res.ok) return { cards: [], source_mode: 'curated' };
      const data = await res.json();
      return {
        cards: Array.isArray(data.cards) ? data.cards : [],
        source_mode: data.source_mode === 'live' ? 'live' : 'curated',
      };
    },
    []
  );

  const handleSaveDeck = useCallback(
    async (payload: {
      id?: string | null;
      name: string;
      system: TcgSystemId;
      format: string;
      is_legal: boolean;
      entries: TcgDeckCardEntry[];
    }) => {
      const activeToken = getActiveToken();
      if (!activeToken) return null;
      const res = await fetch('/api/decks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken}`,
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) return null;
      const saved = await res.json();
      await loadDecks();
      return saved;
    },
    [getActiveToken, loadDecks]
  );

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

  const handleImportDeck = useCallback(
    async (
      system: TcgSystemId,
      rawText: string
    ): Promise<{ entries: TcgDeckCardEntry[]; unmatched: string[]; detected_format?: string }> => {
      const res = await fetch('/api/tcg/decks/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ system, raw_text: rawText }),
      });
      if (!res.ok) {
        return { entries: [], unmatched: [] };
      }
      const data = await res.json();
      return {
        entries: Array.isArray(data.entries) ? data.entries : [],
        unmatched: Array.isArray(data.unmatched) ? data.unmatched : [],
        detected_format: data.detected_format,
      };
    },
    []
  );

  const backHref = `/${locale}/account/systems/tcg?tab=${encodeURIComponent(initialSystem)}`;

  return (
    <div className="gts-shell-root">
      <AppHeader locale={locale} />
      <AnimatedBackground />

      <Container fluid w="100%" px="md" py="sm" className="gts-landing-content-z">
        <TcgDeckbuilderStudio
          savedDecks={savedDecks}
          onSearchCards={handleSearchCards}
          onSaveDeck={handleSaveDeck}
          onDeleteDeck={handleDeleteDeck}
          onImportDeck={handleImportDeck}
          initialSystem={initialSystem}
          initialDeckId={requestedDeckId}
          lockSystem={Boolean(requestedSystem)}
          backHref={backHref}
          backLabel={tHub('backToTcgHub')}
          docsHref={getDocsPageUrl(locale, 'deckbuilders')}
          docsLabel={tTcg('docsGuide')}
          labels={{
            eyebrow: t('eyebrow'),
            title: t('title'),
            subtitle: t('subtitle'),
            systemLabel: t('systemLabel'),
            formatLabel: t('formatLabel'),
            deckNameLabel: t('deckNameLabel'),
            deckNamePlaceholder: t('deckNamePlaceholder'),
            savedDecksLabel: t('savedDecksLabel'),
            savedDecksPlaceholder: t('savedDecksPlaceholder'),
            newDeckBtn: t('newDeckBtn'),
            saveDeckBtn: t('saveDeckBtn'),
            savingDeckBtn: t('savingDeckBtn'),
            deleteDeckBtn: t('deleteDeckBtn'),
            clearDeckBtn: t('clearDeckBtn'),
            exportTextBtn: t('exportTextBtn'),
            copiedToast: t('copiedToast'),
            savedToast: t('savedToast'),
            deletedToast: t('deletedToast'),
            saveErrorToast: t('saveErrorToast'),
            searchPlaceholder: t('searchPlaceholder'),
            searchBtn: t('searchBtn'),
            filterTypeLabel: t('filterTypeLabel'),
            filterColorLabel: t('filterColorLabel'),
            filterLegalityLabel: t('filterLegalityLabel'),
            filterAllOption: t('filterAllOption'),
            filterLegalOnlyOption: t('filterLegalOnlyOption'),
            filterRestrictedOption: t('filterRestrictedOption'),
            filterBannedOption: t('filterBannedOption'),
            filterButtonLabel: t('filterButtonLabel'),
            filterClearBtn: t('filterClearBtn'),
            filterApplyBtn: t('filterApplyBtn'),
            filterAttributeLabel: t('filterAttributeLabel'),
            filterRaceLabel: t('filterRaceLabel'),
            filterLevelLabel: t('filterLevelLabel'),
            filterAtkRangeLabel: t('filterAtkRangeLabel'),
            filterDefRangeLabel: t('filterDefRangeLabel'),
            filterArchetypeLabel: t('filterArchetypeLabel'),
            filterArchetypePlaceholder: t('filterArchetypePlaceholder'),
            sortNameOption: t('sortNameOption'),
            sortAtkOption: t('sortAtkOption'),
            sortDefOption: t('sortDefOption'),
            sortLevelOption: t('sortLevelOption'),
            sortNewOption: t('sortNewOption'),
            relatedCardsBtn: t('relatedCardsBtn'),
            noRelatedArchetype: t('noRelatedArchetype'),
            selectCardPrompt: t('selectCardPrompt'),
            cardListTabLabel: t('cardListTabLabel'),
            deckMenuTitle: t('deckMenuTitle'),
            copiesInDeckLabel: t('copiesInDeckLabel'),
            importBtn: t('importBtn'),
            importModalTitle: t('importModalTitle'),
            importFileBtn: t('importFileBtn'),
            importSubmitBtn: t('importSubmitBtn'),
            importCloseBtn: t('importCloseBtn'),
            importUnmatchedTitle: t('importUnmatchedTitle'),
            importEmptyMsg: t('importEmptyMsg'),
            importErrorMsg: t('importErrorMsg'),
            importedToast: t('importedToast'),
            exportMenuLabel: t('exportMenuLabel'),
            exportCopyNativeBtn: t('exportCopyNativeBtn'),
            exportDownloadNativeBtn: t('exportDownloadNativeBtn'),
            exportCopyYdkeBtn: t('exportCopyYdkeBtn'),
            viewGridLabel: t('viewGridLabel'),
            viewListLabel: t('viewListLabel'),
            collapseSidebarLabel: t('collapseSidebarLabel'),
            expandSidebarLabel: t('expandSidebarLabel'),
            emptySearchResult: t('emptySearchResult'),
            emptyDeckHint: t('emptyDeckHint'),
            legalBadge: t('legalBadge'),
            illegalBadge: t('illegalBadge'),
            rulesSummaryHeading: t('rulesSummaryHeading'),
            allRulesPassed: t('allRulesPassed'),
            inkableStatsLabel: t('inkableStatsLabel'),
            activeColorsLabel: t('activeColorsLabel'),
            addToMainBtn: t('addToMainBtn'),
            addToExtraBtn: t('addToExtraBtn'),
            addToSideBtn: t('addToSideBtn'),
            setAsCommanderBtn: t('setAsCommanderBtn'),
            setAsLeaderBtn: t('setAsLeaderBtn'),
            setAsBaseBtn: t('setAsBaseBtn'),
            setAsHeroBtn: t('setAsHeroBtn'),
            banStatus: {
              legal: t('banStatus.legal'),
              banned: t('banStatus.banned'),
              limited: t('banStatus.limited'),
              semi_limited: t('banStatus.semi_limited'),
              not_legal: t('banStatus.not_legal'),
            },
            zones: {
              main: t('zones.main'),
              extra: t('zones.extra'),
              side: t('zones.side'),
              commander: t('zones.commander'),
              leader: t('zones.leader'),
              base: t('zones.base'),
              hero: t('zones.hero'),
            },
            formats: {
              ygo_tcg: t('formats.ygo_tcg'),
              ygo_ocg: t('formats.ygo_ocg'),
              mtg_commander: t('formats.mtg_commander'),
              mtg_standard: t('formats.mtg_standard'),
              mtg_modern: t('formats.mtg_modern'),
              mtg_pioneer: t('formats.mtg_pioneer'),
              pkmn_standard: t('formats.pkmn_standard'),
              pkmn_expanded: t('formats.pkmn_expanded'),
              op_constructed: t('formats.op_constructed'),
              lorcana_core: t('formats.lorcana_core'),
              fab_cc: t('formats.fab_cc'),
              fab_blitz: t('formats.fab_blitz'),
              swu_premier: t('formats.swu_premier'),
              swu_twin_suns: t('formats.swu_twin_suns'),
            },
            violations: {
              card_banned: String(t.raw('violations.card_banned')),
              card_not_legal: String(t.raw('violations.card_not_legal')),
              copy_limit_exceeded: String(t.raw('violations.copy_limit_exceeded')),
              limited_exceeded: String(t.raw('violations.limited_exceeded')),
              semi_limited_exceeded: String(t.raw('violations.semi_limited_exceeded')),
              zone_min_not_met: String(t.raw('violations.zone_min_not_met')),
              zone_max_exceeded: String(t.raw('violations.zone_max_exceeded')),
              color_identity_mismatch: String(t.raw('violations.color_identity_mismatch')),
              too_many_ink_colors: String(t.raw('violations.too_many_ink_colors')),
              ace_spec_limit: String(t.raw('violations.ace_spec_limit')),
              wrong_zone_for_card: String(t.raw('violations.wrong_zone_for_card')),
            },
          }}
        />
      </Container>
    </div>
  );
}
