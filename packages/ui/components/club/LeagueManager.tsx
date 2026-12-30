'use client';

import React, { useState } from 'react';
import {
  ActionIcon,
  Alert,
  Button,
  Group,
  Modal,
  NumberInput,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Switch,
  Text,
  Textarea,
  TextInput,
  Title,
  Tooltip,
} from '@mantine/core';
import {
  IconAlertTriangle,
  IconCheck,
  IconCrown,
  IconMedal,
  IconPlus,
  IconRefresh,
  IconTrash,
} from '@tabler/icons-react';
import { LeagueStatus } from '../types';
import {
  LeagueStandingsCard,
  type LeagueDto,
  type LeagueStandingsLabels,
} from '../leagues/LeagueStandingsCard';

export interface CreateLeagueInput {
  name: string;
  system: string;
  description: string;
  season_months: number;
  starts_at?: string;
  ends_at?: string;
  min_games_for_full_weight: number;
  auto_enroll_club_games: boolean;
}

export interface LeagueManagerLabels extends LeagueStandingsLabels {
  headerTitle: string;
  headerSubtitle: string;
  createBtn: string;
  refreshTooltip: string;
  emptyList: string;
  modalTitle: string;
  nameLabel: string;
  namePlaceholder: string;
  systemLabel: string;
  seasonMonthsLabel: string;
  minGamesLabel: string;
  minGamesDesc: string;
  autoEnrollLabel: string;
  autoEnrollDesc: string;
  descriptionLabel: string;
  descriptionPlaceholder: string;
  cancelBtn: string;
  submitCreateBtn: string;
  recalcTooltip: string;
  finalizeBtn: string;
  finalizeConfirm: string;
  deleteTooltip: string;
  deleteConfirm: string;
}

export interface LeagueManagerProps {
  locale: string;
  leagues: LeagueDto[];
  systemOptions: string[];
  busyId?: string | null;
  statusNotice?: { tone: 'success' | 'danger' | 'info'; text: string } | null;
  onDismissNotice?: () => void;
  onRefresh: () => void;
  onCreate: (input: CreateLeagueInput) => Promise<boolean>;
  onRecalculate: (leagueId: string) => void;
  onFinalize: (leagueId: string) => void;
  onDelete: (leagueId: string) => void;
  labels: LeagueManagerLabels;
}

