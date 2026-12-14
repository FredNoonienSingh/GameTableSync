'use client';

import React from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  Alert,
  Badge,
  Button,
  Group,
  Modal,
  Paper,
  Select,
  Stack,
  Text,
} from '@mantine/core';
import {
  IconAlertTriangle,
  IconCalendarEvent,
  IconDeviceDesktop,
  IconInfoCircle,
  IconListDetails,
  IconMapPin,
  IconSwords,
} from '@tabler/icons-react';
import { type ApiGame, type ArmyListOption } from './types';

interface JoinChallengeModalProps {
  joinTarget: ApiGame | null;
  joinTeam: string | null;
  joinListId: string | null;
  armyLists: ArmyListOption[];
  joining: boolean;
  errorMsg?: string | null;
  conflictingGame?: ApiGame | null;
  onClose: () => void;
  onTeamChange: (team: string | null) => void;
  onListIdChange: (listId: string | null) => void;
  onSubmit: () => void;
}

function formatDateTime(iso: string, locale: string): string {
  const dateLocale =
    locale === 'de' ? 'de-DE' : locale === 'fr' ? 'fr-FR' : locale === 'pl' ? 'pl-PL' : 'en-GB';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(dateLocale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function JoinChallengeModal({
  joinTarget,
  joinTeam,
  joinListId,
  armyLists,
  joining,
  errorMsg,
  conflictingGame,
  onClose,
  onTeamChange,
  onListIdChange,
  onSubmit,
}: JoinChallengeModalProps) {
  const t = useTranslations('Games');
  const locale = useLocale();

  const opponentSummary = joinTarget
    ? (joinTarget.players || [])
        .map((p) => (p.army ? `${p.display_name} (${p.army})` : p.display_name))
        .join(', ')
    : '';

  const venueLabel = joinTarget
    ? joinTarget.is_virtual
      ? joinTarget.club_name
        ? `${t('badges.publicVirtual')} · ${joinTarget.club_name}`
        : t('badges.publicVirtual')
      : [joinTarget.club_name, joinTarget.club_city].filter(Boolean).join(' · ') ||
        t('badges.publicStore')
    : '';

  const usesArmyList = Boolean(joinTarget?.is_open_list || joinTarget?.uses_points !== false);
  const missingRequiredList = Boolean(joinTarget?.is_open_list) && armyLists.length === 0;
  const hasConflict = Boolean(conflictingGame);

  return (
    <Modal
      opened={Boolean(joinTarget)}
      onClose={onClose}
      title={t('joinTitle')}
      size="md"
      centered
      classNames={{
        content: 'gts-modal-content',
        header: 'gts-modal-header',
        title: 'gts-modal-title',
        close: 'gts-modal-close',
      }}
    >
      {joinTarget && (
        <Stack gap="md" className="gts-form">
          {/* Prominent inline error or proactive schedule conflict warning INSIDE the modal */}
          {conflictingGame && (
            <Alert
              className="gts-alert"
              data-tone="danger"
              title={t('joinModal.conflictTitle')}
              icon={<IconAlertTriangle size={20} />}
            >
              {t('joinModal.conflictBody', {
                system: conflictingGame.system,
                date: formatDateTime(conflictingGame.start_time, locale),
              })}
            </Alert>
          )}

          {errorMsg && (
            <Alert
              className="gts-alert"
              data-tone="danger"
              title={t('warningTitle')}
              icon={<IconAlertTriangle size={20} />}
            >
              {errorMsg}
            </Alert>
          )}

          {/* Clear Match Summary so the player knows exactly what they are joining */}
          <Paper p="md" radius="md" className="gts-join-summary-box">
            <Stack gap="xs">
              <Group gap="xs" wrap="wrap">
                <Badge variant="outline" className="gts-game-meta-tag">
                  {joinTarget.system}
                </Badge>
                <Badge variant="outline" className="gts-game-meta-tag">
                  {joinTarget.format_type}
                </Badge>
                {joinTarget.uses_points !== false && joinTarget.points ? (
                  <Badge variant="outline" className="gts-game-meta-tag">
                    {t('pointsBadge', { points: joinTarget.points })}
                  </Badge>
                ) : null}
              </Group>

              <Group gap="xs" wrap="nowrap">
                <IconCalendarEvent size={15} className="gts-section-icon" />
                <Text size="xs" fw={600} className="gts-text-heading">
                  {t('joinModal.whenLabel')}: {formatDateTime(joinTarget.start_time, locale)}
                </Text>
              </Group>

              <Group gap="xs" wrap="nowrap">
                {joinTarget.is_virtual ? (
                  <IconDeviceDesktop size={15} className="gts-section-icon" />
                ) : (
                  <IconMapPin size={15} className="gts-section-icon" />
                )}
                <Text size="xs" className="gts-text-body">
                  {t('joinModal.whereLabel')}: {venueLabel}
                </Text>
              </Group>

              {opponentSummary && (
                <Group gap="xs" wrap="nowrap">
                  <IconSwords size={15} className="gts-section-icon" />
                  <Text size="xs" className="gts-text-body">
                    {t('joinModal.opponentLabel')}: {opponentSummary}
                  </Text>
                </Group>
              )}

              {joinTarget.description && (
                <Text size="xs" className="gts-text-muted" mt={2}>
                  {joinTarget.description}
                </Text>
              )}
            </Stack>
          </Paper>

          {joinTarget.is_open_list && (
            <Alert
              className="gts-alert"
              data-tone={missingRequiredList ? 'warning' : 'info'}
              icon={
                missingRequiredList ? (
                  <IconAlertTriangle size={18} />
                ) : (
                  <IconListDetails size={18} />
                )
              }
            >
              {missingRequiredList
                ? t('joinModal.noListsWarning')
                : t('joinModal.openListNotice')}
            </Alert>
          )}

          {joinTarget.format_type === '2v2' && (
            <Select
              label={t('team')}
              required
              value={joinTeam}
              onChange={onTeamChange}
              data={[
                { value: 'Team 1', label: t('card.team1') },
                { value: 'Team 2', label: t('card.team2') },
              ]}
            />
          )}

          {usesArmyList && (
            <Select
              label={joinTarget.is_open_list ? t('armyList') : t('armyListOptional')}
              placeholder={t('armyListPlaceholder')}
              required={Boolean(joinTarget.is_open_list)}
              clearable
              value={joinListId}
              onChange={onListIdChange}
              data={armyLists.map((l) => ({
                value: String(l.id),
                label: `${l.name}${l.points ? ` (${t('pointsBadge', { points: l.points })})` : ''}`,
              }))}
            />
          )}

          {!hasConflict && (
            <Group gap="xs" wrap="nowrap" align="flex-start">
              <IconInfoCircle size={15} className="gts-section-icon" />
              <Text size="xs" className="gts-text-muted">
                {t('joinModal.confirmHint')}
              </Text>
            </Group>
          )}

          <Group justify="flex-end" gap="xs">
            <Button
              variant="default"
              className="gts-btn-ghost"
              onClick={onClose}
            >
              {t('cancel')}
            </Button>
            <Button
              variant="default"
              className="brand-logo gts-btn-primary"
              loading={joining}
              disabled={
                hasConflict ||
                (joinTarget.format_type === '2v2' && !joinTeam) ||
                (Boolean(joinTarget.is_open_list) && !joinListId)
              }
              onClick={onSubmit}
            >
              {t('join')}
            </Button>
          </Group>
        </Stack>
      )}
    </Modal>
  );
}
