'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  Alert, Badge, Button, Divider, Group, Modal, NumberInput, SegmentedControl,
  Select, SimpleGrid, Stack, Switch, Text, Textarea, TextInput,
} from '@mantine/core';
import { IconAlertTriangle, IconBuilding, IconDeviceDesktop, IconLock } from '@tabler/icons-react';
import { type GameCategory } from '../../../lib/gameCategory';
import { type ArmyListOption, type ClubDirectoryItem, type GameSystemConfigDto } from './types';

export interface CreateChallengePayload {
  system: string;
  required_table_type: GameCategory;
  is_virtual: boolean;
  club_id: string | null;
  format_type: '1v1' | '2v2';
  team: string | null;
  points: number | null;
  is_structured: boolean;
  army: string;
  army_list_id: string | null;
  is_open_list: boolean;
  start_time: string;
  duration_minutes: number;
  description: string | null;
  restrictions: Record<string, string>;
}

interface CreateChallengeModalProps {
  opened: boolean;
  onClose: () => void;
  category?: GameCategory;
  clubs: ClubDirectoryItem[];
  systemConfigs: GameSystemConfigDto[];
  armyLists: ArmyListOption[];
  errorMsg?: string | null;
  onClearError?: () => void;
  onCreateChallenge: (payload: CreateChallengePayload) => Promise<boolean>;
}