export function LeagueManager({
  locale,
  leagues,
  systemOptions,
  busyId = null,
  statusNotice = null,
  onDismissNotice,
  onRefresh,
  onCreate,
  onRecalculate,
  onFinalize,
  onDelete,
  labels,
}: LeagueManagerProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [system, setSystem] = useState<string>(systemOptions[0] || 'Warhammer 40k');
  const [seasonMonths, setSeasonMonths] = useState<number>(3);
  const [minGames, setMinGames] = useState<number>(5);
  const [autoEnroll, setAutoEnroll] = useState(true);
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);

  const selectSystems = [
    { value: 'All', label: labels.allSystemsLabel },
    ...systemOptions.map((s) => ({ value: s, label: s })),
  ];

  const handleSubmitCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    try {
      const ok = await onCreate({
        name: name.trim(),
        system,
        description: description.trim(),
        season_months: seasonMonths,
        min_games_for_full_weight: minGames,
        auto_enroll_club_games: autoEnroll,
      });
      if (ok) {
        setModalOpen(false);
        setName('');
        setDescription('');
        setSeasonMonths(3);
        setMinGames(5);
        setAutoEnroll(true);
      }
    } finally {
      setCreating(false);
    }
  };

  return (
    <Stack gap="lg" className="gts-full-width">
      <Paper p="lg" radius="md" className="gts-panel-header">
        <Group justify="space-between" align="center" wrap="wrap" gap="sm">
          <Stack gap={4}>
            <Group gap="xs">
              <IconMedal size={22} className="gts-section-icon" />
              <Title order={2} className="brand-logo gts-army-title">
                {labels.headerTitle}
              </Title>
            </Group>
            <Text size="sm" className="gts-text-muted">
              {labels.headerSubtitle}
            </Text>
          </Stack>

          <Group gap="xs">
            <Tooltip label={labels.refreshTooltip}>
              <ActionIcon
                variant="default"
                size="lg"
                className="gts-btn-ghost"
                aria-label={labels.refreshTooltip}
                onClick={onRefresh}
              >
                <IconRefresh size={18} />
              </ActionIcon>
            </Tooltip>
            <Button
              variant="default"
              className="gts-btn-primary"
              leftSection={<IconPlus size={16} />}
              onClick={() => setModalOpen(true)}
            >
              {labels.createBtn}
            </Button>
          </Group>
        </Group>
      </Paper>

      {statusNotice && (
        <Alert
          className="gts-alert"
          data-tone={statusNotice.tone}
          icon={
            statusNotice.tone === 'danger' ? (
              <IconAlertTriangle size={18} />
            ) : (
              <IconCheck size={18} />
            )
          }
          withCloseButton={Boolean(onDismissNotice)}
          onClose={onDismissNotice}
        >
          {statusNotice.text}
        </Alert>
      )}

      {leagues.length === 0 ? (
        <Paper p="xl" radius="md" className="gts-panel-card">
          <div className="gts-empty-state">{labels.emptyList}</div>
        </Paper>
      ) : (
        <Stack gap="md">
          {leagues.map((lg) => {
            const isBusy = busyId === lg.id;
            const isCompleted = lg.status === LeagueStatus.COMPLETED;
            return (
              <LeagueStandingsCard
                key={lg.id}
                league={lg}
                locale={locale}
                labels={labels}
                actionsSlot={
                  <Group gap="xs" wrap="wrap">
                    <Tooltip label={labels.recalcTooltip}>
                      <ActionIcon
                        variant="default"
                        size="md"
                        className="gts-btn-ghost"
                        aria-label={labels.recalcTooltip}
                        loading={isBusy}
                        onClick={() => onRecalculate(lg.id)}
                      >
                        <IconRefresh size={15} />
                      </ActionIcon>
                    </Tooltip>
                    {!isCompleted && (
                      <Button
                        size="xs"
                        variant="default"
                        className="gts-btn-secondary"
                        leftSection={<IconCrown size={14} />}
                        loading={isBusy}
                        onClick={() => {
                          if (
                            typeof window === 'undefined' ||
                            window.confirm(labels.finalizeConfirm.replace('{name}', lg.name))
                          ) {
                            onFinalize(lg.id);
                          }
                        }}
                      >
                        {labels.finalizeBtn}
                      </Button>
                    )}
                    <Tooltip label={labels.deleteTooltip}>
                      <ActionIcon
                        variant="default"
                        size="md"
                        className="gts-btn-danger"
                        aria-label={labels.deleteTooltip}
                        loading={isBusy}
                        onClick={() => {
                          if (
                            typeof window === 'undefined' ||
                            window.confirm(labels.deleteConfirm.replace('{name}', lg.name))
                          ) {
                            onDelete(lg.id);
                          }
                        }}
                      >
                        <IconTrash size={15} />
                      </ActionIcon>
                    </Tooltip>
                  </Group>
                }
              />
            );
          })}
        </Stack>
      )}

      <Modal
        opened={modalOpen}
        onClose={() => setModalOpen(false)}
        title={labels.modalTitle}
        size="lg"
        classNames={{
          content: 'gts-modal-content',
          header: 'gts-modal-header',
          title: 'gts-modal-title',
          close: 'gts-modal-close',
        }}
      >
        <form onSubmit={handleSubmitCreate}>
          <Stack gap="md" className="gts-form">
            <TextInput
              label={labels.nameLabel}
              placeholder={labels.namePlaceholder}
              required
              value={name}
              onChange={(e) => setName(e.currentTarget.value)}
            />

            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
              <Select
                label={labels.systemLabel}
                searchable
                data={selectSystems}
                value={system}
                onChange={(v) => setSystem(v || 'All')}
              />
              <NumberInput
                label={labels.seasonMonthsLabel}
                min={1}
                max={12}
                value={seasonMonths}
                onChange={(v) => setSeasonMonths(typeof v === 'number' ? v : 3)}
              />
            </SimpleGrid>

            <NumberInput
              label={labels.minGamesLabel}
              description={labels.minGamesDesc}
              min={1}
              max={30}
              value={minGames}
              onChange={(v) => setMinGames(typeof v === 'number' ? v : 5)}
            />

            <Switch
              label={labels.autoEnrollLabel}
              description={labels.autoEnrollDesc}
              checked={autoEnroll}
              onChange={(e) => setAutoEnroll(e.currentTarget.checked)}
            />

            <Textarea
              label={labels.descriptionLabel}
              placeholder={labels.descriptionPlaceholder}
              minRows={3}
              value={description}
              onChange={(e) => setDescription(e.currentTarget.value)}
            />

            <Group justify="flex-end" gap="xs" mt="sm">
              <Button
                variant="default"
                className="gts-btn-ghost"
                onClick={() => setModalOpen(false)}
              >
                {labels.cancelBtn}
              </Button>
              <Button
                type="submit"
                variant="default"
                className="gts-btn-primary"
                loading={creating}
                leftSection={<IconPlus size={16} />}
              >
                {labels.submitCreateBtn}
              </Button>
            </Group>
          </Stack>
        </form>
      </Modal>
    </Stack>
  );
}
