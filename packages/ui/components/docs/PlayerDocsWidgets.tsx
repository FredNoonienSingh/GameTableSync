'use client';

import React, { useMemo, useState } from 'react';
import {
  Alert,
  Badge,
  Box,
  Button,
  Divider,
  Group,
  Paper,
  SegmentedControl,
  SimpleGrid,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core';
import {
  IconBrandDiscord,
  IconBuildingStore,
  IconCalendarEvent,
  IconCheck,
  IconCompass,
  IconDeviceDesktop,
  IconDice5,
  IconMapPin,
  IconPinFilled,
  IconPlus,
  IconSpeakerphone,
  IconSwords,
  IconTrophy,
  IconUserCheck,
} from '@tabler/icons-react';
import { RpgDiceTrayPane } from '../rpg/RpgDiceTrayPane';
import { rollFreeDice, SUPPORTED_RPG_SYSTEMS } from '../rpg/diceEngine';
import type { RpgDiceRollResult, RpgStudioLabels, RpgSystemId } from '../rpg/types';

/* ==========================================================================
   1. PLAYER ONBOARDING & DASHBOARD FEED SANDBOX
      (Account + Discord Link + /locations Store Join + Live Feed Preview)
   ========================================================================== */

export type DocsFeedKind = 'all' | 'announcement' | 'game' | 'tournament' | 'event';

export interface DocsPlayerOnboardingLabels {
  accountSectionTitle: string;
  accountFreeBadge: string;
  accountHint: string;
  discordLinkedBadge: string;
  discordUnlinkedBadge: string;
  discordLinkBtn: string;
  discordUnlinkBtn: string;
  discordLinkedNotice: string;
  discordUnlinkedNotice: string;
  tourBadge: string;
  locationsSectionTitle: string;
  locationsPublicBadge: string;
  locationsHint: string;
  virtualBadge: string;
  joinStoreBtn: string;
  joinedStoreBtn: string;
  feedSectionTitle: string;
  feedCountSuffix: string;
  feedFilterAll: string;
  feedFilterAnnouncements: string;
  feedFilterGames: string;
  feedFilterTournaments: string;
  feedFilterEvents: string;
  feedPinnedBadge: string;
  feedEmptyTitle: string;
  feedEmptyBody: string;
  kindAnnouncement: string;
  kindGame: string;
  kindTournament: string;
  kindEvent: string;
  sampleFeedItems: {
    bastionAnnTitle: string;
    bastionAnnBody: string;
    bastionGameTitle: string;
    bastionGameBody: string;
    mainhattanTourneyTitle: string;
    mainhattanTourneyBody: string;
    mainhattanEventTitle: string;
    mainhattanEventBody: string;
    ttsGameTitle: string;
    ttsGameBody: string;
    ttsTourneyTitle: string;
    ttsTourneyBody: string;
  };
}

export interface DocsPlayerOnboardingSandboxProps {
  labels: DocsPlayerOnboardingLabels;
}

interface SampleStore {
  id: 'bastion' | 'mainhattan' | 'tts';
  name: string;
  city: string;
  distance?: string;
  isVirtual?: boolean;
  systems: string[];
}

const SAMPLE_STORES: SampleStore[] = [
  {
    id: 'bastion',
    name: 'Iron Bastion Tabletop',
    city: 'München',
    distance: '3.4 km',
    systems: ['Warhammer 40k', 'Magic: The Gathering', 'Kill Team'],
  },
  {
    id: 'mainhattan',
    name: 'Mainhattan Dice & Decks',
    city: 'Frankfurt',
    distance: '12.1 km',
    systems: ['Magic: The Gathering', 'Pokémon TCG', 'Yu-Gi-Oh!'],
  },
  {
    id: 'tts',
    name: 'TTS Wargaming Hub',
    city: 'Online / Discord',
    isVirtual: true,
    systems: ['Warhammer 40k', 'Age of Sigmar', 'Necromunda'],
  },
];

interface SampleFeedCard {
  id: string;
  storeId: 'bastion' | 'mainhattan' | 'tts';
  storeName: string;
  kind: Exclude<DocsFeedKind, 'all'>;
  pinned?: boolean;
  timeLabel: string;
  system: string;
  title: string;
  body: string;
}

export function DocsPlayerOnboardingSandbox({ labels }: DocsPlayerOnboardingSandboxProps) {
  const [discordLinked, setDiscordLinked] = useState(true);
  const [joinedIds, setJoinedIds] = useState<string[]>(['bastion', 'tts']);
  const [feedFilter, setFeedFilter] = useState<DocsFeedKind>('all');

  const toggleStore = (storeId: string) => {
    setJoinedIds((prev) =>
      prev.includes(storeId) ? prev.filter((id) => id !== storeId) : [...prev, storeId]
    );
  };

  const allFeedCards: SampleFeedCard[] = useMemo(
    () => [
      {
        id: 'f-bastion-ann',
        storeId: 'bastion',
        storeName: 'Iron Bastion Tabletop',
        kind: 'announcement',
        pinned: true,
        timeLabel: '18:00',
        system: 'Warhammer 40k',
        title: labels.sampleFeedItems.bastionAnnTitle,
        body: labels.sampleFeedItems.bastionAnnBody,
      },
      {
        id: 'f-bastion-game',
        storeId: 'bastion',
        storeName: 'Iron Bastion Tabletop',
        kind: 'game',
        timeLabel: '19:00',
        system: 'Warhammer 40k',
        title: labels.sampleFeedItems.bastionGameTitle,
        body: labels.sampleFeedItems.bastionGameBody,
      },
      {
        id: 'f-mainhattan-tourney',
        storeId: 'mainhattan',
        storeName: 'Mainhattan Dice & Decks',
        kind: 'tournament',
        timeLabel: '18:30',
        system: 'Magic: The Gathering',
        title: labels.sampleFeedItems.mainhattanTourneyTitle,
        body: labels.sampleFeedItems.mainhattanTourneyBody,
      },
      {
        id: 'f-mainhattan-event',
        storeId: 'mainhattan',
        storeName: 'Mainhattan Dice & Decks',
        kind: 'event',
        timeLabel: '14:00',
        system: 'Pokémon TCG',
        title: labels.sampleFeedItems.mainhattanEventTitle,
        body: labels.sampleFeedItems.mainhattanEventBody,
      },
      {
        id: 'f-tts-game',
        storeId: 'tts',
        storeName: 'TTS Wargaming Hub',
        kind: 'game',
        timeLabel: '20:30',
        system: 'Age of Sigmar',
        title: labels.sampleFeedItems.ttsGameTitle,
        body: labels.sampleFeedItems.ttsGameBody,
      },
      {
        id: 'f-tts-tourney',
        storeId: 'tts',
        storeName: 'TTS Wargaming Hub',
        kind: 'tournament',
        timeLabel: '7d Async',
        system: 'Necromunda',
        title: labels.sampleFeedItems.ttsTourneyTitle,
        body: labels.sampleFeedItems.ttsTourneyBody,
      },
    ],
    [labels]
  );

  const visibleFeed = useMemo(
    () =>
      allFeedCards.filter(
        (item) =>
          joinedIds.includes(item.storeId) &&
          (feedFilter === 'all' || item.kind === feedFilter)
      ),
    [allFeedCards, joinedIds, feedFilter]
  );

  const kindMeta = (kind: Exclude<DocsFeedKind, 'all'>) => {
    switch (kind) {
      case 'announcement':
        return { icon: <IconSpeakerphone size={15} />, color: 'cyan', label: labels.kindAnnouncement };
      case 'game':
        return { icon: <IconSwords size={15} />, color: 'brandBlue', label: labels.kindGame };
      case 'tournament':
        return { icon: <IconTrophy size={15} />, color: 'yellow', label: labels.kindTournament };
      case 'event':
        return { icon: <IconCalendarEvent size={15} />, color: 'teal', label: labels.kindEvent };
    }
  };

  return (
    <Stack gap="md">
      {/* Step A: Account & Discord Link */}
      <Paper p="md" radius="md" className="gts-panel-card">
        <Stack gap="sm">
          <Group justify="space-between" align="center" wrap="wrap" gap="xs">
            <Group gap="xs">
              <IconUserCheck size={18} className="gts-text-accent" />
              <Title order={4} size="h5" className="brand-logo">
                {labels.accountSectionTitle}
              </Title>
            </Group>
            <Group gap="xs" wrap="wrap">
              <Badge size="xs" variant="light" color="teal">
                {labels.accountFreeBadge}
              </Badge>
              <Badge size="xs" variant="outline" color="cyan" leftSection={<IconCompass size={11} />}>
                {labels.tourBadge}
              </Badge>
            </Group>
          </Group>

          <Text size="xs" c="dimmed">
            {labels.accountHint}
          </Text>

          <Group justify="space-between" align="center" wrap="wrap" gap="sm">
            <Group gap="xs" wrap="wrap">
              <Badge
                size="sm"
                variant={discordLinked ? 'filled' : 'outline'}
                color={discordLinked ? 'indigo' : 'gray'}
                leftSection={<IconBrandDiscord size={13} />}
              >
                {discordLinked ? labels.discordLinkedBadge : labels.discordUnlinkedBadge}
              </Badge>
            </Group>
            <Button
              size="xs"
              variant={discordLinked ? 'default' : 'filled'}
              color="indigo"
              leftSection={<IconBrandDiscord size={14} />}
              onClick={() => setDiscordLinked((v) => !v)}
            >
              {discordLinked ? labels.discordUnlinkBtn : labels.discordLinkBtn}
            </Button>
          </Group>

          <Alert
            className="gts-alert"
            data-tone={discordLinked ? 'success' : 'warning'}
            icon={<IconBrandDiscord size={16} />}
          >
            <Text size="xs">
              {discordLinked ? labels.discordLinkedNotice : labels.discordUnlinkedNotice}
            </Text>
          </Alert>
        </Stack>
      </Paper>

      {/* Step B: Locations Directory (/locations) */}
      <Paper p="md" radius="md" className="gts-panel-card">
        <Stack gap="sm">
          <Group justify="space-between" align="center" wrap="wrap" gap="xs">
            <Group gap="xs">
              <IconMapPin size={18} className="gts-text-accent" />
              <Title order={4} size="h5" className="brand-logo">
                {labels.locationsSectionTitle}
              </Title>
            </Group>
            <Badge size="xs" variant="light" color="cyan">
              {labels.locationsPublicBadge}
            </Badge>
          </Group>

          <Text size="xs" c="dimmed">
            {labels.locationsHint}
          </Text>

          <SimpleGrid cols={{ base: 1, md: 3 }} spacing="sm">
            {SAMPLE_STORES.map((store) => {
              const joined = joinedIds.includes(store.id);
              return (
                <Paper key={store.id} p="sm" radius="md" className="gts-panel-card">
                  <Stack gap="xs" justify="space-between">
                    <Stack gap={6}>
                      <Group justify="space-between" align="flex-start" wrap="nowrap" gap="xs">
                        <Group gap={6} wrap="nowrap">
                          {store.isVirtual ? (
                            <IconDeviceDesktop size={16} className="gts-text-accent" />
                          ) : (
                            <IconBuildingStore size={16} className="gts-text-accent" />
                          )}
                          <Text size="sm" fw={700} lineClamp={1}>
                            {store.name}
                          </Text>
                        </Group>
                      </Group>

                      <Group gap={6} wrap="wrap">
                        <Badge size="xs" variant="light" color={store.isVirtual ? 'violet' : 'gray'}>
                          {store.isVirtual ? labels.virtualBadge : `${store.city} • ${store.distance}`}
                        </Badge>
                      </Group>

                      <Group gap={4} wrap="wrap">
                        {store.systems.map((sys) => (
                          <Badge key={sys} size="xs" variant="outline" color="brandBlue">
                            {sys}
                          </Badge>
                        ))}
                      </Group>
                    </Stack>

                    <Button
                      size="xs"
                      fullWidth
                      variant={joined ? 'light' : 'filled'}
                      color={joined ? 'teal' : 'brandBlue'}
                      leftSection={joined ? <IconCheck size={14} /> : <IconPlus size={14} />}
                      onClick={() => toggleStore(store.id)}
                    >
                      {joined ? labels.joinedStoreBtn : labels.joinStoreBtn}
                    </Button>
                  </Stack>
                </Paper>
              );
            })}
          </SimpleGrid>
        </Stack>
      </Paper>

      {/* Step C: Live Dashboard Feed Preview */}
      <Paper p="md" radius="md" className="gts-panel-card">
        <Stack gap="sm">
          <Group justify="space-between" align="center" wrap="wrap" gap="xs">
            <Group gap="xs">
              <Title order={4} size="h5" className="brand-logo">
                {labels.feedSectionTitle}
              </Title>
              <Badge size="sm" variant="light" color="brandBlue" ff="monospace">
                {visibleFeed.length} {labels.feedCountSuffix}
              </Badge>
            </Group>
          </Group>

          <SegmentedControl
            size="xs"
            value={feedFilter}
            onChange={(val) => setFeedFilter(val as DocsFeedKind)}
            data={[
              { value: 'all', label: labels.feedFilterAll },
              { value: 'announcement', label: labels.feedFilterAnnouncements },
              { value: 'game', label: labels.feedFilterGames },
              { value: 'tournament', label: labels.feedFilterTournaments },
              { value: 'event', label: labels.feedFilterEvents },
            ]}
          />

          <Divider />

          {visibleFeed.length === 0 ? (
            <Alert className="gts-alert" data-tone="info" title={labels.feedEmptyTitle}>
              <Text size="xs">{labels.feedEmptyBody}</Text>
            </Alert>
          ) : (
            <Stack gap="xs">
              {visibleFeed.map((item) => {
                const meta = kindMeta(item.kind);
                return (
                  <Paper key={item.id} p="sm" radius="md" className="gts-panel-card">
                    <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm">
                      <Group align="flex-start" gap="sm" wrap="nowrap" className="gts-flex-1">
                        <ThemeIcon size="md" radius="md" variant="light" color={meta.color}>
                          {meta.icon}
                        </ThemeIcon>
                        <Stack gap={4} className="gts-flex-1">
                          <Group gap={6} wrap="wrap">
                            <Badge size="xs" variant="light" color={meta.color}>
                              {meta.label}
                            </Badge>
                            {item.pinned && (
                              <Badge
                                size="xs"
                                variant="filled"
                                color="cyan"
                                leftSection={<IconPinFilled size={10} />}
                              >
                                {labels.feedPinnedBadge}
                              </Badge>
                            )}
                            <Badge size="xs" variant="outline" color="gray">
                              {item.storeName}
                            </Badge>
                            <Badge size="xs" variant="outline" color="brandBlue">
                              {item.system}
                            </Badge>
                          </Group>
                          <Text size="sm" fw={700}>
                            {item.title}
                          </Text>
                          <Text size="xs" c="dimmed">
                            {item.body}
                          </Text>
                        </Stack>
                      </Group>
                      <Badge size="xs" variant="light" color="gray" ff="monospace">
                        {item.timeLabel}
                      </Badge>
                    </Group>
                  </Paper>
                );
              })}
            </Stack>
          )}
        </Stack>
      </Paper>
    </Stack>
  );
}

/* ==========================================================================
   2. LIVE RPG DICE TRAY DEMO WRAPPER (6 RPG SYSTEMS + REAL RpgDiceTrayPane)
   ========================================================================== */

export interface DocsRpgDiceDemoLabels {
  systemSelectLabel: string;
  sampleChecksHeading: string;
  sampleChecksHint: string;
  checkAttackLabel: string;
  checkPerceptionLabel: string;
  checkDamageLabel: string;
  studioLabels: RpgStudioLabels;
}

export interface DocsRpgDiceDemoProps {
  labels: DocsRpgDiceDemoLabels;
}

const INITIAL_SAMPLE_ROLLS: RpgDiceRollResult[] = [
  {
    id: 'demo-init-1',
    timestamp: '19:42:08',
    label: 'Longsword Attack (+7)',
    formula: '1d20 +7',
    rolls: [18],
    total: 25,
    detail: '[18] +7',
    outcome: 'success',
  },
];

export function DocsRpgDiceDemo({ labels }: DocsRpgDiceDemoProps) {
  const [system, setSystem] = useState<RpgSystemId>('D&D 5e');
  const [rollMode, setRollMode] = useState<'normal' | 'adv' | 'dis'>('normal');
  const [targetDc, setTargetDc] = useState<number>(15);
  const [rollLog, setRollLog] = useState<RpgDiceRollResult[]>(INITIAL_SAMPLE_ROLLS);

  const pushRoll = (res: RpgDiceRollResult) => {
    setRollLog((prev) => [res, ...prev].slice(0, 12));
  };

  const handleQuickRoll = (sides: number) => {
    if (sides === 20 && system === 'D&D 5e' && rollMode !== 'normal') {
      const r1 = rollFreeDice(20, 1, 0);
      const r2 = rollFreeDice(20, 1, 0);
      const chosen = rollMode === 'adv' ? Math.max(r1.total, r2.total) : Math.min(r1.total, r2.total);
      const outcome =
        chosen === 20
          ? 'crit_success'
          : chosen === 1
            ? 'crit_failure'
            : targetDc > 0
              ? chosen >= targetDc
                ? 'success'
                : 'failure'
              : 'neutral';
      pushRoll({
        ...r1,
        label: `d20 (${rollMode === 'adv' ? labels.studioLabels.diceModeAdv : labels.studioLabels.diceModeDis})`,
        formula: `2d20 (${rollMode})`,
        rolls: [r1.total, r2.total],
        total: chosen,
        detail: `[${r1.total}, ${r2.total}] -> ${chosen}`,
        outcome,
      });
      return;
    }

    const res = rollFreeDice(sides, 1, 0);
    if (sides === 20 && targetDc > 0 && res.outcome === 'neutral') {
      res.outcome = res.total >= targetDc ? 'success' : 'failure';
    }
    pushRoll(res);
  };

  const handleSampleCheck = (kind: 'attack' | 'perception' | 'damage') => {
    if (kind === 'damage') {
      pushRoll(rollFreeDice(8, 2, 4, labels.checkDamageLabel));
      return;
    }
    if (system === 'Call of Cthulhu 7e') {
      const res = rollFreeDice(100, 1, 0, kind === 'attack' ? labels.checkAttackLabel : labels.checkPerceptionLabel);
      const skillTarget = 65;
      res.outcome =
        res.total <= 1
          ? 'crit_success'
          : res.total <= Math.floor(skillTarget / 5)
            ? 'extreme_success'
            : res.total <= Math.floor(skillTarget / 2)
              ? 'hard_success'
              : res.total <= skillTarget
                ? 'success'
                : res.total >= 96
                  ? 'crit_failure'
                  : 'failure';
      res.detail = `${res.detail} vs ${skillTarget}%`;
      pushRoll(res);
      return;
    }
    if (system === 'Cyberpunk RED') {
      const res = rollFreeDice(10, 1, 12, kind === 'attack' ? labels.checkAttackLabel : labels.checkPerceptionLabel);
      res.outcome = res.rolls[0] === 10 ? 'crit_success' : res.rolls[0] === 1 ? 'crit_failure' : res.total >= targetDc ? 'success' : 'failure';
      pushRoll(res);
      return;
    }
    if (system === 'Shadowrun') {
      const res = rollFreeDice(6, 8, 0, kind === 'attack' ? labels.checkAttackLabel : labels.checkPerceptionLabel);
      const hits = res.rolls.filter((r) => r >= 5).length;
      res.total = hits;
      res.detail = `[${res.rolls.join(', ')}] -> ${hits} Hits`;
      res.outcome = hits >= 3 ? 'success' : hits === 0 ? 'crit_failure' : 'failure';
      pushRoll(res);
      return;
    }
    if (system === 'DSA 5') {
      const res = rollFreeDice(20, 3, 0, kind === 'attack' ? labels.checkAttackLabel : labels.checkPerceptionLabel);
      const passed = res.rolls.filter((r) => r <= 14).length;
      res.total = passed;
      res.detail = `[${res.rolls.join(' / ')}] vs 14/14/14`;
      res.outcome = passed === 3 ? 'success' : 'failure';
      pushRoll(res);
      return;
    }

    const mod = kind === 'attack' ? 7 : 5;
    const res = rollFreeDice(20, 1, mod, kind === 'attack' ? labels.checkAttackLabel : labels.checkPerceptionLabel);
    if (res.outcome === 'neutral' && targetDc > 0) {
      res.outcome = res.total >= targetDc ? 'success' : 'failure';
    }
    pushRoll(res);
  };

  return (
    <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
      <Paper p="md" radius="md" className="gts-panel-card">
        <Stack gap="md">
          <Stack gap={6}>
            <Group gap="xs">
              <IconDice5 size={18} className="gts-text-accent" />
              <Text size="sm" fw={700}>
                {labels.systemSelectLabel}
              </Text>
            </Group>
            <Group gap="xs" wrap="wrap">
              {SUPPORTED_RPG_SYSTEMS.map((sys) => (
                <Button
                  key={sys}
                  size="xs"
                  variant={system === sys ? 'filled' : 'default'}
                  color="brandBlue"
                  onClick={() => setSystem(sys)}
                >
                  {sys}
                </Button>
              ))}
            </Group>
          </Stack>

          <Divider />

          <Stack gap="xs">
            <Text size="sm" fw={700}>
              {labels.sampleChecksHeading}
            </Text>
            <Text size="xs" c="dimmed">
              {labels.sampleChecksHint}
            </Text>
            <Stack gap="xs">
              <Button
                size="sm"
                variant="light"
                color="brandBlue"
                justify="space-between"
                leftSection={<IconSwords size={15} />}
                onClick={() => handleSampleCheck('attack')}
              >
                {labels.checkAttackLabel}
              </Button>
              <Button
                size="sm"
                variant="light"
                color="cyan"
                justify="space-between"
                leftSection={<IconCompass size={15} />}
                onClick={() => handleSampleCheck('perception')}
              >
                {labels.checkPerceptionLabel}
              </Button>
              <Button
                size="sm"
                variant="light"
                color="orange"
                justify="space-between"
                leftSection={<IconDice5 size={15} />}
                onClick={() => handleSampleCheck('damage')}
              >
                {labels.checkDamageLabel}
              </Button>
            </Stack>
          </Stack>
        </Stack>
      </Paper>

      <RpgDiceTrayPane
        system={system}
        rollMode={rollMode}
        onRollModeChange={setRollMode}
        targetDc={targetDc}
        onTargetDcChange={setTargetDc}
        rollLog={rollLog}
        onQuickRoll={handleQuickRoll}
        onClearLog={() => setRollLog([])}
        labels={labels.studioLabels}
      />
    </SimpleGrid>
  );
}
