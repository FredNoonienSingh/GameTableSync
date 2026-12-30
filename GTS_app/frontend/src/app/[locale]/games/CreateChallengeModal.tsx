'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  Alert, Badge, Button, Divider, Group, Modal, NumberInput, SegmentedControl,
  Select, SimpleGrid, Stack, Switch, Text, Textarea, TextInput,
} from '@mantine/core';
import {
  IconAlertTriangle,
  IconBuilding,
  IconClock,
  IconDeviceDesktop,
  IconLock,
} from '@tabler/icons-react';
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
  /** Optional locked store/club when requesting a game directly from a storefront */
  lockedClub?: ClubDirectoryItem | null;
  /** Optional initial date (YYYY-MM-DD), time (HH:MM), and duration (minutes) */
  initialDate?: string;
  initialTime?: string;
  initialDurationMin?: number;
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
  lockedClub = null,
  initialDate,
  initialTime,
  initialDurationMin,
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
  const [availabilityOnRequest, setAvailabilityOnRequest] = useState<boolean>(false);
  const [availabilityIsOpenSlot, setAvailabilityIsOpenSlot] = useState<boolean>(true);
  const [checkingTables, setCheckingTables] = useState(false);
  const [creatingGame, setCreatingGame] = useState(false);
  const [createVirtualClubId, setCreateVirtualClubId] = useState<string | null>(null);

  const effectiveClubs = useMemo(() => {
    if (!lockedClub) return clubs;
    const exists = clubs.some((c) => c.id === lockedClub.id);
    return exists ? clubs : [lockedClub, ...clubs];
  }, [clubs, lockedClub]);

  const physicalClubs = useMemo(
    () => effectiveClubs.filter((c) => !c.is_virtual),
    [effectiveClubs]
  );
  const virtualClubs = useMemo(
    () =>
      effectiveClubs.filter((c) =>
        Boolean(c.is_virtual || c.allow_virtual_games || c.accepts_virtual_games)
      ),
    [effectiveClubs]
  );

  useEffect(() => {
    if (!opened) return;
    if (initialDate) setCreateDate(initialDate);
    if (initialTime) setCreateTime(initialTime);
    if (initialDurationMin) setCreateDurationMin(initialDurationMin);

    if (lockedClub) {
      if (lockedClub.is_virtual) {
        setCreateVenueMode('virtual');
        setCreateVirtualClubId(lockedClub.id);
        setCreateClubId(null);
      } else {
        setCreateVenueMode('venue');
        setCreateClubId(lockedClub.id);
        setCreateVirtualClubId(
          lockedClub.allow_virtual_games || lockedClub.accepts_virtual_games
            ? lockedClub.id
            : null
        );
      }
      const cats = (lockedClub.categories || []).map((c) =>
        c.toLowerCase() === 'tabletop' ? 'wargaming' : c.toLowerCase()
      );
      if (category) {
        setCreateCategory(category);
      } else if (cats.length > 0 && (cats[0] === 'wargaming' || cats[0] === 'tcg' || cats[0] === 'rpg')) {
        setCreateCategory(cats[0] as GameCategory);
      }
      return;
    }

    if (category) {
      setCreateCategory(category);
    }
    if (!createClubId && physicalClubs.length > 0) {
      setCreateClubId(physicalClubs[0].id);
    }
  }, [
    opened,
    category,
    physicalClubs,
    createClubId,
    lockedClub,
    initialDate,
    initialTime,
    initialDurationMin,
  ]);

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
    if (lockedClub && Array.isArray(lockedClub.game_systems) && lockedClub.game_systems.length > 0) {
      const clubSysSet = new Set(lockedClub.game_systems.map((n) => n.trim().toLowerCase()));
      const clubMatching = matching.filter((s) => clubSysSet.has(s.name.trim().toLowerCase()));
      if (clubMatching.length > 0) {
        return clubMatching.map((s) => ({ value: s.name, label: s.name }));
      }
    }
    return matching.map((s) => ({ value: s.name, label: s.name }));
  }, [systemConfigs, createCategory, lockedClub]);

  const categoryOptions = useMemo(() => {
    const base: Array<{ value: GameCategory; label: string }> = [
      { value: 'wargaming', label: t('categories.wargaming') },
      { value: 'tcg', label: t('categories.tcg') },
    ];
    if (systemConfigs.some((s) => s.category === 'rpg')) {
      base.push({ value: 'rpg', label: t('categories.rpg') });
    }
    if (lockedClub && Array.isArray(lockedClub.categories) && lockedClub.categories.length > 0) {
      const allowed = new Set(
        lockedClub.categories.map((c) => (c.toLowerCase() === 'tabletop' ? 'wargaming' : c.toLowerCase()))
      );
      const filtered = base.filter((o) => allowed.has(o.value));
      if (filtered.length > 0) return filtered;
    }
    return base;
  }, [t, systemConfigs, lockedClub]);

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
      setAvailabilityOnRequest(false);
      setAvailabilityIsOpenSlot(true);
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
          setAvailabilityOnRequest(Boolean(data?.opening_hours_on_request));
          setAvailabilityIsOpenSlot(data?.is_open_during_slot !== false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAvailableTablesCount(null);
          setAvailabilityOnRequest(false);
          setAvailabilityIsOpenSlot(true);
        }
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
    () =>
      lockedClub ??
      effectiveClubs.find((c) => c.id === createClubId) ??
      null,
    [lockedClub, effectiveClubs, createClubId]
  );
  const selectedCreateClubIsMembersOnly = Boolean(
    selectedCreateClub &&
      (selectedCreateClub.is_private ||
        selectedCreateClub.is_outpost ||
        selectedCreateClub.tier === 'tier_1')
  );
  const isSelectedClubOnRequest = Boolean(
    createVenueMode === 'venue' &&
      (selectedCreateClub?.opening_hours_on_request || availabilityOnRequest)
  );
  const lockedCanToggleVirtual = Boolean(
    lockedClub && !lockedClub.is_virtual && (lockedClub.allow_virtual_games || lockedClub.accepts_virtual_games)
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
      title={
        lockedClub
          ? t('createModal.requestAtVenueTitle', { venue: lockedClub.name })
          : t('createModal.title')
      }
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
            {(!lockedClub || lockedCanToggleVirtual) && (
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
            )}

            {lockedClub && !lockedCanToggleVirtual && (
              <Group gap="xs">
                {lockedClub.is_virtual ? (
                  <IconDeviceDesktop size={16} className="gts-section-icon" />
                ) : (
                  <IconBuilding size={16} className="gts-section-icon" />
                )}
                <Text size="sm" fw={700} className="gts-text-heading">
                  {lockedClub.name}
                </Text>
              </Group>
            )}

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
              <Group gap="xs">
                {isSelectedClubOnRequest && (
                  <Badge
                    size="sm"
                    variant="outline"
                    className="gts-status-badge"
                    data-tone="warning"
                    leftSection={<IconClock size={12} />}
                  >
                    {t('badges.onRequestClub')}
                  </Badge>
                )}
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
              </Group>
            ) : null}
          </Group>

          {isSelectedClubOnRequest && (
            <Alert
              className="gts-alert"
              data-tone="info"
              icon={<IconClock size={16} />}
            >
              {t('createModal.onRequestApprovalNotice')}
            </Alert>
          )}

          {!lockedClub && createVenueMode === 'venue' && (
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

          {!lockedClub && createVenueMode === 'virtual' && virtualClubs.length > 0 && (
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
              data={categoryOptions}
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
                  data-tone={
                    availableTablesCount === 0
                      ? 'danger'
                      : isSelectedClubOnRequest
                        ? 'warning'
                        : 'success'
                  }
                >
                  {availableTablesCount > 0
                    ? isSelectedClubOnRequest
                      ? t('createModal.tablesOnRequest', { count: availableTablesCount })
                      : t('createModal.tablesAvailable', { count: availableTablesCount })
                    : !availabilityIsOpenSlot
                      ? t('createModal.venueClosedSlot')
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
              {lockedClub || isSelectedClubOnRequest
                ? t('createModal.requestSubmit')
                : t('createModal.submit')}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
