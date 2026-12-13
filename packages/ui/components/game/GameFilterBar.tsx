'use client';

import { useMemo } from 'react';
import {
  Paper,
  Grid,
  Select,
  Text,
  SegmentedControl,
  NumberInput,
  TextInput,
  Group,
  Button,
  Divider,
  SimpleGrid,
  Stack,
  Badge,
} from '@mantine/core';
import {
  IconSearch,
  IconArrowsSort,
  IconCurrentLocation,
  IconList,
  IconLayoutGrid,
} from '@tabler/icons-react';
import { useLocale, useTranslations } from 'next-intl';

export interface GameFilterRestrictionOption {
  value: string;
  label: string;
  label_en?: string;
  label_de?: string;
}

export interface GameFilterRestrictionDef {
  id: string;
  key: string;
  label: string;
  label_en?: string;
  label_de?: string;
  field_type: 'boolean' | 'select' | 'number' | 'text' | string;
  options?: GameFilterRestrictionOption[];
}

export interface GameFilterSystemConfig {
  id: string;
  name: string;
  category: string;
  uses_points: boolean;
  default_points?: number | null;
  restrictions: GameFilterRestrictionDef[];
}

export type GameSortOption =
  | 'soonest'
  | 'newest'
  | 'oldest'
  | 'distance'
  | 'points_desc'
  | 'points_asc';

export interface GameFilterValues {
  system: string | null;
  venue: 'all' | 'club' | 'virtual' | string;
  pairingSystem?: 'all' | 'swiss' | 'ko' | string;
  maxPoints: number | '';
  dateFrom: string;
  dateTo: string;
  sortBy?: GameSortOption;
  restrictions?: Record<string, string>;
}

export interface GameFilterBarProps {
  values: GameFilterValues;
  systemOptions?: string[];
  systemConfigs?: GameFilterSystemConfig[];
  showPairingSystemFilter?: boolean;
  viewMode?: 'list' | 'cards';
  onViewModeChange?: (mode: 'list' | 'cards') => void;
  geoStatus?: 'idle' | 'loading' | 'ready' | 'denied';
  onRequestGeo?: () => void;
  onChange: (next: GameFilterValues) => void;
  onReset: () => void;
}

const inputClassNames = {
  input: 'gts-input-field',
  label: 'gts-input-label',
};

