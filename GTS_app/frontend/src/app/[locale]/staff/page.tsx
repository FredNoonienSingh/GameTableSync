'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { Badge, Button, Group, Loader, NavLink, Paper, Stack, Text, Title } from '@mantine/core';
import {
  IconArrowLeft,
  IconCalendarOff,
  IconCalendarTime,
  IconUsers,
} from '@tabler/icons-react';
import {
  AnimatedBackground,
  AppHeader,
  SidebarShell,
  StaffPortalView,
  type StaffColleagueShift,
  type StaffEmployment,
  type StaffPortalSection,
  type StaffShift,
  type StaffTimeOffPayload,
  type StaffTimeOffRequest,
} from '@gts/ui';
import { useAuth } from '../../../context/AuthContext';

const API_URL = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '');

export default function StaffPortalPage() {
  const locale = useLocale();
  const pathname = usePathname() || `/${locale}/staff`;
  const t = useTranslations('Staff');
  const { token } = useAuth();

  const [section, setSection] = useState<StaffPortalSection>('overview');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const [employments, setEmployments] = useState<StaffEmployment[]>([]);
  const [shifts, setShifts] = useState<StaffShift[]>([]);
  const [colleagueShifts, setColleagueShifts] = useState<StaffColleagueShift[]>([]);
  const [timeOffRequests, setTimeOffRequests] = useState<StaffTimeOffRequest[]>([]);

  const fetchOverview = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/staff/overview`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setEmployments(Array.isArray(data.employments) ? data.employments : []);
        setShifts(Array.isArray(data.shifts) ? data.shifts : []);
        setColleagueShifts(Array.isArray(data.colleague_shifts) ? data.colleague_shifts : []);
        setTimeOffRequests(Array.isArray(data.time_off_requests) ? data.time_off_requests : []);
      }
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const handleSubmitTimeOff = async (
    payload: StaffTimeOffPayload
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!token) return { ok: false };
    setSubmitting(true);
    try {
      const res = await fetch(`${API_URL}/api/staff/time-off`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: data.msg || t('validationDates') };
      }
      setTimeOffRequests((prev) => [data as StaffTimeOffRequest, ...prev]);
      return { ok: true };
    } catch {
      return { ok: false, error: t('validationDates') };
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelTimeOff = async (
    requestId: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!token) return { ok: false };
    setCancellingId(requestId);
    try {
      const res = await fetch(`${API_URL}/api/staff/time-off/${requestId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: data.msg };
      }
      setTimeOffRequests((prev) =>
        prev.map((r) => (r.id === requestId ? (data as StaffTimeOffRequest) : r))
      );
      return { ok: true };
    } finally {
      setCancellingId(null);
    }
  };

  const pendingCount = timeOffRequests.filter((r) => r.status === 'pending').length;

  return (
    <div className="gts-shell-root">
      <AppHeader locale={locale} />
      <AnimatedBackground />

      <SidebarShell
        title={t('title')}
        mobileMenuLabel={t('mobileMenu')}
        activePath={pathname}
        sidebarContent={
          <Stack gap={4}>
            <NavLink
              label={t('navOverview')}
              leftSection={<IconCalendarTime size={18} />}
              active={section === 'overview'}
              onClick={() => setSection('overview')}
              className="gts-sidebar-navlink"
            />
            <NavLink
              label={t('navTimeOff')}
              leftSection={<IconCalendarOff size={18} />}
              rightSection={
                pendingCount > 0 ? (
                  <Badge size="xs" variant="light" color="yellow">
                    {pendingCount}
                  </Badge>
                ) : undefined
              }
              active={section === 'time-off'}
              onClick={() => setSection('time-off')}
              className="gts-sidebar-navlink"
            />
            <NavLink
              label={t('navTeam')}
              leftSection={<IconUsers size={18} />}
              active={section === 'team'}
              onClick={() => setSection('team')}
              className="gts-sidebar-navlink"
            />
          </Stack>
        }
        groups={[
          {
            key: 'navigation',
            items: [
              {
                key: 'back-dashboard',
                label: t('backToDashboard'),
                href: `/${locale}`,
                exact: true,
                icon: <IconArrowLeft size={18} />,
              },
            ],
          },
        ]}
      >
        {loading && employments.length === 0 ? (
          <Group justify="center" py="xl">
            <Loader size="md" />
          </Group>
        ) : !token ? (
          <Paper p="xl" radius="md" className="gts-panel-card">
            <Stack gap="sm" align="flex-start">
              <Title order={3} className="brand-logo gts-text-heading">
                {t('loginRequiredTitle')}
              </Title>
              <Text size="sm" className="gts-text-secondary">
                {t('loginRequiredDesc')}
              </Text>
              <Button component={Link} href={`/${locale}`} variant="light" size="sm">
                {t('backToDashboard')}
              </Button>
            </Stack>
          </Paper>
        ) : employments.length === 0 ? (
          <Paper p="xl" radius="md" className="gts-panel-card">
            <Stack gap="sm" align="flex-start">
              <Title order={3} className="brand-logo gts-text-heading">
                {t('notEmployedTitle')}
              </Title>
              <Text size="sm" className="gts-text-secondary">
                {t('notEmployedDesc')}
              </Text>
              <Button component={Link} href={`/${locale}`} variant="light" size="sm">
                {t('backToDashboard')}
              </Button>
            </Stack>
          </Paper>
        ) : (
          <StaffPortalView
            locale={locale}
            activeSection={section}
            onSelectSection={setSection}
            employments={employments}
            shifts={shifts}
            colleagueShifts={colleagueShifts}
            timeOffRequests={timeOffRequests}
            loading={loading}
            submittingTimeOff={submitting}
            cancellingId={cancellingId}
            onSubmitTimeOff={handleSubmitTimeOff}
            onCancelTimeOff={handleCancelTimeOff}
            labels={{
              title: t('title'),
              subtitle: t('subtitle'),
              filterClubAll: t('filterClubAll'),
              hoursThisWeek: t('hoursThisWeek'),
              hoursThisMonth: t('hoursThisMonth'),
              targetWeekly: t('targetWeekly'),
              hoursUnit: t('hoursUnit'),
              roleKeymaster: t('roleKeymaster'),
              roleTournaments: t('roleTournaments'),
              roleEvents: t('roleEvents'),
              openStorefront: t('openStorefront'),
              upcomingShiftsTitle: t('upcomingShiftsTitle'),
              upcomingShiftsEmpty: t('upcomingShiftsEmpty'),
              pastShiftsTitle: t('pastShiftsTitle'),
              colDate: t('colDate'),
              colTime: t('colTime'),
              colClub: t('colClub'),
              colDuration: t('colDuration'),
              colNote: t('colNote'),
              colEmployee: t('colEmployee'),
              requestTimeOffCta: t('requestTimeOffCta'),
              timeOffFormTitle: t('timeOffFormTitle'),
              timeOffFormSubtitle: t('timeOffFormSubtitle'),
              fieldClub: t('fieldClub'),
              fieldType: t('fieldType'),
              fieldStartDate: t('fieldStartDate'),
              fieldEndDate: t('fieldEndDate'),
              fieldReason: t('fieldReason'),
              fieldReasonPlaceholder: t('fieldReasonPlaceholder'),
              submitRequest: t('submitRequest'),
              typeVacation: t('typeVacation'),
              typeSick: t('typeSick'),
              typePersonal: t('typePersonal'),
              typeOther: t('typeOther'),
              myRequestsTitle: t('myRequestsTitle'),
              myRequestsEmpty: t('myRequestsEmpty'),
              statusPending: t('statusPending'),
              statusApproved: t('statusApproved'),
              statusRejected: t('statusRejected'),
              statusCancelled: t('statusCancelled'),
              daysUnit: t('daysUnit'),
              cancelRequest: t('cancelRequest'),
              reviewerNoteLabel: t('reviewerNoteLabel'),
              teamScheduleTitle: t('teamScheduleTitle'),
              teamScheduleSubtitle: t('teamScheduleSubtitle'),
              teamScheduleEmpty: t('teamScheduleEmpty'),
              youBadge: t('youBadge'),
              validationDates: t('validationDates'),
              submitSuccess: t('submitSuccess'),
              cancelSuccess: t('cancelSuccess'),
            }}
          />
        )}
      </SidebarShell>
    </div>
  );
}
