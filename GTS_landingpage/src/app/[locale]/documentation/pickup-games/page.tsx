'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Alert, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import { IconCheck, IconInfoCircle } from '@tabler/icons-react';
import { useLocale } from 'next-intl';
import {
  DocsCallout,
  DocsInteractiveDemoBox,
  DocsPrevNextNav,
  DocsSectionHeader,
  DocsShell,
  DocsStepList,
  GameCard,
  GameFilterBar,
  GameFormat,
  GameStatus,
  TacticalTableGrid,
  type GameFilterSystemConfig,
  type GameFilterValues,
  type TacticalTableProps,
  type UIGame,
} from '@gts/ui';
import { useDocsShellProps } from '../docsNav';

const DEMO_SYSTEM_CONFIGS: GameFilterSystemConfig[] = [
  {
    id: 'sys-40k',
    name: 'Warhammer 40k',
    category: 'wargaming',
    uses_points: true,
    default_points: 2000,
    restrictions: [
      {
        id: 'r-mission',
        key: 'mission_pack',
        label: 'Mission Pack',
        label_en: 'Mission Pack',
        label_de: 'Missionspaket',
        field_type: 'select',
        options: [
          { value: 'pariah_nexus', label: 'Pariah Nexus', label_en: 'Pariah Nexus', label_de: 'Pariah Nexus' },
          { value: 'leviathan', label: 'Leviathan', label_en: 'Leviathan', label_de: 'Leviathan' },
        ],
      },
      {
        id: 'r-legends',
        key: 'legends_allowed',
        label: 'Legends Allowed',
        label_en: 'Legends Allowed',
        label_de: 'Legends erlaubt',
        field_type: 'boolean',
      },
    ],
  },
  {
    id: 'sys-mtg',
    name: 'Magic: The Gathering',
    category: 'tcg',
    uses_points: false,
    default_points: null,
    restrictions: [
      {
        id: 'r-bracket',
        key: 'commander_bracket',
        label: 'Commander Bracket',
        label_en: 'Commander Bracket',
        label_de: 'Commander-Bracket',
        field_type: 'select',
        options: [
          { value: 'casual', label: 'Casual (6–7)', label_en: 'Casual (6–7)', label_de: 'Casual (6–7)' },
          { value: 'cedh', label: 'cEDH', label_en: 'cEDH', label_de: 'cEDH' },
        ],
      },
    ],
  },
];

const INITIAL_FILTERS: GameFilterValues = {
  system: null,
  venue: 'all',
  maxPoints: '',
  dateFrom: '',
  dateTo: '',
  sortBy: 'soonest',
  restrictions: {},
};