export function GameFilterBar({
  values,
  systemOptions,
  systemConfigs,
  showPairingSystemFilter = false,
  viewMode,
  onViewModeChange,
  geoStatus = 'idle',
  onRequestGeo,
  onChange,
  onReset,
}: GameFilterBarProps) {
  const t = useTranslations();
  const locale = useLocale();
  const isDe = locale === 'de';
  const tr = (key: string, fallback: string) =>
    t.has(key as any) ? t(key as any) : fallback;

  const resolvedSystemNames = useMemo(() => {
    const names = new Set<string>();
    for (const cfg of systemConfigs || []) {
      if (cfg.name) names.add(cfg.name);
    }
    for (const s of systemOptions || []) {
      if (s) names.add(s);
    }
    return Array.from(names).sort();
  }, [systemConfigs, systemOptions]);

  const activeSystemConfig = useMemo(() => {
    if (!values.system || !systemConfigs?.length) return null;
    return systemConfigs.find((c) => c.name === values.system) || null;
  }, [values.system, systemConfigs]);

  const anySystemUsesPoints = useMemo(() => {
    if (!systemConfigs || systemConfigs.length === 0) return true;
    return systemConfigs.some((c) => c.uses_points);
  }, [systemConfigs]);

  const showPointsFilter = activeSystemConfig
    ? activeSystemConfig.uses_points
    : anySystemUsesPoints;

  const activeRestrictions = activeSystemConfig?.restrictions || [];
  const restrictionValues = values.restrictions || {};
  const sortBy = values.sortBy || 'soonest';

  const sortOptions = useMemo(() => {
    const opts = [
      { value: 'soonest', label: tr('GameFilter.sortSoonest', 'Nächster Termin') },
      { value: 'newest', label: tr('GameFilter.sortNewest', 'Neueste zuerst') },
      { value: 'oldest', label: tr('GameFilter.sortOldest', 'Älteste zuerst') },
      { value: 'distance', label: tr('GameFilter.sortDistance', 'Entfernung (Nächste)') },
    ];
    if (showPointsFilter) {
      opts.push(
        { value: 'points_desc', label: tr('GameFilter.sortPointsDesc', 'Punkte (Absteigend)') },
        { value: 'points_asc', label: tr('GameFilter.sortPointsAsc', 'Punkte (Aufsteigend)') }
      );
    }
    return opts;
  }, [showPointsFilter, locale]);

  const handleSystemChange = (nextSystem: string | null) => {
    onChange({
      ...values,
      system: nextSystem,
      maxPoints: '',
      restrictions: {},
    });
  };

  const handleRestrictionChange = (key: string, val: string) => {
    const next = { ...restrictionValues };
    if (!val) {
      delete next[key];
    } else {
      next[key] = val;
    }
    onChange({ ...values, restrictions: next });
  };

  return (
    <Paper p="md" radius="md" className="gts-filter-bar">
      <Stack gap="md">
        <Grid gap="md" align="flex-end">
          <Grid.Col span={{ base: 12, sm: 6, lg: showPointsFilter ? 3 : 4 }}>
            <Select
              label={tr('GameFilter.system', 'SPIELSYSTEM')}
              placeholder={tr('GameFilter.allSystems', 'Alle Systeme')}
              data={resolvedSystemNames}
              value={values.system}
              onChange={handleSystemChange}
              clearable
              searchable
              classNames={inputClassNames}
            />
          </Grid.Col>

          <Grid.Col span={{ base: 12, sm: 6, lg: showPairingSystemFilter ? 2 : showPointsFilter ? 3 : 4 }}>
            <Text className="gts-input-label" mb={4}>
              {tr('GameFilter.venue', 'PLATTFORM / ORT')}
            </Text>
            <SegmentedControl
              fullWidth
              size="sm"
              value={values.venue}
              onChange={(val) => onChange({ ...values, venue: val })}
              data={[
                { label: tr('GameFilter.venueAll', 'Alle'), value: 'all' },
                { label: tr('GameFilter.venueClub', 'Vor Ort'), value: 'club' },
                { label: tr('GameFilter.venueVirtual', 'Online'), value: 'virtual' },
              ]}
            />
          </Grid.Col>

          {showPairingSystemFilter && (
            <Grid.Col span={{ base: 12, sm: 6, lg: 2 }}>
              <Text className="gts-input-label" mb={4}>
                {tr('GameFilter.pairingSystem', 'TURNIERSYSTEM')}
              </Text>
              <SegmentedControl
                fullWidth
                size="sm"
                value={values.pairingSystem || 'all'}
                onChange={(val) => onChange({ ...values, pairingSystem: val })}
                data={[
                  { label: tr('GameFilter.pairingAll', 'Alle'), value: 'all' },
                  { label: tr('GameFilter.pairingSwiss', 'Swiss'), value: 'swiss' },
                  { label: tr('GameFilter.pairingKo', 'KO'), value: 'ko' },
                ]}
              />
            </Grid.Col>
          )}

          {showPointsFilter && (
            <Grid.Col span={{ base: 12, sm: 4, lg: 2 }}>
              <NumberInput
                label={tr('GameFilter.maxPoints', 'MAX. PUNKTE')}
                placeholder={String(activeSystemConfig?.default_points || 2000)}
                value={values.maxPoints}
                onChange={(val) => onChange({ ...values, maxPoints: val as number | '' })}
                min={0}
                step={250}
                hideControls
                classNames={inputClassNames}
              />
            </Grid.Col>
          )}

          <Grid.Col span={{ base: 6, sm: showPointsFilter ? 4 : 6, lg: 2 }}>
            <TextInput
              type="date"
              label={tr('GameFilter.dateFrom', 'FRÜHESTENS')}
              value={values.dateFrom}
              onChange={(e) => onChange({ ...values, dateFrom: e.currentTarget.value })}
              classNames={inputClassNames}
            />
          </Grid.Col>

          <Grid.Col span={{ base: 6, sm: showPointsFilter ? 4 : 6, lg: 2 }}>
            <TextInput
              type="date"
              label={tr('GameFilter.dateTo', 'SPÄTESTENS')}
              value={values.dateTo}
              onChange={(e) => onChange({ ...values, dateTo: e.currentTarget.value })}
              classNames={inputClassNames}
            />
          </Grid.Col>
        </Grid>

        {/* Dynamic Per-System Filters from GameSystemConfig.restrictions */}
        {activeRestrictions.length > 0 && (
          <>
            <Divider className="gts-divider" />
            <Stack gap="xs">
              <Text size="xs" className="gts-eyebrow">
                {tr('GameFilter.systemFiltersTitle', 'SYSTEM-FILTER')} — {activeSystemConfig?.name}
              </Text>
              <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="sm">
                {activeRestrictions.map((r) => {
                  const rLabel = isDe ? r.label_de || r.label : r.label_en || r.label;
                  const currentVal = restrictionValues[r.key] ?? '';

                  if (r.field_type === 'select' && (r.options || []).length > 0) {
                    return (
                      <Select
                        key={r.id || r.key}
                        label={rLabel}
                        placeholder={tr('GameFilter.any', 'Beliebig')}
                        clearable
                        value={currentVal || null}
                        onChange={(v) => handleRestrictionChange(r.key, v || '')}
                        data={(r.options || []).map((o) => ({
                          value: o.value,
                          label: isDe ? o.label_de || o.label : o.label_en || o.label,
                        }))}
                        classNames={inputClassNames}
                      />
                    );
                  }

                  if (r.field_type === 'boolean') {
                    return (
                      <div key={r.id || r.key}>
                        <Text className="gts-input-label" mb={4}>
                          {rLabel}
                        </Text>
                        <SegmentedControl
                          fullWidth
                          size="sm"
                          value={currentVal}
                          onChange={(v) => handleRestrictionChange(r.key, v)}
                          data={[
                            { label: tr('GameFilter.any', 'Alle'), value: '' },
                            { label: tr('GameFilter.yes', 'Ja'), value: 'true' },
                            { label: tr('GameFilter.no', 'Nein'), value: 'false' },
                          ]}
                        />
                      </div>
                    );
                  }

                  if (r.field_type === 'number') {
                    return (
                      <NumberInput
                        key={r.id || r.key}
                        label={rLabel}
                        placeholder={tr('GameFilter.any', 'Beliebig')}
                        value={currentVal === '' ? '' : Number(currentVal)}
                        onChange={(v) =>
                          handleRestrictionChange(r.key, v === '' ? '' : String(v))
                        }
                        hideControls
                        classNames={inputClassNames}
                      />
                    );
                  }

                  return (
                    <TextInput
                      key={r.id || r.key}
                      label={rLabel}
                      placeholder={tr('GameFilter.any', 'Beliebig')}
                      value={currentVal}
                      onChange={(e) => handleRestrictionChange(r.key, e.currentTarget.value)}
                      classNames={inputClassNames}
                    />
                  );
                })}
              </SimpleGrid>
            </Stack>
          </>
        )}

        {/* Bottom Utility Bar: Sort + Location + View Mode + Reset */}
        <Group justify="space-between" align="center" wrap="wrap" gap="sm">
          <Group gap="sm" align="center" wrap="wrap">
            <Select
              size="xs"
              w={210}
              leftSection={<IconArrowsSort size={14} />}
              aria-label={tr('GameFilter.sortBy', 'Sortieren nach')}
              value={sortBy}
              onChange={(val) => {
                const nextSort = (val as GameSortOption) || 'soonest';
                onChange({ ...values, sortBy: nextSort });
                if (nextSort === 'distance' && geoStatus === 'idle' && onRequestGeo) {
                  onRequestGeo();
                }
              }}
              data={sortOptions}
              classNames={inputClassNames}
            />

            {onRequestGeo && (
              geoStatus === 'ready' ? (
                <Badge
                  size="sm"
                  variant="outline"
                  className="gts-status-badge"
                  data-tone="success"
                  leftSection={<IconCurrentLocation size={12} />}
                >
                  {tr('GameFilter.locationActive', 'Standort aktiv')}
                </Badge>
              ) : (
                <Button
                  size="xs"
                  variant="default"
                  className="gts-btn-ghost"
                  loading={geoStatus === 'loading'}
                  leftSection={<IconCurrentLocation size={14} />}
                  onClick={onRequestGeo}
                >
                  {geoStatus === 'denied'
                    ? tr('GameFilter.locationDenied', 'Standort blockiert')
                    : tr('GameFilter.useLocation', 'Standort nutzen')}
                </Button>
              )
            )}
          </Group>

          <Group gap="sm" align="center" wrap="wrap">
            {viewMode && onViewModeChange && (
              <SegmentedControl
                size="xs"
                className="gts-segmented"
                value={viewMode}
                onChange={(v) => onViewModeChange(v as 'list' | 'cards')}
                data={[
                  {
                    value: 'list',
                    label: (
                      <Group gap={5} wrap="nowrap">
                        <IconList size={14} />
                        <span>{tr('GameFilter.viewList', 'Liste')}</span>
                      </Group>
                    ),
                  },
                  {
                    value: 'cards',
                    label: (
                      <Group gap={5} wrap="nowrap">
                        <IconLayoutGrid size={14} />
                        <span>{tr('GameFilter.viewCards', 'Karten')}</span>
                      </Group>
                    ),
                  },
                ]}
              />
            )}

            <Button
              variant="outline"
              size="xs"
              leftSection={<IconSearch size={14} />}
              className="brand-logo"
              onClick={onReset}
            >
              {tr('GameFilter.reset', 'FILTER ZURÜCKSETZEN')}
            </Button>
          </Group>
        </Group>
      </Stack>
    </Paper>
  );
}
