'use client';

import React, { useEffect, useState } from 'react';
import {
  ActionIcon,
  Badge,
  Button,
  Divider,
  Group,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Tooltip,
} from '@mantine/core';
import {
  IconCalendarPlus,
  IconClock,
  IconPlus,
  IconTag,
  IconTrash,
  IconX,
} from '@tabler/icons-react';

export interface ShiftTemplateItem {
  id: string;
  name: string;
  start_time: string;
  end_time: string;
}

export interface BulkShiftPayload {
  employee_id: string;
  date_from: string;
  date_to: string;
  start_time: string;
  end_time: string;
  weekdays: number[];
  note: string;
}

export interface ShiftPlannerControlsLabels {
  rolesTitle: string;
  rolesSubtitle: string;
  rolePlaceholder: string;
  addRoleCta: string;
  removeRoleTooltip: string;
  templatesTitle: string;
  templatesSubtitle: string;
  templateNameLabel: string;
  templateNamePlaceholder: string;
  startTimeLabel: string;
  endTimeLabel: string;
  addTemplateCta: string;
  removeTemplateTooltip: string;
  schedulerTitle: string;
  schedulerSubtitle: string;
  employeeLabel: string;
  employeePlaceholder: string;
  templateSelectLabel: string;
  templateSelectPlaceholder: string;
  dateFromLabel: string;
  dateToLabel: string;
  weekdaysLabel: string;
  weekdayShortLabels: [string, string, string, string, string, string, string];
  noteLabel: string;
  notePlaceholder: string;
  assignShiftsCta: string;
}

export interface ShiftPlannerControlsProps {
  section?: 'all' | 'setup' | 'scheduler';
  staffRoles: string[];
  shiftTemplates: ShiftTemplateItem[];
  employeeOptions: Array<{ value: string; label: string }>;
  canManageRoles?: boolean;
  canScheduleShifts?: boolean;
  submitting?: boolean;
  onSaveRoles: (nextRoles: string[]) => Promise<void> | void;
  onSaveTemplates: (nextTemplates: ShiftTemplateItem[]) => Promise<void> | void;
  onBulkCreateShifts: (payload: BulkShiftPayload) => Promise<boolean> | boolean;
  labels: ShiftPlannerControlsLabels;
}

