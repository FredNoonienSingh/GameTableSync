'use client';

import React, { useEffect, useState } from 'react';
import {
  ActionIcon,
  Badge,
  Group,
  Paper,
  SegmentedControl,
  Select,
  Stack,
  Tabs,
  Text,
  Title,
} from '@mantine/core';
import {
  IconCards,
  IconCompass,
  IconDeviceDesktop,
  IconDeviceMobile,
  IconDeviceTablet,
  IconMaximize,
  IconMinimize,
  IconSwords,
} from '@tabler/icons-react';
import {
  BattleCompanionAos,
  BattleCompanionClassicWargame,
  BattleCompanionSkirmish,
  type BattleCompanionAosLabels,
  type BattleCompanionClassicWargameLabels,
  type BattleCompanionSkirmishLabels,
} from './WargamingCompanions';
import {
  BattleCompanionLeaderTcg,
  BattleCompanionPokemon,
  BattleCompanionYugioh,
  type BattleCompanionLeaderTcgLabels,
  type BattleCompanionPokemonLabels,
  type BattleCompanionYugiohLabels,
} from './TcgCompanions';
import {
  CharacterSheetCoc,
  CharacterSheetCyberpunk,
  CharacterSheetDnd5e,
  CharacterSheetDsa,
  CharacterSheetPf2e,
  type CharacterSheetCocLabels,
  type CharacterSheetCyberpunkLabels,
  type CharacterSheetDnd5eLabels,
  type CharacterSheetDsaLabels,
  type CharacterSheetPf2eLabels,
} from './RpgCharacterSheets';
import {
  TcgCardDatabasePanel,
  type TcgCardDatabaseLabels,
  type TcgCardItem,
  type TcgDataSourceItem,
} from './TcgCardDatabasePanel';

export type CompanionPreviewViewport = 'full' | 'tablet' | 'mobile';

export interface CompanionPreviewStudioLabels {
  title: string;
  subtitle: string;
  viewportDesktop: string;
  viewportTablet: string;
  viewportMobile: string;
  tabWargaming: string;
  tabTcg: string;
  tabRpg: string;
  selectTemplateLabel: string;
  wargaming40kOption: string;
  wargamingAosOption: string;
  wargamingClassicOption: string;
  wargamingSkirmishOption: string;
  tcgMtgOption: string;
  tcgYugiohOption: string;
  tcgPokemonOption: string;
  tcgLeaderOption: string;
  tcgDatabaseOption: string;
  rpgDnd5eOption: string;
  rpgPf2eOption: string;
  rpgCocOption: string;
  rpgDsaOption: string;
  rpgCyberpunkOption: string;
  aos: BattleCompanionAosLabels;
  classicWargame: BattleCompanionClassicWargameLabels;
  skirmish: BattleCompanionSkirmishLabels;
  yugioh: BattleCompanionYugiohLabels;
  pokemon: BattleCompanionPokemonLabels;
  leaderTcg: BattleCompanionLeaderTcgLabels;
  tcgDatabase: TcgCardDatabaseLabels;
  dnd5e: CharacterSheetDnd5eLabels;
  pf2e: CharacterSheetPf2eLabels;
  coc: CharacterSheetCocLabels;
  dsa: CharacterSheetDsaLabels;
  cyberpunk: CharacterSheetCyberpunkLabels;
}

export interface CompanionPreviewStudioProps {
  wargaming40kSlot?: React.ReactNode;
  tcgMtgSlot?: React.ReactNode;
  defaultFullscreenDesktop?: boolean;
  tcgSources: TcgDataSourceItem[];
  tcgCards: TcgCardItem[];
  tcgSelectedSystem: string;
  tcgSearchQuery: string;
  tcgSourceMode?: 'live' | 'curated';
  tcgLoading?: boolean;
  onTcgSystemChange: (system: string) => void;
  onTcgSearchQueryChange: (query: string) => void;
  onTcgSearchSubmit: () => void;
  labels: CompanionPreviewStudioLabels;
}

