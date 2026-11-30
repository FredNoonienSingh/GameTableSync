'use client';

import React from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  Badge,
  Button,
  Group,
  Paper,
  Stack,
  Text,
} from '@mantine/core';
import { IconCalendarOff, IconCheck, IconX } from '@tabler/icons-react';
import { type StaffTimeOffRequest } from '@gts/ui';

interface EmployeeTimeOffTabProps {
  timeOffRequests: StaffTimeOffRequest[];
  isOwner: boolean;
  reviewingTimeOffId: string | null;
  onReviewTimeOff: (requestId: string, status: 'approved' | 'rejected') => void;
}

export function EmployeeTimeOffTab({
  timeOffRequests,
  isOwner,
  reviewingTimeOffId,
  onReviewTimeOff,
}: EmployeeTimeOffTabProps) {
  const locale = useLocale();
  const tStaff = useTranslations('Staff');

  return (
    <Paper p="lg" radius="md" className="gts-panel-card">
      <Group justify="space-between" mb="md" wrap="wrap">
        <Group gap="xs">
          <IconCalendarOff size={18} className="gts-section-icon" />
          <Text className="gts-section-heading">{tStaff('managerTimeOffTitle')}</Text>
        </Group>
        <Badge variant="outline" className="gts-tier-badge">
          {timeOffRequests.length}
        </Badge>
      </Group>

      {timeOffRequests.length === 0 ? (
        <div className="gts-empty-state">{tStaff('managerTimeOffEmpty')}</div>
      ) : (
        <Stack gap="sm">
          {timeOffRequests.map((req) => {
            const statusColor =
              req.status === 'approved'
                ? 'teal'
                : req.status === 'rejected'
                  ? 'red'
                  : req.status === 'cancelled'
                    ? 'gray'
                    : 'yellow';
            const statusLabel =
              req.status === 'approved'
                ? tStaff('statusApproved')
                : req.status === 'rejected'
                  ? tStaff('statusRejected')
                  : req.status === 'cancelled'
                    ? tStaff('statusCancelled')
                    : tStaff('statusPending');
            const typeLabel =
              req.request_type === 'vacation'
                ? tStaff('typeVacation')
                : req.request_type === 'sick'
                  ? tStaff('typeSick')
                  : req.request_type === 'personal'
                    ? tStaff('typePersonal')
                    : tStaff('typeOther');
            return (
              <Paper key={req.id} p="md" radius="md" className="gts-subcard">
                <Group justify="space-between" align="flex-start" wrap="wrap" gap="sm">
                  <Stack gap={4}>
                    <Group gap="xs" wrap="wrap">
                      <Text size="sm" fw={700} className="gts-text-heading">
                        {req.employee_name}
                      </Text>
                      <Badge size="xs" variant="light" color={statusColor}>
                        {statusLabel}
                      </Badge>
                      <Badge size="xs" variant="outline">
                        {typeLabel}
                      </Badge>
                    </Group>
                    <Text size="xs" className="gts-text-secondary">
                      {new Date(`${req.start_date}T00:00:00`).toLocaleDateString(locale)} –{' '}
                      {new Date(`${req.end_date}T00:00:00`).toLocaleDateString(locale)} (
                      {req.days} {tStaff('daysUnit')})
                    </Text>
                    {req.reason && (
                      <Text size="xs" className="gts-text-muted">
                        {req.reason}
                      </Text>
                    )}
                  </Stack>

                  {isOwner && req.status === 'pending' && (
                    <Group gap="xs">
                      <Button
                        size="xs"
                        variant="light"
                        color="teal"
                        loading={reviewingTimeOffId === req.id}
                        leftSection={<IconCheck size={14} />}
                        onClick={() => onReviewTimeOff(req.id, 'approved')}
                      >
                        {tStaff('approveBtn')}
                      </Button>
                      <Button
                        size="xs"
                        variant="light"
                        color="red"
                        loading={reviewingTimeOffId === req.id}
                        leftSection={<IconX size={14} />}
                        onClick={() => onReviewTimeOff(req.id, 'rejected')}
                      >
                        {tStaff('rejectBtn')}
                      </Button>
                    </Group>
                  )}
                </Group>
              </Paper>
            );
          })}
        </Stack>
      )}
    </Paper>
  );
}