export function CreateChallengeModal({
  opened,
  onClose,
  category,
  clubs,
  systemConfigs,
  armyLists,
  errorMsg,
  onClearError,
  onCreateChallenge,
}: CreateChallengeModalProps) {
  const t = useTranslations('Games');
  const locale = useLocale();
  const isDe = locale === 'de';

  const [createVenueMode, setCreateVenueMode] = useState<'venue' | 'virtual'>('venue');
  const [createClubId, setCreateClubId] = useState<string | null>(null);
  const [createCategory, setCreateCategory] = useState<GameCategory>(category || 'wargaming');
  const [createSystem, setCreateSystem] = useState<string>('Warhammer 40k');
  const [createFormat, setCreateFormat] = useState<'1v1' | '2v2'>('1v1');
  const [createTeam, setCreateTeam] = useState<string>('Team 1');
  const [createPoints, setCreatePoints] = useState<number>(2000);
  const [createArmyInput, setCreateArmyInput] = useState<string>('');
  const [createListId, setCreateListId] = useState<string | null>(null);
  const [createOpenList, setCreateOpenList] = useState<boolean>(false);
  const [createDate, setCreateDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [createTime, setCreateTime] = useState<string>('17:00');
  const [createDurationMin, setCreateDurationMin] = useState<number>(180);
  const [createDescription, setCreateDescription] = useState<string>('');
  const [createRestrictions, setCreateRestrictions] = useState<Record<string, string>>({});
  const [availableTablesCount, setAvailableTablesCount] = useState<number | null>(null);
  const [checkingTables, setCheckingTables] = useState(false);
  const [creatingGame, setCreatingGame] = useState(false);
  const [createVirtualClubId, setCreateVirtualClubId] = useState<string | null>(null);

  const physicalClubs = useMemo(() => clubs.filter((c) => !c.is_virtual), [clubs]);
  const virtualClubs = useMemo(
    () =>
      clubs.filter((c) =>
        Boolean(c.is_virtual || c.allow_virtual_games || c.accepts_virtual_games)
      ),
    [clubs]
  );

  useEffect(() => {
    if (!opened) return;
    if (category) {
      setCreateCategory(category);
    }
    if (!createClubId && physicalClubs.length > 0) {
      setCreateClubId(physicalClubs[0].id);
    }
  }, [opened, category, physicalClubs, createClubId]);

  const activeSystemConfig = useMemo(
    () => systemConfigs.find((s) => s.name === createSystem) || null,
    [systemConfigs, createSystem]
  );

  useEffect(() => {
    if (!activeSystemConfig) return;
    if (activeSystemConfig.uses_points && activeSystemConfig.default_points) {
      setCreatePoints(activeSystemConfig.default_points);
    }
    const defaults: Record<string, string> = {};
    for (const r of activeSystemConfig.restrictions || []) {
      if (r.default_value !== null && r.default_value !== undefined) {
        defaults[r.key] = String(r.default_value);
      } else if (r.field_type === 'boolean') {
        defaults[r.key] = 'false';
      }
    }
    setCreateRestrictions(defaults);
    if (!activeSystemConfig.uses_army_lists) {
      setCreateListId(null);
      setCreateOpenList(false);
    }
  }, [activeSystemConfig]);

  const createSystemOptions = useMemo(() => {
    const matching = systemConfigs.filter((s) => s.category === createCategory);
    return matching.map((s) => ({ value: s.name, label: s.name }));
  }, [systemConfigs, createCategory]);

  useEffect(() => {
    if (
      createSystemOptions.length > 0 &&
      !createSystemOptions.some((o) => o.value === createSystem)
    ) {
      setCreateSystem(createSystemOptions[0].value);
    }
  }, [createSystemOptions, createSystem]);

  useEffect(() => {
    if (!opened || createVenueMode === 'virtual' || !createClubId || !createDate || !createTime) {
      setAvailableTablesCount(null);
      return;
    }
    let cancelled = false;
    setCheckingTables(true);
    const startIso = `${createDate}T${createTime}:00`;
    const catParam = activeSystemConfig?.category || createCategory;
    fetch(
      `/api/clubs/${createClubId}/tables/availability?start_time=${encodeURIComponent(
        startIso
      )}&duration_minutes=${createDurationMin}&category=${encodeURIComponent(catParam)}`
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled) {
          const list = Array.isArray(data) ? data : data?.available_tables || data?.tables || [];
          setAvailableTablesCount(Array.isArray(list) ? list.length : null);
        }
      })
      .catch(() => {
        if (!cancelled) setAvailableTablesCount(null);
      })
      .finally(() => {
        if (!cancelled) setCheckingTables(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    opened,
    createVenueMode,
    createClubId,
    createDate,
    createTime,
    createDurationMin,
    activeSystemConfig?.category,
    createCategory,
  ]);

  const selectedCreateClub = useMemo(
    () => clubs.find((c) => c.id === createClubId) || null,
    [clubs, createClubId]
  );
  const selectedCreateClubIsMembersOnly = Boolean(
    selectedCreateClub &&
      (selectedCreateClub.is_private ||
        selectedCreateClub.is_outpost ||
        selectedCreateClub.tier === 'tier_1')
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingGame(true);
    try {
      const startIso = `${createDate}T${createTime}:00`;
      const usesPoints = Boolean(activeSystemConfig?.uses_points);
      const usesLists = Boolean(activeSystemConfig?.uses_army_lists);

      const ok = await onCreateChallenge({
        system: createSystem,
        required_table_type: activeSystemConfig?.category || createCategory,
        is_virtual: createVenueMode === 'virtual',
        club_id: createVenueMode === 'venue' ? createClubId : createVirtualClubId || null,
        format_type: createFormat,
        team: createFormat === '2v2' ? createTeam : null,
        points: usesPoints ? createPoints : null,
        is_structured: false,
        army: createArmyInput.trim() || createSystem,
        army_list_id: usesLists && createListId ? createListId : null,
        is_open_list: usesLists ? createOpenList : false,
        start_time: startIso,
        duration_minutes: createDurationMin,
        description: createDescription.trim() || null,
        restrictions: createRestrictions,
      });
      if (ok) {
        onClose();
        setCreateDescription('');
      }
    } finally {
      setCreatingGame(false);
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={t('createModal.title')}
      size="lg"
      centered
      classNames={{
        content: 'gts-modal-content',
        header: 'gts-modal-header',
        title: 'gts-modal-title',
        close: 'gts-modal-close',
      }}
    >
      <form onSubmit={handleSubmit}>
        <Stack gap="md" className="gts-form">
          {errorMsg && (
            <Alert
              className="gts-alert"
              data-tone="danger"
              title={t('actionError')}
              icon={<IconAlertTriangle size={20} />}
              withCloseButton={Boolean(onClearError)}
              onClose={onClearError}
            >
              {errorMsg}
            </Alert>
          )}
          <Group justify="space-between" align="center" wrap="wrap">
            <SegmentedControl
              size="xs"
              className="gts-segmented"
              value={createVenueMode}
              onChange={(v) => setCreateVenueMode(v as 'venue' | 'virtual')}
              data={[
                { label: t('createModal.venueModeInPerson'), value: 'venue' },
                { label: t('createModal.venueModeVirtual'), value: 'virtual' },
              ]}
            />

            {createVenueMode === 'virtual' ? (
              <Badge
                size="sm"
                variant="outline"
                className="gts-game-meta-tag"
                leftSection={<IconDeviceDesktop size={12} />}
              >
                {t('badges.publicVirtual')}
              </Badge>
            ) : selectedCreateClub ? (
              <Badge
                size="sm"
                variant="outline"
                className="gts-status-badge"
                data-tone={selectedCreateClubIsMembersOnly ? 'warning' : 'success'}
                leftSection={
                  selectedCreateClubIsMembersOnly ? (
                    <IconLock size={12} />
                  ) : (
                    <IconBuilding size={12} />
                  )
                }
              >
                {selectedCreateClubIsMembersOnly
                  ? t('badges.membersOnlyClub')
                  : t('badges.publicStore')}
              </Badge>
            ) : null}
          </Group>

          {createVenueMode === 'venue' && (
            <Select
              label={t('createModal.locationLabel')}
              placeholder={t('createModal.locationPlaceholder')}
              required
              searchable
              value={createClubId}
              onChange={setCreateClubId}
              data={physicalClubs.map((c) => {
                const isClub = Boolean(c.is_private || c.is_outpost || c.tier === 'tier_1');
                const tag = isClub ? t('badges.membersOnlyClub') : t('badges.publicStore');
                return {
                  value: c.id,
                  label: `${c.name} (${tag})`,
                };
              })}
            />
          )}

          {createVenueMode === 'virtual' && virtualClubs.length > 0 && (
            <Select
              label={t('createModal.virtualClubLabel')}
              placeholder={t('createModal.virtualClubPlaceholder')}
              clearable
              searchable
              value={createVirtualClubId}
              onChange={setCreateVirtualClubId}
              data={virtualClubs.map((c) => ({
                value: c.id,
                label: c.name,
              }))}
            />
          )}

          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
            <Select
              label={t('createModal.categoryLabel')}
              value={createCategory}
              onChange={(v) => setCreateCategory((v as GameCategory) || 'wargaming')}
              data={[
                { value: 'wargaming', label: t('categories.wargaming') },
                { value: 'tcg', label: t('categories.tcg') },
              ]}
            />
            <Select
              label={t('createModal.systemLabel')}
              required
              searchable
              value={createSystem}
              onChange={(v) => v && setCreateSystem(v)}
              data={createSystemOptions}
            />
          </SimpleGrid>

          <SimpleGrid cols={{ base: 1, sm: activeSystemConfig?.uses_points ? 3 : 2 }} spacing="sm">
            <Select
              label={t('createModal.formatLabel')}
              value={createFormat}
              onChange={(v) => setCreateFormat((v as '1v1' | '2v2') || '1v1')}
              data={[
                { value: '1v1', label: t('createModal.format1v1') },
                { value: '2v2', label: t('createModal.format2v2') },
              ]}
            />

            {createFormat === '2v2' && (
              <Select
                label={t('team')}
                value={createTeam}
                onChange={(v) => setCreateTeam(v || 'Team 1')}
                data={[
                  { value: 'Team 1', label: t('card.team1') },
                  { value: 'Team 2', label: t('card.team2') },
                ]}
              />
            )}

            {activeSystemConfig?.uses_points && (
              <NumberInput
                label={t('createModal.pointsLabel')}
                min={100}
                max={10000}
                step={250}
                value={createPoints}
                onChange={(v) => setCreatePoints(Number(v) || 2000)}
              />
            )}
          </SimpleGrid>

          {activeSystemConfig &&
            activeSystemConfig.restrictions.length > 0 &&
            (() => {
              const inputRestrictions = activeSystemConfig.restrictions.filter(
                (r) => r.field_type !== 'boolean'
              );
              const booleanRestrictions = activeSystemConfig.restrictions.filter(
                (r) => r.field_type === 'boolean'
              );
              return (
                <>
                  <Divider
                    label={t('createModal.restrictionsSection', {
                      system: activeSystemConfig.name,
                    })}
                    labelPosition="left"
                    className="gts-divider"
                  />
                  {inputRestrictions.length > 0 && (
                    <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm" className="gts-align-end">
                      {inputRestrictions.map((r) => {
                        const currentVal = createRestrictions[r.key] ?? r.default_value ?? '';
                        const localizedLabel = isDe ? r.label_de || r.label : r.label_en || r.label;

                        if (r.field_type === 'select') {
                          return (
                            <Select
                              key={r.id}
                              label={localizedLabel}
                              required={r.is_required}
                              value={currentVal || null}
                              onChange={(val) =>
                                setCreateRestrictions((prev) => ({
                                  ...prev,
                                  [r.key]: val || '',
                                }))
                              }
                              data={r.options.map((o) => ({
                                value: o.value,
                                label: isDe ? o.label_de || o.label : o.label_en || o.label,
                              }))}
                            />
                          );
                        }

                        if (r.field_type === 'number') {
                          return (
                            <NumberInput
                              key={r.id}
                              label={localizedLabel}
                              required={r.is_required}
                              value={currentVal !== '' ? Number(currentVal) : ''}
                              onChange={(val) =>
                                setCreateRestrictions((prev) => ({
                                  ...prev,
                                  [r.key]: String(val ?? ''),
                                }))
                              }
                            />
                          );
                        }

                        return (
                          <TextInput
                            key={r.id}
                            label={localizedLabel}
                            required={r.is_required}
                            value={currentVal}
                            onChange={(e) => {
                              const val = e.currentTarget.value;
                              setCreateRestrictions((prev) => ({
                                ...prev,
                                [r.key]: val,
                              }));
                            }}
                          />
                        );
                      })}
                    </SimpleGrid>
                  )}

                  {booleanRestrictions.length > 0 && (
                    <Group gap="lg" wrap="wrap" pt={4}>
                      {booleanRestrictions.map((r) => {
                        const currentVal = createRestrictions[r.key] ?? r.default_value ?? '';
                        const localizedLabel = isDe ? r.label_de || r.label : r.label_en || r.label;
                        return (
                          <Switch
                            key={r.id}
                            size="sm"
                            label={localizedLabel}
                            checked={currentVal === 'true'}
                            onChange={(e) => {
                              const checked = e.currentTarget.checked;
                              setCreateRestrictions((prev) => ({
                                ...prev,
                                [r.key]: checked ? 'true' : 'false',
                              }));
                            }}
                          />
                        );
                      })}
                    </Group>
                  )}
                </>
              );
            })()}

          <Divider
            label={t('createModal.scheduleSection')}
            labelPosition="left"
            className="gts-divider"
          />

          <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="sm">
            <TextInput
              label={t('createModal.dateLabel')}
              type="date"
              required
              value={createDate}
              onChange={(e) => setCreateDate(e.currentTarget.value)}
            />
            <TextInput
              label={t('createModal.startTimeLabel')}
              type="time"
              required
              value={createTime}
              onChange={(e) => setCreateTime(e.currentTarget.value)}
            />
            <NumberInput
              label={t('createModal.durationMinutesLabel')}
              min={60}
              max={600}
              step={30}
              value={createDurationMin}
              onChange={(v) => setCreateDurationMin(Number(v) || 180)}
            />
          </SimpleGrid>

          {createVenueMode === 'venue' && createClubId && (
            <Group justify="space-between" align="center">
              <Text size="xs" className="gts-text-muted">
                {t('createModal.tableAvailabilityLabel')}
              </Text>
              {checkingTables ? (
                <Badge size="xs" variant="outline" className="gts-game-meta-tag">
                  {t('createModal.checkingTables')}
                </Badge>
              ) : availableTablesCount !== null ? (
                <Badge
                  size="xs"
                  variant="outline"
                  className="gts-status-badge"
                  data-tone={availableTablesCount > 0 ? 'success' : 'danger'}
                >
                  {availableTablesCount > 0
                    ? t('createModal.tablesAvailable', { count: availableTablesCount })
                    : t('createModal.noTablesAvailable')}
                </Badge>
              ) : null}
            </Group>
          )}

          <SimpleGrid
            cols={{ base: 1, sm: activeSystemConfig?.uses_army_lists ? 2 : 1 }}
            spacing="sm"
          >
            <TextInput
              label={
                createCategory === 'tcg'
                  ? t('createModal.deckLabel')
                  : createCategory === 'rpg'
                    ? t('createModal.campaignLabel')
                    : t('createModal.factionLabel')
              }
              placeholder={
                createCategory === 'tcg'
                  ? t('createModal.deckPlaceholder')
                  : createCategory === 'rpg'
                    ? t('createModal.campaignPlaceholder')
                    : t('createModal.factionPlaceholder')
              }
              value={createArmyInput}
              onChange={(e) => setCreateArmyInput(e.currentTarget.value)}
            />

            {activeSystemConfig?.uses_army_lists && (
              <Select
                label={t('armyListOptional')}
                clearable
                value={createListId}
                onChange={setCreateListId}
                data={armyLists.map((l) => ({
                  value: String(l.id),
                  label: `${l.name}${l.points ? ` (${t('pointsBadge', { points: l.points })})` : ''}`,
                }))}
              />
            )}
          </SimpleGrid>

          {activeSystemConfig?.uses_army_lists && (
            <Switch
              size="xs"
              label={t('createModal.openListToggle')}
              checked={createOpenList}
              onChange={(e) => setCreateOpenList(e.currentTarget.checked)}
            />
          )}

          <Textarea
            label={t('createModal.descriptionLabel')}
            minRows={2}
            value={createDescription}
            onChange={(e) => setCreateDescription(e.currentTarget.value)}
          />

          <Group justify="flex-end" gap="xs">
            <Button
              type="button"
              variant="default"
              className="gts-btn-ghost"
              onClick={onClose}
            >
              {t('cancel')}
            </Button>
            <Button
              type="submit"
              variant="default"
              className="brand-logo gts-btn-primary"
              loading={creatingGame}
              disabled={
                (createVenueMode === 'venue' &&
                  (!createClubId || availableTablesCount === 0)) ||
                (Boolean(activeSystemConfig?.uses_army_lists) &&
                  createOpenList &&
                  !createListId)
              }
            >
              {t('createModal.submit')}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
