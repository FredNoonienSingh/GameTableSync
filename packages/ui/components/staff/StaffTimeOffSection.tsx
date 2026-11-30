'use client';

import React from 'react';
import {
  Badge,
  Button,
  Group,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core';
import {
  IconBeach,
  IconCalendarOff,
  IconSend,
  IconX,
} from '@tabler/icons-react';
import {
  formatDateOnly,
  StaffEmployment,
  StaffPortalLabels,
  StaffTimeOffRequest,
} from './types';

export interface StaffTimeOffSectionProps {
  locale: string;
  employments: StaffEmployment[];
  requests: StaffTimeOffRequest[];
  effectiveFormClubId: string;
  onChangeFormClubId: (clubId: string) => void;
  requestType: string;
  onChangeRequestType: (type: string) => void;
  startDate: string;
  onChangeStartDate: (date: string) => void;
  endDate: string;
  onChangeEndDate: (date: string) => void;
  reason: string;
  onChangeReason: (reason: string) => void;
  submittingTimeOff?: boolean;
  cancellingId?: string | null;
  onSubmit: (e: React.FormEvent) => void;
  onCancel: (requestId: string) => void;
  labels: StaffPortalLabels;
}

export function StaffTimeOffSection({
  locale,
  employments,
  requests,
  effectiveFormClubId,
  onChangeFormClubId,
  requestType,
  onChangeRequestType,
  startDate,
  onChangeStartDate,
  endDate,
  onChangeEndDate,
  reason,
  onChangeReason,
  submittingTimeOff = false,
  cancellingId = null,
  onSubmit,
  onCancel,
  labels,
}: StaffTimeOffSectionProps) {
  const typeLabel = (t: string): string => {
    switch (t) {
      case 'vacation':
        return labels.typeVacation;
      case 'sick':
        return labels.typeSick;
      case 'personal':
        return labels.typePersonal;
      default:
        return labels.typeOther;
    }
  };

  const statusMeta = (status: string): { label: string; color: string } => {
    switch (status) {
      case 'approved':
        return { label: labels.statusApproved, color: 'teal' };
      case 'rejected':
        return { label: labels.statusRejected, color: 'red' };
      case 'cancelled':
        return { label: labels.statusCancelled, color: 'gray' };
      default:
        return { label: labels.statusPending, color: 'yellow' };
    }
  };

  return (
    <Stack gap="lg">
      {/* Request Form */}
      <Paper p="lg" radius="md" className="gts-panel-card gts-form">
        <Stack gap="md">
          <Group gap="xs">
            <IconBeach size={18} className="gts-section-icon" />
            <Stack gap={2}>
              <Text className="gts-section-heading">{labels.timeOffFormTitle}</Text>
              <Text size="xs" className="gts-text-secondary">
                {labels.timeOffFormSubtitle}
              </Text>
            </Stack>
          </Group>

          <form onSubmit={onSubmit}>
            <Stack gap="md">
              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                <Select
                  label={labels.fieldClub}
                  value={effectiveFormClubId}
                  onChange={(v) => onChangeFormClubId(v || '')}
                  data={employments.map((e) => ({
                    value: e.club_id,
                    label: `${e.club_name} (${e.role_title})`,
                  }))}
                  required
                />
                <Select
                  label={labels.fieldType}
                  value={requestType}
                  onChange={(v) => onChangeRequestType(v || 'vacation')}
                  data={[
                    { value: 'vacation', label: labels.typeVacation },
                    { value: 'sick', label: labels.typeSick },
                    { value: 'personal', label: labels.typePersonal },
                    { value: 'other', label: labels.typeOther },
                  ]}
                  required
                />
              </SimpleGrid>

              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                <TextInput
                  type="date"
                  label={labels.fieldStartDate}
                  value={startDate}
                  onChange={(e) => {
                    const next = e.currentTarget.value;
                    onChangeStartDate(next);
                    if (endDate < next) onChangeEndDate(next);
                  }}
                  required
                />
                <TextInput
                  type="date"
                  label={labels.fieldEndDate}
                  value={endDate}
                  min={startDate}
                  onChange={(e) => onChangeEndDate(e.currentTarget.value)}
                  required
                />
              </SimpleGrid>

              <Textarea
                label={labels.fieldReason}
                placeholder={labels.fieldReasonPlaceholder}
                value={reason}
                onChange={(e) => onChangeReason(e.currentTarget.value)}
                minRows={2}
                maxRows={4}
                maxLength={500}
              />

              <Group justify="flex-end">
                <Button
                  type="submit"
                  loading={submittingTimeOff}
                  leftSection={<IconSend size={15} />}
                >
                  {labels.submitRequest}
                </Button>
              </Group>
            </Stack>
          </form>
        </Stack>
      </Paper>

      {/* Existing Requests List */}
      <Paper p="lg" radius="md" className="gts-panel-card">
        <Group justify="space-between" mb="md" wrap="wrap">
          <Group gap="xs">
            <IconCalendarOff size={18} className="gts-section-icon" />
            <Text className="gts-section-heading">{labels.myRequestsTitle}</Text>
          </Group>
          <Badge variant="outline" className="gts-tier-badge">
            {requests.length}
          </Badge>
        </Group>

        {requests.length === 0 ? (
          <div className="gts-empty-state">{labels.myRequestsEmpty}</div>
        ) : (
          <Stack gap="sm">
            {requests.map((req) => {
              const meta = statusMeta(req.status);
              return (
                <Paper key={req.id} p="md" radius="md" className="gts-subcard">
                  <Group justify="space-between" align="flex-start" wrap="wrap" gap="sm">
                    <Stack gap={4}>
                      <Group gap="xs" wrap="wrap">
                        <Badge size="xs" variant="light" color={meta.color}>
                          {meta.label}
                        </Badge>
                        <Badge size="xs" variant="outline">
                          {typeLabel(req.request_type)}
                        </Badge>
                        <Text size="sm" fw={700} className="gts-text-heading">
                          {formatDateOnly(req.start_date, locale)} – {formatDateOnly(req.end_date, locale)}
                        </Text>
                        <Text size="xs" className="gts-text-muted">
                          ({req.days} {labels.daysUnit})
                        </Text>
                      </Group>

                      <Text size="xs" className="gts-text-secondary">
                        {req.club_name}
                      </Text>

                      {req.reason && (
                        <Text size="xs" className="gts-text-muted">
                          {req.reason}
                        </Text>
                      )}

                      {req.reviewer_note && (
                        <Text size="xs" className="gts-text-secondary">
                          <strong>{labels.reviewerNoteLabel}:</strong> {req.reviewer_note}
                        </Text>
                      )}
                    </Stack>

                    {req.status === 'pending' && (
                      <Button
                        size="xs"
                        variant="subtle"
                        color="red"
                        loading={cancellingId === req.id}
                        leftSection={<IconX size={13} />}
                        onClick={() => onCancel(req.id)}
                      >
                        {labels.cancelRequest}
                      </Button>
                    )}
                  </Group>
                </Paper>
              );
            })}
          </Stack>
        )}
      </Paper>
    </Stack>
  );
}