export function CompanionPreviewStudio({
  wargaming40kSlot,
  tcgMtgSlot,
  defaultFullscreenDesktop = false,
  tcgSources,
  tcgCards,
  tcgSelectedSystem,
  tcgSearchQuery,
  tcgSourceMode = 'curated',
  tcgLoading = false,
  onTcgSystemChange,
  onTcgSearchQueryChange,
  onTcgSearchSubmit,
  labels,
}: CompanionPreviewStudioProps) {
  const [categoryTab, setCategoryTab] = useState<string>('wargaming');
  const [viewport, setViewport] = useState<CompanionPreviewViewport>('full');
  const [isFullscreenOverlay, setIsFullscreenOverlay] = useState<boolean>(
    defaultFullscreenDesktop
  );
  const [wargamingTemplate, setWargamingTemplate] = useState<string>('aos');
  const [tcgTemplate, setTcgTemplate] = useState<string>('yugioh');
  const [rpgTemplate, setRpgTemplate] = useState<string>('dnd5e');

  useEffect(() => {
    if (!isFullscreenOverlay) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFullscreenOverlay(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreenOverlay]);

  const handleViewportChange = (next: CompanionPreviewViewport) => {
    setViewport(next);
    if (next === 'full') {
      setIsFullscreenOverlay(true);
    } else {
      setIsFullscreenOverlay(false);
      const doc = document as any;
      if (doc.fullscreenElement && typeof doc.exitFullscreen === 'function') {
        doc.exitFullscreen().catch(() => {});
      }
    }
  };

  const toggleFullscreenOverlay = () => {
    setIsFullscreenOverlay((prev) => {
      const next = !prev;
      if (next) {
        setViewport('full');
      } else {
        const doc = document as any;
        if (doc.fullscreenElement && typeof doc.exitFullscreen === 'function') {
          doc.exitFullscreen().catch(() => {});
        }
      }
      return next;
    });
  };

  const wargamingOptions = [
    ...(wargaming40kSlot
      ? [{ value: '40k', label: labels.wargaming40kOption }]
      : []),
    { value: 'aos', label: labels.wargamingAosOption },
    { value: 'classic', label: labels.wargamingClassicOption },
    { value: 'skirmish', label: labels.wargamingSkirmishOption },
  ];

  const tcgOptions = [
    ...(tcgMtgSlot ? [{ value: 'mtg', label: labels.tcgMtgOption }] : []),
    { value: 'yugioh', label: labels.tcgYugiohOption },
    { value: 'pokemon', label: labels.tcgPokemonOption },
    { value: 'leader', label: labels.tcgLeaderOption },
    { value: 'database', label: labels.tcgDatabaseOption },
  ];

  const rpgOptions = [
    { value: 'dnd5e', label: labels.rpgDnd5eOption },
    { value: 'pf2e', label: labels.rpgPf2eOption },
    { value: 'coc', label: labels.rpgCocOption },
    { value: 'dsa', label: labels.rpgDsaOption },
    { value: 'cyberpunk', label: labels.rpgCyberpunkOption },
  ];

  return (
    <Stack
      gap="lg"
      className={
        isFullscreenOverlay
          ? 'gts-full-width gts-companion-fullscreen-overlay'
          : 'gts-full-width'
      }
    >
      <Paper p={{ base: 'md', md: 'lg' }} radius="md" className="gts-panel-header gts-form">
        <Group justify="space-between" align="center" wrap="wrap" gap="md">
          <Stack gap={4}>
            <Group gap="sm" align="center">
              <Title order={2} className="brand-logo gts-army-title">
                {labels.title}
              </Title>
              <Badge variant="outline" className="gts-tier-badge">
                12+
              </Badge>
            </Group>
            <Text size="sm" className="gts-text-secondary">
              {labels.subtitle}
            </Text>
          </Stack>

          <Group gap="xs" wrap="nowrap">
            <SegmentedControl
              size="xs"
              value={viewport}
              onChange={(v) =>
                handleViewportChange((v as CompanionPreviewViewport) || 'full')
              }
              data={[
                {
                  value: 'full',
                  label: (
                    <Group gap={4} wrap="nowrap">
                      <IconDeviceDesktop size={14} />
                      <span>{labels.viewportDesktop}</span>
                    </Group>
                  ),
                },
                {
                  value: 'tablet',
                  label: (
                    <Group gap={4} wrap="nowrap">
                      <IconDeviceTablet size={14} />
                      <span>{labels.viewportTablet}</span>
                    </Group>
                  ),
                },
                {
                  value: 'mobile',
                  label: (
                    <Group gap={4} wrap="nowrap">
                      <IconDeviceMobile size={14} />
                      <span>{labels.viewportMobile}</span>
                    </Group>
                  ),
                },
              ]}
            />
            <ActionIcon
              variant={isFullscreenOverlay ? 'filled' : 'default'}
              size="lg"
              aria-label={labels.viewportDesktop}
              onClick={toggleFullscreenOverlay}
            >
              {isFullscreenOverlay ? <IconMinimize size={16} /> : <IconMaximize size={16} />}
            </ActionIcon>
          </Group>
        </Group>
      </Paper>

      <Tabs
        value={categoryTab}
        onChange={(v) => v && setCategoryTab(v)}
        variant="pills"
        className="gts-pill-tabs"
      >
        <Group justify="space-between" align="center" wrap="wrap" gap="sm" mb="md">
          <Tabs.List className="gts-hub-tabs-list">
            <Tabs.Tab value="wargaming" leftSection={<IconSwords size={15} />}>
              {labels.tabWargaming}
            </Tabs.Tab>
            <Tabs.Tab value="tcg" leftSection={<IconCards size={15} />}>
              {labels.tabTcg}
            </Tabs.Tab>
            <Tabs.Tab value="rpg" leftSection={<IconCompass size={15} />}>
              {labels.tabRpg}
            </Tabs.Tab>
          </Tabs.List>

          {categoryTab === 'wargaming' && (
            <Select
              size="xs"
              aria-label={labels.selectTemplateLabel}
              value={wargamingTemplate}
              onChange={(v) => v && setWargamingTemplate(v)}
              data={wargamingOptions}
            />
          )}
          {categoryTab === 'tcg' && (
            <Select
              size="xs"
              aria-label={labels.selectTemplateLabel}
              value={tcgTemplate}
              onChange={(v) => v && setTcgTemplate(v)}
              data={tcgOptions}
            />
          )}
          {categoryTab === 'rpg' && (
            <Select
              size="xs"
              aria-label={labels.selectTemplateLabel}
              value={rpgTemplate}
              onChange={(v) => v && setRpgTemplate(v)}
              data={rpgOptions}
            />
          )}
        </Group>

        <div className="gts-companion-preview-frame">
          <div className="gts-companion-preview-stage" data-viewport={viewport}>
            <Tabs.Panel value="wargaming">
              {wargamingTemplate === '40k' && wargaming40kSlot ? (
                wargaming40kSlot
              ) : wargamingTemplate === 'classic' ? (
                <BattleCompanionClassicWargame labels={labels.classicWargame} />
              ) : wargamingTemplate === 'skirmish' ? (
                <BattleCompanionSkirmish labels={labels.skirmish} />
              ) : (
                <BattleCompanionAos labels={labels.aos} />
              )}
            </Tabs.Panel>

            <Tabs.Panel value="tcg">
              <Stack gap="md">
                {tcgTemplate === 'mtg' && tcgMtgSlot ? (
                  tcgMtgSlot
                ) : tcgTemplate === 'pokemon' ? (
                  <BattleCompanionPokemon labels={labels.pokemon} />
                ) : tcgTemplate === 'leader' ? (
                  <BattleCompanionLeaderTcg labels={labels.leaderTcg} />
                ) : tcgTemplate === 'database' ? null : (
                  <BattleCompanionYugioh labels={labels.yugioh} />
                )}

                <TcgCardDatabasePanel
                  sources={tcgSources}
                  cards={tcgCards}
                  selectedSystem={tcgSelectedSystem}
                  searchQuery={tcgSearchQuery}
                  sourceMode={tcgSourceMode}
                  loading={tcgLoading}
                  onSystemChange={onTcgSystemChange}
                  onSearchQueryChange={onTcgSearchQueryChange}
                  onSearchSubmit={onTcgSearchSubmit}
                  labels={labels.tcgDatabase}
                />
              </Stack>
            </Tabs.Panel>

            <Tabs.Panel value="rpg">
              {rpgTemplate === 'pf2e' ? (
                <CharacterSheetPf2e labels={labels.pf2e} />
              ) : rpgTemplate === 'coc' ? (
                <CharacterSheetCoc labels={labels.coc} />
              ) : rpgTemplate === 'dsa' ? (
                <CharacterSheetDsa labels={labels.dsa} />
              ) : rpgTemplate === 'cyberpunk' ? (
                <CharacterSheetCyberpunk labels={labels.cyberpunk} />
              ) : (
                <CharacterSheetDnd5e labels={labels.dnd5e} />
              )}
            </Tabs.Panel>
          </div>
        </div>
      </Tabs>
    </Stack>
  );
}
