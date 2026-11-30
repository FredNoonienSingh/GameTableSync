'use client';

import React, { useMemo, useState } from 'react';
import {
  Alert,
  Button,
  Group,
  Loader,
  Paper,
  Select,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import {
  IconCalendarOff,
  IconCheck,
  IconX,
} from '@tabler/icons-react';
import { StaffOverviewSection } from './StaffOverviewSection';
import { StaffTeamScheduleSection } from './StaffTeamScheduleSection';
import { StaffTimeOffSection } from './StaffTimeOffSection';
import { StaffPortalViewProps, todayIso } from './types';

export * from './types';
export * from './StaffOverviewSection';
export * from './StaffTimeOffSection';
export * from './StaffTeamScheduleSection';

export function StaffPortalView({
  locale,
  activeSection,
  onSelectSection,
  employments,
  shifts,
  colleagueShifts,
  timeOffRequests,
  loading = false,
  submittingTimeOff = false,
  cancellingId = null,
  onSubmitTimeOff,
  onCancelTimeOff,
  labels,
}: StaffPortalViewProps) {
  const [selectedClubFilter, setSelectedClubFilter] = useState<string>('all');
  const [formClubId, setFormClubId] = useState<string>(employments[0]?.club_id || '');
  const [requestType, setRequestType] = useState<string>('vacation');
  const [startDate, setStartDate] = useState<string>(todayIso());
  const [endDate, setEndDate] = useState<string>(todayIso());
  const [reason, setReason] = useState<string>('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const effectiveFormClubId = formClubId || employments[0]?.club_id || '';

  const filteredEmployments = useMemo(
    () =>
      selectedClubFilter === 'all'
        ? employments
        : employments.filter((e) => e.club_id === selectedClubFilter),
    [employments, selectedClubFilter]
  );

  const filteredShifts = useMemo(
    () =>
      selectedClubFilter === 'all'
        ? shifts
        : shifts.filter((s) => s.club_id === selectedClubFilter),
    [shifts, selectedClubFilter]
  );

  const upcomingShifts = useMemo(() => filteredShifts.filter((s) => !s.is_past), [filteredShifts]);
  const pastShifts = useMemo(() => filteredShifts.filter((s) => s.is_past).reverse(), [filteredShifts]);

  const filteredRequests = useMemo(
    () =>
      selectedClubFilter === 'all'
        ? timeOffRequests
        : timeOffRequests.filter((r) => r.club_id === selectedClubFilter),
    [timeOffRequests, selectedClubFilter]
  );

  const filteredColleagueShifts = useMemo(
    () =>
      selectedClubFilter === 'all'
        ? colleagueShifts
        : colleagueShifts.filter((s) => s.club_id === selectedClubFilter),
    [colleagueShifts, selectedClubFilter]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!effectiveFormClubId || !startDate || !endDate || endDate < startDate) {
      setFeedback({ type: 'error', text: labels.validationDates });
      return;
    }
    const res = await onSubmitTimeOff({
      club_id: effectiveFormClubId,
      start_date: startDate,
      end_date: endDate,
      request_type: requestType,
      reason: reason.trim(),
    });
    if (res.ok) {
      setReason('');
      setFeedback({ type: 'success', text: labels.submitSuccess });
    } else {
      setFeedback({ type: 'error', text: res.error || labels.validationDates });
    }
  };

  const handleCancel = async (requestId: string) => {
    setFeedback(null);
    const res = await onCancelTimeOff(requestId);
    if (res.ok) {
      setFeedback({ type: 'success', text: labels.cancelSuccess });
    } else if (res.error) {
      setFeedback({ type: 'error', text: res.error });
    }
  };

  if (loading && employments.length === 0) {
    return (
      <Group justify="center" py="xl">
        <Loader size="md" />
      </Group>
    );
  }

  return (
    <Stack gap="lg" className="gts-full-width">
      {/* Header Banner */}
      <Paper p={{ base: 'lg', md: 'xl' }} radius="md" className="gts-panel-header gts-form">
        <Group justify="space-between" align="center" wrap="wrap" gap="md">
          <Stack gap={4}>
            <Title order={2} className="brand-logo gts-army-title">
              {labels.title}
            </Title>
            <Text size="sm" className="gts-text-secondary">
              {labels.subtitle}
            </Text>
          </Stack>

          <Group gap="sm" wrap="wrap">
            {employments.length > 1 && (
              <Select
                size="sm"
                className="gts-staff-club-filter"
                value={selectedClubFilter}
                onChange={(v) => setSelectedClubFilter(v || 'all')}
                data={[
                  { value: 'all', label: labels.filterClubAll },
                  ...employments.map((e) => ({ value: e.club_id, label: e.club_name })),
                ]}
              />
            )}
            {activeSection !== 'time-off' && onSelectSection && (
              <Button
                size="sm"
                leftSection={<IconCalendarOff size={15} />}
                onClick={() => onSelectSection('time-off')}
              >
                {labels.requestTimeOffCta}
              </Button>
            )}
          </Group>
        </Group>
      </Paper>

      {feedback && (
        <Alert
          color={feedback.type === 'success' ? 'teal' : 'red'}
          icon={feedback.type === 'success' ? <IconCheck size={16} /> : <IconX size={16} />}
          withCloseButton
          onClose={() => setFeedback(null)}
        >
          {feedback.text}
        </Alert>
      )}

      {activeSection === 'overview' && (
        <StaffOverviewSection
          locale={locale}
          employments={filteredEmployments}
          upcomingShifts={upcomingShifts}
          pastShifts={pastShifts}
          labels={labels}
        />
      )}

      {activeSection === 'time-off' && (
        <StaffTimeOffSection
          locale={locale}
          employments={employments}
          requests={filteredRequests}
          effectiveFormClubId={effectiveFormClubId}
          onChangeFormClubId={setFormClubId}
          requestType={requestType}
          onChangeRequestType={setRequestType}
          startDate={startDate}
          onChangeStartDate={setStartDate}
          endDate={endDate}
          onChangeEndDate={setEndDate}
          reason={reason}
          onChangeReason={setReason}
          submittingTimeOff={submittingTimeOff}
          cancellingId={cancellingId}
          onSubmit={handleSubmit}
          onCancel={handleCancel}
          labels={labels}
        />
      )}

      {activeSection === 'team' && (
        <StaffTeamScheduleSection
          locale={locale}
          colleagueShifts={filteredColleagueShifts}
          labels={labels}
        />
      )}
    </Stack>
  );
}
