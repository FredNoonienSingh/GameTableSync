'use client';

import { useMemo, useState } from 'react';
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Divider,
  Drawer,
  Grid,
  Group,
  NumberInput,
  Paper,
  SegmentedControl,
  Select,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Tooltip,
} from '@mantine/core';
import {
  IconAdjustmentsHorizontal,
  IconArrowsSort,
  IconCurrentLocation,
  IconLayoutGrid,
  IconList,
  IconSearch,
  IconX,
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
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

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

  const handleSortChange = (val: string | null) => {
    const nextSort = (val as GameSortOption) || 'soonest';
    onChange({ ...values, sortBy: nextSort });
    if (nextSort === 'distance' && geoStatus === 'idle' && onRequestGeo) {
      onRequestGeo();
    }
  };

  // Build removable chips for active filters (e-commerce mobile bar summary)
  const activeChips = useMemo(() => {
    const chips: Array<{ key: string; label: string; onClear: () => void }> = [];

    if (values.system) {
      chips.push({
        key: 'system',
        label: values.system,
        onClear: () => handleSystemChange(null),
      });
    }
    if (values.venue && values.venue !== 'all') {
      chips.push({
        key: 'venue',
        label:
          values.venue === 'virtual'
            ? tr('GameFilter.venueVirtual', 'Online')
            : tr('GameFilter.venueClub', 'Vor Ort'),
        onClear: () => onChange({ ...values, venue: 'all' }),
      });
    }
    if (showPairingSystemFilter && values.pairingSystem && values.pairingSystem !== 'all') {
      chips.push({
        key: 'pairing',
        label:
          values.pairingSystem === 'ko'
            ? tr('GameFilter.pairingKo', 'KO')
            : tr('GameFilter.pairingSwiss', 'Swiss'),
        onClear: () => onChange({ ...values, pairingSystem: 'all' }),
      });
    }
    if (showPointsFilter && values.maxPoints !== '' && Number(values.maxPoints) > 0) {
      chips.push({
        key: 'maxPoints',
        label: `≤ ${values.maxPoints}`,
        onClear: () => onChange({ ...values, maxPoints: '' }),
      });
    }
    if (values.dateFrom) {
      chips.push({
        key: 'dateFrom',
        label: `≥ ${values.dateFrom}`,
        onClear: () => onChange({ ...values, dateFrom: '' }),
      });
    }
    if (values.dateTo) {
      chips.push({
        key: 'dateTo',
        label: `≤ ${values.dateTo}`,
        onClear: () => onChange({ ...values, dateTo: '' }),
      });
    }
    for (const [rKey, rVal] of Object.entries(restrictionValues)) {
      if (!rVal) continue;
      const rDef = activeRestrictions.find((d) => d.key === rKey);
      const rLabel = rDef ? (isDe ? rDef.label_de || rDef.label : rDef.label_en || rDef.label) : rKey;
      chips.push({
        key: `r:${rKey}`,
        label: `${rLabel}: ${rVal}`,
        onClear: () => handleRestrictionChange(rKey, ''),
      });
    }
    return chips;
  }, [values, showPairingSystemFilter, showPointsFilter, restrictionValues, activeRestrictions, isDe]);

  const activeFilterCount = activeChips.length;

  const renderFilterFields = (inDrawer: boolean) => (
    <Stack gap="md">
      <Grid gap="md" align="flex-end">
        <Grid.Col span={inDrawer ? 12 : { base: 12, sm: 6, lg: showPointsFilter ? 3 : 4 }}>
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

        <Grid.Col
          span={
            inDrawer
              ? 12
              : { base: 12, sm: 6, lg: showPairingSystemFilter ? 2 : showPointsFilter ? 3 : 4 }
          }
        >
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
          <Grid.Col span={inDrawer ? 12 : { base: 12, sm: 6, lg: 2 }}>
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
          <Grid.Col span={inDrawer ? 12 : { base: 12, sm: 4, lg: 2 }}>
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

        <Grid.Col span={inDrawer ? 6 : { base: 6, sm: showPointsFilter ? 4 : 6, lg: 2 }}>
          <TextInput
            type="date"
            label={tr('GameFilter.dateFrom', 'FRÜHESTENS')}
            value={values.dateFrom}
            onChange={(e) => onChange({ ...values, dateFrom: e.currentTarget.value })}
            classNames={inputClassNames}
          />
        </Grid.Col>

        <Grid.Col span={inDrawer ? 6 : { base: 6, sm: showPointsFilter ? 4 : 6, lg: 2 }}>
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
            <SimpleGrid cols={inDrawer ? 1 : { base: 1, sm: 2, md: 3 }} spacing="sm">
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

      {inDrawer && onRequestGeo && (
        <>
          <Divider className="gts-divider" />
          <Group justify="space-between" align="center">
            <Text size="xs" className="gts-input-label">
              {tr('GameFilter.sortDistance', 'Entfernung (Nächste)')}
            </Text>
            {geoStatus === 'ready' ? (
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
            )}
          </Group>
        </>
      )}
    </Stack>
  );

  return (
    <>
      {/* =================================================================
          MOBILE COMPACT E-COMMERCE TOOLBAR (< 768px)
          Single sleek row: [Filter (N)] + [Sort ▾] + [List/Cards toggle]
          + removable active filter chips strip underneath when active.
         ================================================================= */}
      <Box hiddenFrom="sm">
        <Paper radius="md" className="gts-filter-bar gts-mobile-filter-bar">
          <Group gap="xs" wrap="nowrap" align="center">
            <Button
              size="xs"
              variant="default"
              className={activeFilterCount > 0 ? 'gts-btn-secondary gts-shrink-0' : 'gts-btn-ghost gts-shrink-0'}
              leftSection={<IconAdjustmentsHorizontal size={15} />}
              rightSection={
                activeFilterCount > 0 ? (
                  <Badge size="xs" circle className="gts-tier-badge">
                    {activeFilterCount}
                  </Badge>
                ) : undefined
              }
              onClick={() => setMobileDrawerOpen(true)}
            >
              {tr('GameFilter.filtersBtn', 'Filter')}
            </Button>

            <Select
              size="xs"
              className="gts-mobile-filter-sort"
              leftSection={<IconArrowsSort size={14} />}
              aria-label={tr('GameFilter.sortBy', 'Sortieren nach')}
              value={sortBy}
              onChange={handleSortChange}
              data={sortOptions}
              classNames={inputClassNames}
            />

            {viewMode && onViewModeChange && (
              <Tooltip
                label={
                  viewMode === 'cards'
                    ? tr('GameFilter.viewList', 'Liste')
                    : tr('GameFilter.viewCards', 'Karten')
                }
              >
                <ActionIcon
                  variant="default"
                  size="md"
                  className="gts-icon-btn gts-shrink-0"
                  aria-label={
                    viewMode === 'cards'
                      ? tr('GameFilter.viewList', 'Liste')
                      : tr('GameFilter.viewCards', 'Karten')
                  }
                  onClick={() => onViewModeChange(viewMode === 'cards' ? 'list' : 'cards')}
                >
                  {viewMode === 'cards' ? <IconList size={16} /> : <IconLayoutGrid size={16} />}
                </ActionIcon>
              </Tooltip>
            )}
          </Group>

          {activeChips.length > 0 && (
            <div className="gts-mobile-filter-chips">
              {activeChips.map((chip) => (
                <Button
                  key={chip.key}
                  size="compact-xs"
                  variant="default"
                  className="gts-btn-ghost gts-mobile-filter-chip"
                  rightSection={<IconX size={12} />}
                  onClick={chip.onClear}
                >
                  {chip.label}
                </Button>
              ))}
              {activeChips.length > 1 && (
                <Button
                  size="compact-xs"
                  variant="subtle"
                  color="red"
                  className="gts-mobile-filter-chip"
                  onClick={onReset}
                >
                  {tr('GameFilter.clearAllShort', 'Alle löschen')}
                </Button>
              )}
            </div>
          )}
        </Paper>

        {/* Slide-Up Mobile Filter Drawer (Online-Store Style) */}
        <Drawer
          opened={mobileDrawerOpen}
          onClose={() => setMobileDrawerOpen(false)}
          position="bottom"
          size="84%"
          title={
            <Group gap="xs">
              <IconAdjustmentsHorizontal size={18} className="gts-section-icon" />
              <Text fw={700} size="sm" className="brand-logo gts-text-heading">
                {tr('GameFilter.drawerTitle', 'FILTER & OPTIONEN')}
              </Text>
              {activeFilterCount > 0 && (
                <Badge size="xs" variant="outline" className="gts-tier-badge">
                  {activeFilterCount}
                </Badge>
              )}
            </Group>
          }
          classNames={{
            content: 'gts-mobile-filter-drawer-content',
            header: 'gts-mobile-filter-drawer-header',
            body: 'gts-mobile-filter-drawer-body',
          }}
        >
          <div className="gts-mobile-filter-drawer-scroll">{renderFilterFields(true)}</div>
          <div className="gts-mobile-filter-drawer-footer">
            <Group justify="space-between" gap="sm" wrap="nowrap">
              <Button
                variant="default"
                size="sm"
                className="gts-btn-ghost"
                disabled={activeFilterCount === 0}
                onClick={onReset}
              >
                {tr('GameFilter.clearAllShort', 'Zurücksetzen')}
              </Button>
              <Button
                variant="default"
                size="sm"
                className="gts-btn-primary brand-logo gts-grow"
                onClick={() => setMobileDrawerOpen(false)}
              >
                {tr('GameFilter.applyBtn', 'Ergebnisse anzeigen')}
              </Button>
            </Group>
          </div>
        </Drawer>
      </Box>

      {/* =================================================================
          DESKTOP FULL INLINE FILTER BAR (>= 768px)
         ================================================================= */}
      <Paper p="md" radius="md" className="gts-filter-bar" visibleFrom="sm">
        <Stack gap="md">
          {renderFilterFields(false)}

          {/* Bottom Utility Bar: Sort + Location + View Mode + Reset */}
          <Group justify="space-between" align="center" wrap="wrap" gap="sm">
            <Group gap="sm" align="center" wrap="wrap">
              <Select
                size="xs"
                w={210}
                leftSection={<IconArrowsSort size={14} />}
                aria-label={tr('GameFilter.sortBy', 'Sortieren nach')}
                value={sortBy}
                onChange={handleSortChange}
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
    </>
  );
}
