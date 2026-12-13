'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  Paper, Title, Text, Group, Stack, Badge, Button,
  SimpleGrid, Alert, ActionIcon, Progress, Box, Tabs,
} from '@mantine/core';
import {
  IconPlus, IconTrash, IconCalendarTime, IconCalendarOff, IconLock, IconCheck,
  IconAlertTriangle, IconChevronLeft, IconChevronRight, IconUsers, IconSettings,
} from '@tabler/icons-react';
import {
  ShiftPlannerControls, type BulkShiftPayload, type ShiftTemplateItem, type StaffTimeOffRequest,
} from '@gts/ui';
import {
  useClubManagement, getClubAuthHeaders, type ClubEmployeeDto,
} from '../../../../context/ClubManagementContext';
import { buildShiftPlannerLabels, EmployeeSetupTab } from './EmployeeSetupTab';
import { EmployeeTeamTab, type AddEmployeePayload } from './EmployeeTeamTab';
import { EmployeeTimeOffTab } from './EmployeeTimeOffTab';

interface ClubShiftDto {
  id: string;
  employee_id: string;
  user_id: string | null;
  display_name: string;
  is_keymaster: boolean;
  start_time: string;
  end_time: string;
  note: string | null;
}

function getIsoWeekKey(d: Date): string {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function getShiftDurationHours(startIso: string, endIso: string): number {
  const s = new Date(startIso).getTime();
  const e = new Date(endIso).getTime();
  if (Number.isNaN(s) || Number.isNaN(e) || e <= s) return 0;
  return Number(((e - s) / 3600000).toFixed(2));
}

export default function ClubEmployeesPage() {
  const locale = useLocale();
  const tShift = useTranslations('ShiftPlanner');
  const t = useTranslations('ClubManager');
  const tStaff = useTranslations('Staff');
  const { selectedClubId, clubDetail, isOwner, refreshClubData } = useClubManagement();

  const defaultRoles = useMemo(
    () => [
      tShift('defaultRoleKeymaster'),
      tShift('defaultRoleRegister1'),
      tShift('defaultRoleInventory'),
      tShift('defaultRoleTournamentOrg'),
    ],
    [tShift]
  );

  const defaultTemplates: ShiftTemplateItem[] = useMemo(
    () => [
      { id: 'tpl_early', name: tShift('defaultEarlyShift'), start_time: '09:00', end_time: '14:00' },
      { id: 'tpl_late', name: tShift('defaultLateShift'), start_time: '14:00', end_time: '20:00' },
    ],
    [tShift]
  );

  const savedThemeConfig = (clubDetail as unknown as { theme_config?: Record<string, unknown> })?.theme_config || {};
  const staffRoles: string[] = useMemo(() => {
    const raw = savedThemeConfig.staff_roles;
    if (Array.isArray(raw) && raw.length > 0) {
      return raw.map((r: unknown) => String(r)).filter(Boolean);
    }
    return defaultRoles;
  }, [savedThemeConfig.staff_roles, defaultRoles]);

  const shiftTemplates: ShiftTemplateItem[] = useMemo(() => {
    const raw = savedThemeConfig.shift_templates;
    if (Array.isArray(raw) && raw.length > 0) {
      return raw as ShiftTemplateItem[];
    }
    return defaultTemplates;
  }, [savedThemeConfig.shift_templates, defaultTemplates]);

  const [shifts, setShifts] = useState<ClubShiftDto[]>([]);
  const [timeOffRequests, setTimeOffRequests] = useState<StaffTimeOffRequest[]>([]);
  const [reviewingTimeOffId, setReviewingTimeOffId] = useState<string | null>(null);
  const [addingSelf, setAddingSelf] = useState(false);
  const [bulkSubmitting, setBulkSubmitting] = useState(false);

  // Monthly Planner State
  const [plannerMonth, setPlannerMonth] = useState<Date>(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [shiftDate, setShiftDate] = useState<string>(() => {
    const now = new Date();
    return now.toISOString().slice(0, 10);
  });

  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'error';
    msg: string;
  } | null>(null);

  const canScheduleEmployees = Boolean(clubDetail?.tier_limits?.can_schedule_employees);

  const loadShifts = useCallback(async () => {
    if (!selectedClubId || !canScheduleEmployees) {
      setShifts([]);
      return;
    }
    const res = await fetch(`/api/clubs/${selectedClubId}/shifts`, {
      headers: getClubAuthHeaders(),
    });
    if (res.ok) {
      setShifts(await res.json());
    }
  }, [selectedClubId, canScheduleEmployees]);

  const loadTimeOffRequests = useCallback(async () => {
    if (!selectedClubId) {
      setTimeOffRequests([]);
      return;
    }
    const res = await fetch(`/api/clubs/${selectedClubId}/time-off`, {
      headers: getClubAuthHeaders(),
    });
    if (res.ok) {
      setTimeOffRequests(await res.json());
    }
  }, [selectedClubId]);

  useEffect(() => {
    loadShifts();
    loadTimeOffRequests();
  }, [loadShifts, loadTimeOffRequests]);

  const handleReviewTimeOff = async (requestId: string, status: 'approved' | 'rejected') => {
    if (!selectedClubId) return;
    setReviewingTimeOffId(requestId);
    setStatusBanner(null);
    try {
      const res = await fetch(`/api/clubs/${selectedClubId}/time-off/${requestId}`, {
        method: 'PATCH',
        headers: getClubAuthHeaders(),
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        const updated: StaffTimeOffRequest = await res.json();
        setTimeOffRequests((prev) => prev.map((r) => (r.id === requestId ? updated : r)));
        setStatusBanner({ type: 'success', msg: tStaff('reviewedSuccess') });
      }
    } finally {
      setReviewingTimeOffId(null);
    }
  };

  const ownerIsEmployee = useMemo(
    () =>
      Boolean(
        clubDetail?.owner_id &&
          clubDetail?.employees?.some((e) => e.user_id === clubDetail.owner_id)
      ),
    [clubDetail?.owner_id, clubDetail?.employees]
  );

  const handleAddSelfAsEmployee = async () => {
    if (!selectedClubId) return;
    setAddingSelf(true);
    setStatusBanner(null);
    try {
      const res = await fetch(`/api/clubs/${selectedClubId}/employees`, {
        method: 'POST',
        headers: getClubAuthHeaders(),
        body: JSON.stringify({
          self: true,
          role_title: 'Owner',
          weekly_hours: 40,
          is_keymaster: true,
          can_manage_tournaments: true,
          can_manage_events: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setStatusBanner({ type: 'success', msg: data.msg || tStaff('addSelfAsEmployee') });
        await refreshClubData();
      } else {
        setStatusBanner({ type: 'error', msg: data.msg || t('common.addError') });
      }
    } finally {
      setAddingSelf(false);
    }
  };

  const handleAddEmployee = async (payload: AddEmployeePayload) => {
    if (!selectedClubId) return false;
    setStatusBanner(null);

    const res = await fetch(`/api/clubs/${selectedClubId}/employees`, {
      method: 'POST',
      headers: getClubAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.ok) {
      setStatusBanner({ type: 'success', msg: data.msg });
      await refreshClubData();
      return true;
    }
    setStatusBanner({ type: 'error', msg: data.msg || t('common.addError') });
    return false;
  };

  const handleUpdateEmployee = async (
    emp: ClubEmployeeDto,
    patch: Partial<ClubEmployeeDto>
  ) => {
    if (!selectedClubId) return;
    const res = await fetch(`/api/clubs/${selectedClubId}/employees/${emp.id}`, {
      method: 'PUT',
      headers: getClubAuthHeaders(),
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      await refreshClubData();
    }
  };

  const handleDeleteEmployee = async (empId: string) => {
    if (!selectedClubId) return;
    const res = await fetch(`/api/clubs/${selectedClubId}/employees/${empId}`, {
      method: 'DELETE',
      headers: getClubAuthHeaders(),
    });
    const data = await res.json();
    if (res.ok) {
      setStatusBanner({ type: 'success', msg: data.msg });
      await refreshClubData();
    } else {
      setStatusBanner({ type: 'error', msg: data.msg });
    }
  };

  const handleSaveStaffRoles = async (nextRoles: string[]) => {
    if (!selectedClubId) return;
    setStatusBanner(null);
    const res = await fetch(`/api/clubs/${selectedClubId}`, {
      method: 'PUT',
      headers: getClubAuthHeaders(),
      body: JSON.stringify({ theme_config: { staff_roles: nextRoles } }),
    });
    if (res.ok) {
      setStatusBanner({ type: 'success', msg: tShift('rolesSaved') });
      await refreshClubData();
    } else {
      setStatusBanner({ type: 'error', msg: tShift('saveError') });
    }
  };

  const handleSaveShiftTemplates = async (nextTemplates: ShiftTemplateItem[]) => {
    if (!selectedClubId) return;
    setStatusBanner(null);
    const res = await fetch(`/api/clubs/${selectedClubId}`, {
      method: 'PUT',
      headers: getClubAuthHeaders(),
      body: JSON.stringify({ theme_config: { shift_templates: nextTemplates } }),
    });
    if (res.ok) {
      setStatusBanner({ type: 'success', msg: tShift('templatesSaved') });
      await refreshClubData();
    } else {
      setStatusBanner({ type: 'error', msg: tShift('saveError') });
    }
  };

  const handleBulkCreateShifts = async (payload: BulkShiftPayload) => {
    if (!selectedClubId) return false;
    setBulkSubmitting(true);
    setStatusBanner(null);
    try {
      const res = await fetch(`/api/clubs/${selectedClubId}/shifts/bulk`, {
        method: 'POST',
        headers: getClubAuthHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setStatusBanner({ type: 'success', msg: data.msg || tShift('shiftsCreated') });
        await loadShifts();
        return true;
      }
      setStatusBanner({ type: 'error', msg: data.msg || tShift('saveError') });
      return false;
    } catch {
      setStatusBanner({ type: 'error', msg: tShift('saveError') });
      return false;
    } finally {
      setBulkSubmitting(false);
    }
  };

  const handleDeleteShift = async (shiftId: string) => {
    if (!selectedClubId) return;
    const res = await fetch(`/api/clubs/${selectedClubId}/shifts/${shiftId}`, {
      method: 'DELETE',
      headers: getClubAuthHeaders(),
    });
    if (res.ok) {
      await loadShifts();
    }
  };

  // Compute Monthly Calendar Grid cells
  const calendarDays = useMemo(() => {
    const year = plannerMonth.getFullYear();
    const month = plannerMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = lastDay.getDate();

    const cells: { dateStr: string; dayNum: number }[] = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push({ dateStr: '', dayNum: 0 });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const ds = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ dateStr: ds, dayNum: d });
    }
    return cells;
  }, [plannerMonth]);

  // Compute Weekly & Monthly Hours + Overtime Warnings per Employee for active month
  const employeeStats = useMemo(() => {
    const year = plannerMonth.getFullYear();
    const month = plannerMonth.getMonth();
    const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;

    const result: {
      emp: ClubEmployeeDto;
      monthlyScheduled: number;
      monthlyTarget: number;
      overtimeWeeks: { weekKey: string; scheduled: number; limit: number }[];
      hasOvertime: boolean;
    }[] = [];

    for (const emp of clubDetail?.employees || []) {
      const weeklyLimit = Number(emp.weekly_hours ?? 20);
      const monthlyTarget = Number((weeklyLimit * 4.33).toFixed(1));
      const empShifts = shifts.filter((s) => s.employee_id === emp.id);

      let monthlyScheduled = 0;
      const byWeek = new Map<string, number>();

      for (const s of empShifts) {
        const hrs = getShiftDurationHours(s.start_time, s.end_time);
        if (s.start_time.startsWith(monthPrefix)) {
          monthlyScheduled += hrs;
        }
        const wk = getIsoWeekKey(new Date(s.start_time));
        byWeek.set(wk, (byWeek.get(wk) || 0) + hrs);
      }

      const overtimeWeeks: { weekKey: string; scheduled: number; limit: number }[] = [];
      for (const [wk, totalHrs] of byWeek.entries()) {
        if (totalHrs > weeklyLimit) {
          overtimeWeeks.push({
            weekKey: wk,
            scheduled: Number(totalHrs.toFixed(1)),
            limit: weeklyLimit,
          });
        }
      }

      result.push({
        emp,
        monthlyScheduled: Number(monthlyScheduled.toFixed(1)),
        monthlyTarget,
        overtimeWeeks,
        hasOvertime: overtimeWeeks.length > 0 || monthlyScheduled > monthlyTarget,
      });
    }
    return result;
  }, [clubDetail?.employees, shifts, plannerMonth]);

  const tierLimits = clubDetail?.tier_limits;
  const employees = clubDetail?.employees || [];

  const todayStr = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}`;
  }, []);

  return (
    <Stack gap="lg" className="gts-full-width">
      <Paper p="lg" radius="md" className="gts-panel-header">
        <Group justify="space-between" align="center" wrap="wrap">
          <Group gap="sm">
            <Title order={2} className="brand-logo gts-army-title">
              {t('employees.pageTitle')}
            </Title>
            <Badge variant="outline" size="sm" className="brand-logo gts-tier-badge">
              {tierLimits?.display_label || clubDetail?.tier}
            </Badge>
          </Group>
          <Group gap="sm" wrap="wrap">
            {isOwner && !ownerIsEmployee && (
              <Button
                size="xs"
                variant="light"
                loading={addingSelf}
                leftSection={<IconPlus size={14} />}
                onClick={handleAddSelfAsEmployee}
              >
                {tStaff('addSelfAsEmployee')}
              </Button>
            )}
            <Badge
              variant="outline"
              className="gts-status-badge"
              data-tone={canScheduleEmployees ? 'success' : 'muted'}
            >
              {canScheduleEmployees
                ? t('employees.plannerActiveBadge')
                : t('employees.plannerLockedBadge')}
            </Badge>
          </Group>
        </Group>
      </Paper>

      {statusBanner && (
        <Alert
          className="gts-alert"
          data-tone={statusBanner.type === 'success' ? 'success' : 'danger'}
          icon={
            statusBanner.type === 'success' ? (
              <IconCheck size={18} />
            ) : (
              <IconAlertTriangle size={18} />
            )
          }
          withCloseButton
          onClose={() => setStatusBanner(null)}
        >
          {statusBanner.msg}
        </Alert>
      )}

      <Tabs defaultValue="planner" variant="pills" className="gts-pill-tabs">
        <Tabs.List mb="md">
          <Tabs.Tab value="planner" leftSection={<IconCalendarTime size={15} />}>
            {tShift('tabPlanner')}
          </Tabs.Tab>
          <Tabs.Tab value="team" leftSection={<IconUsers size={15} />}>
            {tShift('tabTeam')} ({employees.length})
          </Tabs.Tab>
          <Tabs.Tab value="time-off" leftSection={<IconCalendarOff size={15} />}>
            {tStaff('managerTimeOffTitle')} (
            {timeOffRequests.filter((r) => r.status === 'pending').length})
          </Tabs.Tab>
          {isOwner && (
            <Tabs.Tab value="setup" leftSection={<IconSettings size={15} />}>
              {tShift('tabSetup')}
            </Tabs.Tab>
          )}
        </Tabs.List>

        <Tabs.Panel value="team">
          <EmployeeTeamTab
            employees={employees}
            staffRoles={staffRoles}
            isOwner={isOwner}
            onAddEmployee={handleAddEmployee}
            onUpdateEmployee={handleUpdateEmployee}
            onDeleteEmployee={handleDeleteEmployee}
          />
        </Tabs.Panel>

        <Tabs.Panel value="setup">
          <EmployeeSetupTab
            isOwner={isOwner}
            canScheduleEmployees={canScheduleEmployees}
            staffRoles={staffRoles}
            shiftTemplates={shiftTemplates}
            employees={employees}
            bulkSubmitting={bulkSubmitting}
            onSaveRoles={handleSaveStaffRoles}
            onSaveTemplates={handleSaveShiftTemplates}
            onBulkCreateShifts={handleBulkCreateShifts}
          />
        </Tabs.Panel>

        <Tabs.Panel value="planner">
          <Stack gap="lg">
            {isOwner && canScheduleEmployees && (
              <ShiftPlannerControls
                section="scheduler"
                staffRoles={staffRoles}
                shiftTemplates={shiftTemplates}
                employeeOptions={employees.map((e) => ({
                  value: e.id,
                  label: `${e.display_name} (${e.role_title})`,
                }))}
                canManageRoles={false}
                canScheduleShifts={isOwner && canScheduleEmployees}
                submitting={bulkSubmitting}
                onSaveRoles={handleSaveStaffRoles}
                onSaveTemplates={handleSaveShiftTemplates}
                onBulkCreateShifts={handleBulkCreateShifts}
                labels={buildShiftPlannerLabels(tShift)}
              />
            )}

            <Paper p="lg" radius="md" className="gts-panel-card gts-form">
              <Group justify="space-between" mb="md" wrap="wrap">
                <Group gap="xs">
                  <IconCalendarTime size={20} className="gts-section-icon" />
                  <Text className="gts-section-heading">
                    {t('employees.monthlyPlannerTitle')}
                  </Text>
                </Group>

                {canScheduleEmployees && (
                  <Group gap="xs">
                    <ActionIcon
                      variant="default"
                      className="gts-icon-btn"
                      onClick={() =>
                        setPlannerMonth(
                          (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
                        )
                      }
                    >
                      <IconChevronLeft size={16} />
                    </ActionIcon>
                    <Badge size="md" variant="outline" className="brand-logo gts-tier-badge">
                      {plannerMonth.toLocaleDateString(locale, {
                        month: 'long',
                        year: 'numeric',
                      })}
                    </Badge>
                    <ActionIcon
                      variant="default"
                      className="gts-icon-btn"
                      onClick={() =>
                        setPlannerMonth(
                          (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
                        )
                      }
                    >
                      <IconChevronRight size={16} />
                    </ActionIcon>
                  </Group>
                )}
              </Group>

              {!canScheduleEmployees ? (
                <Alert className="gts-alert" data-tone="warning" icon={<IconLock size={18} />}>
                  <Text size="xs" fw={700}>
                    {t('employees.lockedNotice')}
                  </Text>
                </Alert>
              ) : (
                <Stack gap="lg">
                  {employeeStats.length > 0 && (
                    <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="sm">
                      {employeeStats.map((st) => {
                        const pct = Math.min(
                          100,
                          Math.round((st.monthlyScheduled / (st.monthlyTarget || 1)) * 100)
                        );
                        return (
                          <Box
                            key={st.emp.id}
                            p="sm"
                            className="gts-subcard gts-hours-card"
                            data-overtime={st.hasOvertime ? 'true' : undefined}
                          >
                            <Group justify="space-between" mb={4}>
                              <Text size="xs" fw={700} className="gts-text-heading">
                                {st.emp.display_name}
                              </Text>
                              <Badge
                                size="xs"
                                variant="outline"
                                className="gts-status-badge"
                                data-tone={st.hasOvertime ? 'danger' : 'success'}
                              >
                                {t('employees.hoursPerWeekBadge', {
                                  hours: st.emp.weekly_hours ?? 20,
                                })}
                              </Badge>
                            </Group>
                            <Text size="xs" className="gts-text-muted" mb={4}>
                              {t('employees.monthSummary', {
                                scheduled: st.monthlyScheduled,
                                target: st.monthlyTarget,
                              })}
                            </Text>
                            <Progress
                              value={pct}
                              size="sm"
                              radius="xl"
                              className="gts-hours-progress"
                              data-overtime={st.hasOvertime ? 'true' : undefined}
                            />
                            {st.overtimeWeeks.map((ow) => (
                              <Group key={ow.weekKey} gap={4} mt={6} wrap="nowrap">
                                <IconAlertTriangle
                                  size={13}
                                  className="gts-text-danger gts-shrink-0"
                                />
                                <Text size="xs" className="gts-text-danger" fw={700}>
                                  {t('employees.overtimeLine', {
                                    weekKey: ow.weekKey,
                                    scheduled: ow.scheduled,
                                    limit: ow.limit,
                                    over: (ow.scheduled - ow.limit).toFixed(1),
                                  })}
                                </Text>
                              </Group>
                            ))}
                          </Box>
                        );
                      })}
                    </SimpleGrid>
                  )}

                  <Box>
                    <Box className="gts-shift-grid gts-shift-grid-head">
                      {(['0', '1', '2', '3', '4', '5', '6'] as const).map((dKey) => (
                        <Text key={dKey} ta="center" className="gts-eyebrow">
                          {t(`weekdaysShort.${dKey}`)}
                        </Text>
                      ))}
                    </Box>

                    <Box className="gts-shift-grid">
                      {calendarDays.map((cell, idx) => {
                        if (!cell.dateStr) {
                          return (
                            <Box
                              key={`empty-${idx}`}
                              className="gts-shift-cell"
                              data-empty="true"
                            />
                          );
                        }
                        const dayShifts = shifts.filter((s) =>
                          s.start_time.startsWith(cell.dateStr)
                        );
                        const isSelected = shiftDate === cell.dateStr;

                        return (
                          <Box
                            key={cell.dateStr}
                            p={6}
                            className="gts-shift-cell"
                            data-selected={isSelected ? 'true' : undefined}
                            data-today={cell.dateStr === todayStr ? 'true' : undefined}
                            onClick={() => setShiftDate(cell.dateStr)}
                          >
                            <Text size="xs" fw={700} mb={4} className="gts-shift-daynum">
                              {cell.dayNum}
                            </Text>
                            <Stack gap={4}>
                              {dayShifts.map((s) => {
                                const hrs = getShiftDurationHours(s.start_time, s.end_time);
                                return (
                                  <Group
                                    key={s.id}
                                    justify="space-between"
                                    wrap="nowrap"
                                    px={4}
                                    py={2}
                                    className="gts-shift-chip"
                                    data-overtime={
                                      employeeStats.some(
                                        (st) =>
                                          st.emp.id === s.employee_id && st.hasOvertime
                                      )
                                        ? 'true'
                                        : undefined
                                    }
                                  >
                                    <Text size="10px" fw={600} truncate="end">
                                      {s.display_name} ({hrs}h)
                                    </Text>
                                    {isOwner && (
                                      <ActionIcon
                                        size={14}
                                        variant="default"
                                        className="gts-icon-btn-danger"
                                        onClick={(ev) => {
                                          ev.stopPropagation();
                                          handleDeleteShift(s.id);
                                        }}
                                      >
                                        <IconTrash size={10} />
                                      </ActionIcon>
                                    )}
                                  </Group>
                                );
                              })}
                            </Stack>
                          </Box>
                        );
                      })}
                    </Box>
                  </Box>
                </Stack>
              )}
            </Paper>
          </Stack>
        </Tabs.Panel>

        <Tabs.Panel value="time-off">
          <EmployeeTimeOffTab
            timeOffRequests={timeOffRequests}
            isOwner={isOwner}
            reviewingTimeOffId={reviewingTimeOffId}
            onReviewTimeOff={handleReviewTimeOff}
          />
        </Tabs.Panel>
      </Tabs>
    </Stack>
  );
}