export function ShiftPlannerControls({
  section = 'all',
  staffRoles,
  shiftTemplates,
  employeeOptions,
  canManageRoles = true,
  canScheduleShifts = true,
  submitting = false,
  onSaveRoles,
  onSaveTemplates,
  onBulkCreateShifts,
  labels,
}: ShiftPlannerControlsProps) {
  // Custom role input
  const [newRoleLabel, setNewRoleLabel] = useState('');

  // Shift template form
  const [tplName, setTplName] = useState('');
  const [tplStart, setTplStart] = useState('09:00');
  const [tplEnd, setTplEnd] = useState('14:00');

  // Bulk shift scheduler state (hydrated to local today on mount to avoid UTC/local SSR mismatch)
  const [employeeId, setEmployeeId] = useState<string | null>(employeeOptions[0]?.value || null);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(
    shiftTemplates[0]?.id || null
  );
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [startTime, setStartTime] = useState<string>(shiftTemplates[0]?.start_time || '09:00');
  const [endTime, setEndTime] = useState<string>(shiftTemplates[0]?.end_time || '14:00');
  const [weekdays, setWeekdays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [note, setNote] = useState<string>(shiftTemplates[0]?.name || '');

  useEffect(() => {
    const todayIso = new Date().toISOString().slice(0, 10);
    setDateFrom((prev) => prev || todayIso);
    setDateTo((prev) => prev || todayIso);
  }, []);

  const handleAddRole = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newRoleLabel.trim();
    if (!clean) return;
    if (staffRoles.some((r) => r.toLowerCase() === clean.toLowerCase())) {
      setNewRoleLabel('');
      return;
    }
    await onSaveRoles([...staffRoles, clean]);
    setNewRoleLabel('');
  };

  const handleRemoveRole = async (roleToRemove: string) => {
    const next = staffRoles.filter((r) => r !== roleToRemove);
    if (next.length === 0) return;
    await onSaveRoles(next);
  };

  const handleAddTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = tplName.trim();
    if (!clean || !tplStart || !tplEnd) return;
    const next: ShiftTemplateItem = {
      id: `tpl_${Date.now()}`,
      name: clean,
      start_time: tplStart,
      end_time: tplEnd,
    };
    await onSaveTemplates([...shiftTemplates, next]);
    setTplName('');
  };

  const handleRemoveTemplate = async (id: string) => {
    await onSaveTemplates(shiftTemplates.filter((t) => t.id !== id));
    if (selectedTemplateId === id) {
      setSelectedTemplateId(null);
    }
  };

  const applyTemplate = (tpl: ShiftTemplateItem) => {
    setSelectedTemplateId(tpl.id);
    setStartTime(tpl.start_time);
    setEndTime(tpl.end_time);
    setNote(tpl.name);
  };

  const toggleWeekday = (dayIdx: number) => {
    setWeekdays((prev) =>
      prev.includes(dayIdx)
        ? prev.length > 1
          ? prev.filter((d) => d !== dayIdx)
          : prev
        : [...prev, dayIdx].sort((a, b) => a - b)
    );
  };

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetEmp = employeeId || employeeOptions[0]?.value;
    if (!targetEmp || !dateFrom || !startTime || !endTime) return;
    await onBulkCreateShifts({
      employee_id: targetEmp,
      date_from: dateFrom,
      date_to: dateTo || dateFrom,
      start_time: startTime,
      end_time: endTime,
      weekdays,
      note: note.trim(),
    });
  };

  const showSetup = section === 'all' || section === 'setup';
  const showScheduler = section === 'all' || section === 'scheduler';

  return (
    <Stack gap="lg" className="gts-full-width">
      {/* 1. Custom Store Roles */}
      {showSetup && canManageRoles && (
        <Paper p="lg" radius="md" className="gts-panel-card">
          <Stack gap="md">
            <Stack gap={2}>
              <Group gap="xs">
                <IconTag size={18} className="gts-section-icon" />
                <Text className="gts-section-heading">{labels.rolesTitle}</Text>
              </Group>
              <Text size="xs" className="gts-text-muted">
                {labels.rolesSubtitle}
              </Text>
            </Stack>

            <Group gap="xs" wrap="wrap">
              {staffRoles.map((role) => (
                <Badge
                  key={role}
                  size="lg"
                  variant="outline"
                  className="gts-game-meta-tag"
                  rightSection={
                    staffRoles.length > 1 ? (
                      <Tooltip label={labels.removeRoleTooltip}>
                        <ActionIcon
                          size="xs"
                          variant="transparent"
                          aria-label={labels.removeRoleTooltip}
                          onClick={() => handleRemoveRole(role)}
                        >
                          <IconX size={12} />
                        </ActionIcon>
                      </Tooltip>
                    ) : undefined
                  }
                >
                  {role}
                </Badge>
              ))}
            </Group>

            <form onSubmit={handleAddRole}>
              <Group gap="sm" align="flex-end" wrap="wrap">
                <TextInput
                  placeholder={labels.rolePlaceholder}
                  value={newRoleLabel}
                  onChange={(e) => setNewRoleLabel(e.currentTarget.value)}
                  className="gts-input gts-grow"
                />
                <Button
                  type="submit"
                  size="sm"
                  variant="default"
                  className="gts-btn-primary"
                  leftSection={<IconPlus size={15} />}
                  disabled={!newRoleLabel.trim()}
                >
                  {labels.addRoleCta}
                </Button>
              </Group>
            </form>
          </Stack>
        </Paper>
      )}

      {/* 2. Shift Templates Setup */}
      {showSetup && canScheduleShifts && (
        <Paper p="lg" radius="md" className="gts-panel-card">
          <Stack gap="sm">
            <Stack gap={2}>
              <Group gap="xs">
                <IconClock size={18} className="gts-section-icon" />
                <Text className="gts-section-heading">{labels.templatesTitle}</Text>
              </Group>
              <Text size="xs" className="gts-text-muted">
                {labels.templatesSubtitle}
              </Text>
            </Stack>

            <Group gap="xs" wrap="wrap">
              {shiftTemplates.map((tpl) => {
                const isSelected = selectedTemplateId === tpl.id;
                return (
                  <Group key={tpl.id} gap={4} wrap="nowrap">
                    <Button
                      size="xs"
                      variant="default"
                      className={isSelected ? 'gts-btn-primary' : 'gts-btn-ghost'}
                      onClick={() => applyTemplate(tpl)}
                    >
                      {tpl.name} ({tpl.start_time}–{tpl.end_time})
                    </Button>
                    <Tooltip label={labels.removeTemplateTooltip}>
                      <ActionIcon
                        size="sm"
                        variant="default"
                        className="gts-btn-danger"
                        aria-label={labels.removeTemplateTooltip}
                        onClick={() => handleRemoveTemplate(tpl.id)}
                      >
                        <IconTrash size={13} />
                      </ActionIcon>
                    </Tooltip>
                  </Group>
                );
              })}
            </Group>

            <form onSubmit={handleAddTemplate}>
              <Stack gap="sm">
                <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="sm">
                  <TextInput
                    label={labels.templateNameLabel}
                    placeholder={labels.templateNamePlaceholder}
                    value={tplName}
                    onChange={(e) => setTplName(e.currentTarget.value)}
                    required
                    className="gts-input"
                  />
                  <TextInput
                    type="time"
                    label={labels.startTimeLabel}
                    value={tplStart}
                    onChange={(e) => setTplStart(e.currentTarget.value)}
                    required
                    className="gts-input"
                  />
                  <TextInput
                    type="time"
                    label={labels.endTimeLabel}
                    value={tplEnd}
                    onChange={(e) => setTplEnd(e.currentTarget.value)}
                    required
                    className="gts-input"
                  />
                </SimpleGrid>
                <Group justify="flex-end">
                  <Button
                    type="submit"
                    size="sm"
                    variant="default"
                    className="gts-btn-ghost"
                    leftSection={<IconPlus size={15} />}
                  >
                    {labels.addTemplateCta}
                  </Button>
                </Group>
              </Stack>
            </form>
          </Stack>
        </Paper>
      )}

      {/* 3. Quick Date-Range Shift Assignment */}
      {showScheduler && canScheduleShifts && (
        <Paper p="lg" radius="md" className="gts-panel-card">
          <form onSubmit={handleAssignSubmit}>
            <Stack gap="md">
              <Stack gap={2}>
                <Group gap="xs">
                  <IconCalendarPlus size={18} className="gts-section-icon" />
                  <Text className="gts-section-heading">{labels.schedulerTitle}</Text>
                </Group>
                <Text size="xs" className="gts-text-muted">
                  {labels.schedulerSubtitle}
                </Text>
              </Stack>

              {shiftTemplates.length > 0 && (
                <Group gap="xs" wrap="wrap">
                  {shiftTemplates.map((tpl) => {
                    const isSelected = selectedTemplateId === tpl.id;
                    return (
                      <Button
                        key={tpl.id}
                        size="compact-sm"
                        variant="default"
                        className={isSelected ? 'gts-btn-primary' : 'gts-btn-ghost'}
                        onClick={() => applyTemplate(tpl)}
                      >
                        {tpl.name} ({tpl.start_time}–{tpl.end_time})
                      </Button>
                    );
                  })}
                </Group>
              )}

              <Divider className="gts-divider" />

                <SimpleGrid cols={{ base: 1, sm: 2, md: 4 }} spacing="sm">
                  <Select
                    label={labels.employeeLabel}
                    placeholder={labels.employeePlaceholder}
                    data={employeeOptions}
                    value={employeeId}
                    onChange={setEmployeeId}
                    required
                    className="gts-input"
                  />
                  <Select
                    label={labels.templateSelectLabel}
                    placeholder={labels.templateSelectPlaceholder}
                    data={shiftTemplates.map((t) => ({
                      value: t.id,
                      label: `${t.name} (${t.start_time}–${t.end_time})`,
                    }))}
                    value={selectedTemplateId}
                    onChange={(val) => {
                      const found = shiftTemplates.find((t) => t.id === val);
                      if (found) applyTemplate(found);
                      else setSelectedTemplateId(null);
                    }}
                    clearable
                    className="gts-input"
                  />
                  <TextInput
                    type="date"
                    label={labels.dateFromLabel}
                    value={dateFrom}
                    onChange={(e) => {
                      const v = e.currentTarget.value;
                      setDateFrom(v);
                      if (dateTo < v) setDateTo(v);
                    }}
                    required
                    className="gts-input"
                  />
                  <TextInput
                    type="date"
                    label={labels.dateToLabel}
                    value={dateTo}
                    min={dateFrom}
                    onChange={(e) => setDateTo(e.currentTarget.value)}
                    required
                    className="gts-input"
                  />
                </SimpleGrid>

                <Stack gap={6}>
                  <Text size="xs" className="gts-eyebrow">
                    {labels.weekdaysLabel}
                  </Text>
                  <Group gap={6} wrap="wrap">
                    {labels.weekdayShortLabels.map((wdLabel, idx) => {
                      const active = weekdays.includes(idx);
                      return (
                        <Button
                          key={wdLabel}
                          size="compact-sm"
                          variant="default"
                          className={active ? 'gts-btn-primary' : 'gts-btn-ghost'}
                          onClick={() => toggleWeekday(idx)}
                        >
                          {wdLabel}
                        </Button>
                      );
                    })}
                  </Group>
                </Stack>

                <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="sm">
                  <TextInput
                    type="time"
                    label={labels.startTimeLabel}
                    value={startTime}
                    onChange={(e) => setStartTime(e.currentTarget.value)}
                    required
                    className="gts-input"
                  />
                  <TextInput
                    type="time"
                    label={labels.endTimeLabel}
                    value={endTime}
                    onChange={(e) => setEndTime(e.currentTarget.value)}
                    required
                    className="gts-input"
                  />
                  <TextInput
                    label={labels.noteLabel}
                    placeholder={labels.notePlaceholder}
                    value={note}
                    onChange={(e) => setNote(e.currentTarget.value)}
                    className="gts-input"
                  />
                </SimpleGrid>

                <Group justify="flex-end">
                  <Button
                    type="submit"
                    loading={submitting}
                    disabled={employeeOptions.length === 0}
                    variant="default"
                    className="gts-btn-primary"
                    leftSection={<IconCalendarPlus size={16} />}
                  >
                    {labels.assignShiftsCta}
                  </Button>
                </Group>
              </Stack>
            </form>
        </Paper>
      )}
    </Stack>
  );
}