export default function PickupGamesDocsPage() {
  const locale = useLocale();
  const { t, base, shellProps } = useDocsShellProps(locale);

  const [filters, setFilters] = useState<GameFilterValues>(INITIAL_FILTERS);
  const [viewMode, setViewMode] = useState<'list' | 'cards'>('cards');
  const [joinedIds, setJoinedIds] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);

  const initialTables: TacticalTableProps[] = useMemo(
    () => [
      {
        id: 'docs-t1',
        name: 'SECTOR ALPHA // 01',
        category: 'wargaming',
        status: 'free',
        dimensionsLabel: '60" × 44" WTC',
      },
      {
        id: 'docs-t2',
        name: 'SECTOR BETA // 02',
        category: 'wargaming',
        status: 'occupied',
        occupiedUntil: null,
        dimensionsLabel: '60" × 44" WTC',
      },
      {
        id: 'docs-t3',
        name: 'COMMANDER POD // 03',
        category: 'card_board',
        status: 'free',
        dimensionsLabel: '4-PLAYER TCG POD',
      },
    ],
    []
  );

  const [tables, setTables] = useState<TacticalTableProps[]>(initialTables);
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const inTwoHours = new Date(Date.now() + 2 * 60 * 60 * 1000);
      setTables((prev) =>
        prev.map((tb) => (tb.id === 'docs-t2' ? { ...tb, occupiedUntil: inTwoHours } : tb))
      );
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const sampleGames: UIGame[] = useMemo(() => {
    const tomorrow = '2026-12-18T18:00:00Z';
    const inTwoDays = '2026-12-19T19:00:00Z';
    const inThreeDays = '2026-12-20T20:00:00Z';
    const createdAt = '2026-12-14T10:00:00Z';

    return [
      {
        id: 'demo-game-40k-store',
        status: GameStatus.OPEN,
        start_time: tomorrow,
        created_at: createdAt,
        created_by_id: 'host-1',
        is_virtual: false,
        is_approved: true,
        format_type: GameFormat.ONE_VS_ONE,
        system: 'Warhammer 40k',
        category: 'wargaming',
        uses_points: true,
        points: 2000,
        club_id: 'club-iron-bastion',
        club_name: 'Iron Bastion Tabletop',
        club_city: 'München',
        location_type: 'store',
        is_open_list: true,
        description: t('pickupGames.sampleGame1Desc'),
        restrictions: [
          {
            restriction_id: 'r-mission',
            key: 'mission_pack',
            label: 'Mission Pack',
            label_en: 'Mission Pack',
            label_de: 'Missionspaket',
            field_type: 'select',
            value: 'pariah_nexus',
            display_value: 'Pariah Nexus',
            display_value_en: 'Pariah Nexus',
            display_value_de: 'Pariah Nexus',
          },
          {
            restriction_id: 'r-legends',
            key: 'legends_allowed',
            label: 'Legends Allowed',
            label_en: 'Legends Allowed',
            label_de: 'Legends erlaubt',
            field_type: 'boolean',
            value: 'false',
            display_value: 'No',
            display_value_en: 'No',
            display_value_de: 'Nein',
          },
        ],
        players: [
          {
            user_id: 'host-1',
            display_name: 'CommanderVex',
            army: 'Black Templars',
            team: 'Team 1',
          },
        ],
      },
      {
        id: 'demo-game-mtg-pod',
        status: GameStatus.OPEN,
        start_time: inTwoDays,
        created_at: createdAt,
        created_by_id: 'host-2',
        is_virtual: false,
        is_approved: true,
        format_type: GameFormat.TWO_VS_TWO,
        system: 'Magic: The Gathering',
        category: 'tcg',
        uses_points: false,
        points: null,
        club_id: 'club-mainhattan',
        club_name: 'Mainhattan Dice & Decks',
        club_city: 'Frankfurt',
        location_type: 'store',
        is_open_list: false,
        description: t('pickupGames.sampleGame2Desc'),
        restrictions: [
          {
            restriction_id: 'r-bracket',
            key: 'commander_bracket',
            label: 'Commander Bracket',
            label_en: 'Commander Bracket',
            label_de: 'Commander-Bracket',
            field_type: 'select',
            value: 'casual',
            display_value: 'Casual (6–7)',
            display_value_en: 'Casual (6–7)',
            display_value_de: 'Casual (6–7)',
          },
        ],
        players: [
          {
            user_id: 'host-2',
            display_name: 'AtraxaMina',
            army: 'Golgari Midrange',
            team: 'Team 1',
          },
          {
            user_id: 'host-3',
            display_name: 'JaceKilian',
            army: 'Izzet Spellslinger',
            team: 'Team 2',
          },
        ],
      },
      {
        id: 'demo-game-40k-virtual',
        status: GameStatus.OPEN,
        start_time: inThreeDays,
        created_at: createdAt,
        created_by_id: 'host-4',
        is_virtual: true,
        is_approved: true,
        format_type: GameFormat.ONE_VS_ONE,
        system: 'Warhammer 40k',
        category: 'wargaming',
        uses_points: 1000 > 0,
        points: 1000,
        location_type: 'virtual',
        is_open_list: true,
        description: t('pickupGames.sampleGame3Desc'),
        restrictions: [],
        players: [
          {
            user_id: 'host-4',
            display_name: 'NecronMira',
            army: 'Awakened Dynasty',
            team: 'Team 1',
          },
        ],
      },
    ];
  }, [t]);

  const filteredGames = useMemo(() => {
    return sampleGames
      .map((g) => {
        if (!joinedIds.includes(String(g.id))) return g;
        return {
          ...g,
          players: [
            ...g.players,
            {
              user_id: 'docs-preview-user',
              display_name: 'You (Demo)',
              army: g.category === 'tcg' ? 'Dimir Control' : 'Adeptus Custodes',
              team: 'Team 2',
            },
          ],
        };
      })
      .filter((g) => {
        if (filters.system && g.system !== filters.system) return false;
        if (filters.venue === 'club' && g.is_virtual) return false;
        if (filters.venue === 'virtual' && !g.is_virtual) return false;
        if (
          filters.maxPoints !== '' &&
          typeof g.points === 'number' &&
          g.points > Number(filters.maxPoints)
        ) {
          return false;
        }
        if (filters.restrictions) {
          for (const [k, v] of Object.entries(filters.restrictions)) {
            if (!v) continue;
            const match = (g.restrictions || []).find((r) => r.key === k);
            if (!match || match.value !== v) return false;
          }
        }
        return true;
      });
  }, [sampleGames, filters, joinedIds]);

  const handleToggleJoin = (gameId: string | number) => {
    const idStr = String(gameId);
    const target = sampleGames.find((g) => String(g.id) === idStr);
    const label = target ? `${target.system} (${target.club_name || 'Online'})` : idStr;
    if (joinedIds.includes(idStr)) {
      setJoinedIds((prev) => prev.filter((id) => id !== idStr));
      setFeedback(t('pickupGames.demoLeftFeedback', { game: label }));
    } else {
      setJoinedIds((prev) => [...prev, idStr]);
      setFeedback(t('pickupGames.demoJoinedFeedback', { game: label }));
    }
  };

  const handleToggleTable = (tableId: string) => {
    setSelectedTableId(tableId);
    setTables((prev) =>
      prev.map((tb) => {
        if (tb.id !== tableId) return tb;
        const nextStatus = tb.status === 'free' ? 'occupied' : 'free';
        return {
          ...tb,
          status: nextStatus,
          occupiedUntil:
            nextStatus === 'occupied' ? new Date(Date.now() + 2 * 60 * 60 * 1000) : null,
        };
      })
    );
  };

  const selectedTable = tables.find((tb) => tb.id === selectedTableId) || null;

  const steps = [
    {
      stepNumber: '01',
      title: t('pickupGames.steps.s1Title'),
      body: t('pickupGames.steps.s1Body'),
      tip: t('pickupGames.steps.s1Tip'),
    },
    {
      stepNumber: '02',
      title: t('pickupGames.steps.s2Title'),
      body: t('pickupGames.steps.s2Body'),
    },
    {
      stepNumber: '03',
      title: t('pickupGames.steps.s3Title'),
      body: t('pickupGames.steps.s3Body'),
    },
    {
      stepNumber: '04',
      title: t('pickupGames.steps.s4Title'),
      body: t('pickupGames.steps.s4Body'),
    },
    {
      stepNumber: '05',
      title: t('pickupGames.steps.s5Title'),
      body: t('pickupGames.steps.s5Body'),
    },
  ];

  return (
    <DocsShell {...shellProps} activeKey="pickup-games">
      <DocsSectionHeader
        badge={t('pickupGames.badge')}
        title={t('pickupGames.title')}
        subtitle={t('pickupGames.subtitle')}
      />

      <DocsInteractiveDemoBox
        badge={t('pickupGames.demoFilterBadge')}
        title={t('pickupGames.demoFilterTitle')}
        caption={t('pickupGames.demoFilterCaption')}
      >
        <Stack gap="md">
          <GameFilterBar
            values={filters}
            systemConfigs={DEMO_SYSTEM_CONFIGS}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            onChange={setFilters}
            onReset={() => setFilters(INITIAL_FILTERS)}
          />

          {feedback && (
            <Alert
              className="gts-alert"
              data-tone="success"
              icon={<IconCheck size={16} />}
              withCloseButton
              onClose={() => setFeedback(null)}
            >
              {feedback}
            </Alert>
          )}

          {filteredGames.length === 0 ? (
            <Alert className="gts-alert" data-tone="info" icon={<IconInfoCircle size={16} />}>
              {t('pickupGames.demoEmptyFilter')}
            </Alert>
          ) : viewMode === 'cards' ? (
            <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
              {filteredGames.map((game) => (
                <GameCard
                  key={game.id}
                  game={game}
                  variant="card"
                  isAuthenticated
                  currentUserId="docs-preview-user"
                  distanceKm={game.is_virtual ? null : 3.4}
                  onJoinClick={handleToggleJoin}
                  onLeaveClick={handleToggleJoin}
                />
              ))}
            </SimpleGrid>
          ) : (
            <Stack gap="sm">
              {filteredGames.map((game) => (
                <GameCard
                  key={game.id}
                  game={game}
                  variant="row"
                  expandable
                  defaultExpanded
                  isAuthenticated
                  currentUserId="docs-preview-user"
                  distanceKm={game.is_virtual ? null : 3.4}
                  onJoinClick={handleToggleJoin}
                  onLeaveClick={handleToggleJoin}
                />
              ))}
            </Stack>
          )}
        </Stack>
      </DocsInteractiveDemoBox>

      <Stack gap="sm">
        <Title order={2} size="h3" className="brand-logo gts-docs-subheading">
          {t('pickupGames.stepsHeading')}
        </Title>
        <DocsStepList steps={steps} />
      </Stack>

      <DocsInteractiveDemoBox
        badge={t('pickupGames.demoTablesBadge')}
        title={t('pickupGames.demoTablesTitle')}
        caption={t('pickupGames.demoTablesCaption')}
      >
        <Stack gap="md">
          <TacticalTableGrid
            tables={tables.map((tb) => ({
              ...tb,
              isSelected: tb.id === selectedTableId,
            }))}
            onSelectTable={handleToggleTable}
          />
          {selectedTable && (
            <Text size="xs" className="gts-text-muted">
              {t('pickupGames.tableSelectedNote', {
                table: selectedTable.name,
                status:
                  selectedTable.status === 'free'
                    ? t('pickupGames.tableStatusFree')
                    : t('pickupGames.tableStatusOccupied'),
              })}
            </Text>
          )}
        </Stack>
      </DocsInteractiveDemoBox>

      <DocsCallout
        tone="tip"
        title={t('pickupGames.calloutTitle')}
        body={t('pickupGames.calloutBody')}
      />

      <DocsPrevNextNav
        prev={{
          href: `${base}/getting-started`,
          eyebrow: t('shell.prevLabel'),
          label: t('nav.gettingStarted.label'),
        }}
        next={{
          href: `${base}/organized-play`,
          eyebrow: t('shell.nextLabel'),
          label: t('nav.organizedPlay.label'),
        }}
      />
    </DocsShell>
  );
}
