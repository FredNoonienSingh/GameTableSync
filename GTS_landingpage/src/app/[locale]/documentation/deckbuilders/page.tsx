'use client';

import React, { useMemo, useState } from 'react';
import { Badge, Paper, Stack, Table, Text, Title } from '@mantine/core';
import { useLocale, useTranslations } from 'next-intl';
import {
  DocsCallout,
  DocsInteractiveDemoBox,
  DocsPrevNextNav,
  DocsSectionHeader,
  DocsShell,
  DocsStepList,
  TcgAccountHubView,
  TcgDeckbuilderStudio,
  type SavedTcgDeckSummary,
  type TcgDeckbuilderLabels,
} from '@gts/ui';
import { useDocsShellProps } from '../docsNav';
import { DOCS_SAVED_DECKS, searchDocsTcgCatalog } from './sampleCatalog';

const SYSTEM_KEYS = ['mtg', 'ygo', 'pokemon', 'onepiece', 'lorcana', 'fab', 'swu'] as const;

export default function DeckbuildersDocsPage() {
  const locale = useLocale();
  const { t, base, shellProps } = useDocsShellProps(locale);
  const tHub = useTranslations('DeckbuilderDocsUi.hub');
  const tStudio = useTranslations('DeckbuilderDocsUi.studio');

  const [savedDecks, setSavedDecks] = useState<SavedTcgDeckSummary[]>(DOCS_SAVED_DECKS);

  const studioLabels: TcgDeckbuilderLabels = useMemo(
    () => ({
      eyebrow: tStudio('eyebrow'),
      title: tStudio('title'),
      subtitle: tStudio('subtitle'),
      systemLabel: tStudio('systemLabel'),
      formatLabel: tStudio('formatLabel'),
      deckNameLabel: tStudio('deckNameLabel'),
      deckNamePlaceholder: tStudio('deckNamePlaceholder'),
      savedDecksLabel: tStudio('savedDecksLabel'),
      savedDecksPlaceholder: tStudio('savedDecksPlaceholder'),
      newDeckBtn: tStudio('newDeckBtn'),
      saveDeckBtn: tStudio('saveDeckBtn'),
      savingDeckBtn: tStudio('savingDeckBtn'),
      deleteDeckBtn: tStudio('deleteDeckBtn'),
      clearDeckBtn: tStudio('clearDeckBtn'),
      exportTextBtn: tStudio('exportTextBtn'),
      copiedToast: tStudio('copiedToast'),
      savedToast: tStudio('savedToast'),
      deletedToast: tStudio('deletedToast'),
      saveErrorToast: tStudio('saveErrorToast'),
      searchPlaceholder: tStudio('searchPlaceholder'),
      searchBtn: tStudio('searchBtn'),
      filterTypeLabel: tStudio('filterTypeLabel'),
      filterColorLabel: tStudio('filterColorLabel'),
      filterLegalityLabel: tStudio('filterLegalityLabel'),
      filterAllOption: tStudio('filterAllOption'),
      filterLegalOnlyOption: tStudio('filterLegalOnlyOption'),
      filterRestrictedOption: tStudio('filterRestrictedOption'),
      filterBannedOption: tStudio('filterBannedOption'),
      viewGridLabel: tStudio('viewGridLabel'),
      viewListLabel: tStudio('viewListLabel'),
      collapseSidebarLabel: tStudio('collapseSidebarLabel'),
      expandSidebarLabel: tStudio('expandSidebarLabel'),
      emptySearchResult: tStudio('emptySearchResult'),
      emptyDeckHint: tStudio('emptyDeckHint'),
      legalBadge: tStudio('legalBadge'),
      illegalBadge: tStudio('illegalBadge'),
      rulesSummaryHeading: tStudio('rulesSummaryHeading'),
      allRulesPassed: tStudio('allRulesPassed'),
      inkableStatsLabel: tStudio('inkableStatsLabel'),
      activeColorsLabel: tStudio('activeColorsLabel'),
      addToMainBtn: tStudio('addToMainBtn'),
      addToExtraBtn: tStudio('addToExtraBtn'),
      addToSideBtn: tStudio('addToSideBtn'),
      setAsCommanderBtn: tStudio('setAsCommanderBtn'),
      setAsLeaderBtn: tStudio('setAsLeaderBtn'),
      setAsBaseBtn: tStudio('setAsBaseBtn'),
      setAsHeroBtn: tStudio('setAsHeroBtn'),
      banStatus: {
        legal: tStudio('banStatus.legal'),
        banned: tStudio('banStatus.banned'),
        limited: tStudio('banStatus.limited'),
        semi_limited: tStudio('banStatus.semi_limited'),
        not_legal: tStudio('banStatus.not_legal'),
      },
      zones: {
        main: tStudio('zones.main'),
        extra: tStudio('zones.extra'),
        side: tStudio('zones.side'),
        commander: tStudio('zones.commander'),
        leader: tStudio('zones.leader'),
        base: tStudio('zones.base'),
        hero: tStudio('zones.hero'),
      },
      formats: {
        ygo_tcg: tStudio('formats.ygo_tcg'),
        ygo_ocg: tStudio('formats.ygo_ocg'),
        mtg_commander: tStudio('formats.mtg_commander'),
        mtg_standard: tStudio('formats.mtg_standard'),
        mtg_modern: tStudio('formats.mtg_modern'),
        mtg_pioneer: tStudio('formats.mtg_pioneer'),
        pkmn_standard: tStudio('formats.pkmn_standard'),
        pkmn_expanded: tStudio('formats.pkmn_expanded'),
        op_constructed: tStudio('formats.op_constructed'),
        lorcana_core: tStudio('formats.lorcana_core'),
        fab_cc: tStudio('formats.fab_cc'),
        fab_blitz: tStudio('formats.fab_blitz'),
        swu_premier: tStudio('formats.swu_premier'),
        swu_twin_suns: tStudio('formats.swu_twin_suns'),
      },
      violations: {
        card_banned: String(tStudio.raw('violations.card_banned')),
        card_not_legal: String(tStudio.raw('violations.card_not_legal')),
        copy_limit_exceeded: String(tStudio.raw('violations.copy_limit_exceeded')),
        limited_exceeded: String(tStudio.raw('violations.limited_exceeded')),
        semi_limited_exceeded: String(tStudio.raw('violations.semi_limited_exceeded')),
        zone_min_not_met: String(tStudio.raw('violations.zone_min_not_met')),
        zone_max_exceeded: String(tStudio.raw('violations.zone_max_exceeded')),
        color_identity_mismatch: String(tStudio.raw('violations.color_identity_mismatch')),
        too_many_ink_colors: String(tStudio.raw('violations.too_many_ink_colors')),
        ace_spec_limit: String(tStudio.raw('violations.ace_spec_limit')),
        wrong_zone_for_card: String(tStudio.raw('violations.wrong_zone_for_card')),
      },
    }),
    [tStudio]
  );

  const steps = [
    {
      stepNumber: '01',
      title: t('deckbuilders.steps.s1Title'),
      body: t('deckbuilders.steps.s1Body'),
      tip: t('deckbuilders.steps.s1Tip'),
    },
    {
      stepNumber: '02',
      title: t('deckbuilders.steps.s2Title'),
      body: t('deckbuilders.steps.s2Body'),
    },
    {
      stepNumber: '03',
      title: t('deckbuilders.steps.s3Title'),
      body: t('deckbuilders.steps.s3Body'),
    },
    {
      stepNumber: '04',
      title: t('deckbuilders.steps.s4Title'),
      body: t('deckbuilders.steps.s4Body'),
    },
    {
      stepNumber: '05',
      title: t('deckbuilders.steps.s5Title'),
      body: t('deckbuilders.steps.s5Body'),
    },
  ];

  return (
    <DocsShell {...shellProps} activeKey="deckbuilders">
      <DocsSectionHeader
        badge={t('deckbuilders.badge')}
        title={t('deckbuilders.title')}
        subtitle={t('deckbuilders.subtitle')}
      />

      <DocsInteractiveDemoBox
        badge={t('deckbuilders.demoStudioBadge')}
        title={t('deckbuilders.demoStudioTitle')}
        caption={t('deckbuilders.demoStudioCaption')}
      >
        <TcgDeckbuilderStudio
          savedDecks={savedDecks}
          initialSystem="Magic: The Gathering"
          initialDeckId="docs-deck-mtg"
          onSearchCards={searchDocsTcgCatalog}
          onSaveDeck={async (payload) => {
            const nextId = payload.id || `docs-deck-${Date.now()}`;
            const cardsCount = payload.entries.reduce((acc, e) => acc + e.quantity, 0);
            const nextSummary: SavedTcgDeckSummary = {
              id: nextId,
              name: payload.name,
              system: payload.system,
              format: payload.format,
              is_legal: payload.is_legal,
              cards_count: cardsCount,
              entries: payload.entries,
            };
            setSavedDecks((prev) => {
              const exists = prev.some((d) => d.id === nextId);
              return exists
                ? prev.map((d) => (d.id === nextId ? nextSummary : d))
                : [nextSummary, ...prev];
            });
            return { id: nextId, name: payload.name };
          }}
          labels={studioLabels}
        />
      </DocsInteractiveDemoBox>

      <Stack gap="sm">
        <Title order={2} size="h3" className="brand-logo gts-docs-subheading">
          {t('deckbuilders.systemsHeading')}
        </Title>
        <Paper p="md" radius="md" className="gts-panel-card gts-docs-table-wrap">
          <Table.ScrollContainer minWidth={640}>
            <Table className="gts-docs-table" verticalSpacing="sm" horizontalSpacing="sm">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>{t('deckbuilders.tableHeaders.system')}</Table.Th>
                  <Table.Th>{t('deckbuilders.tableHeaders.formats')}</Table.Th>
                  <Table.Th>{t('deckbuilders.tableHeaders.rules')}</Table.Th>
                  <Table.Th>{t('deckbuilders.tableHeaders.io')}</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {SYSTEM_KEYS.map((key) => (
                  <Table.Tr key={key}>
                    <Table.Td>
                      <Badge variant="outline" size="sm" className="brand-logo gts-tier-badge">
                        {t(`deckbuilders.systems.${key}.name`)}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      <Text size="sm" className="gts-text-heading">
                        {t(`deckbuilders.systems.${key}.formats`)}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      <Text size="sm" className="gts-text-secondary">
                        {t(`deckbuilders.systems.${key}.rules`)}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      <Text size="xs" className="gts-docs-cmd-code">
                        {t(`deckbuilders.systems.${key}.io`)}
                      </Text>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        </Paper>
      </Stack>

      <Stack gap="sm">
        <Title order={2} size="h3" className="brand-logo gts-docs-subheading">
          {t('deckbuilders.stepsHeading')}
        </Title>
        <DocsStepList steps={steps} />
      </Stack>

      <DocsInteractiveDemoBox
        badge={t('deckbuilders.demoHubBadge')}
        title={t('deckbuilders.demoHubTitle')}
        caption={t('deckbuilders.demoHubCaption')}
      >
        <TcgAccountHubView
          savedDecks={savedDecks}
          initialSystem="Magic: The Gathering"
          buildNewDeckHref={() => `${base}/deckbuilders`}
          buildEditDeckHref={() => `${base}/deckbuilders`}
          labels={{
            eyebrow: tHub('eyebrow'),
            title: tHub('title'),
            subtitle: tHub('subtitle'),
            newDeckTileLabel: tHub('newDeckTileLabel'),
            newDeckTileHint: tHub('newDeckTileHint'),
            deleteDeckBtn: studioLabels.deleteDeckBtn,
            decksCountUnit: tHub('decksCountUnit'),
            cardsCountUnit: tHub('cardsCountUnit'),
            legalBadge: studioLabels.legalBadge,
            illegalBadge: studioLabels.illegalBadge,
            formats: studioLabels.formats,
          }}
        />
      </DocsInteractiveDemoBox>

      <DocsCallout
        tone="tip"
        title={t('deckbuilders.calloutTitle')}
        body={t('deckbuilders.calloutBody')}
      />

      <DocsPrevNextNav
        prev={{
          href: `${base}/organized-play`,
          eyebrow: t('shell.prevLabel'),
          label: t('nav.organizedPlay.label'),
        }}
        next={{
          href: `${base}/companions`,
          eyebrow: t('shell.nextLabel'),
          label: t('nav.companions.label'),
        }}
      />
    </DocsShell>
  );
}
