'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import {
  Badge,
  Button,
  Group,
  Modal,
  Select,
  Stack,
} from '@mantine/core';
import { type ApiGame, type ArmyListOption } from './types';

interface JoinChallengeModalProps {
  joinTarget: ApiGame | null;
  joinTeam: string | null;
  joinListId: string | null;
  armyLists: ArmyListOption[];
  joining: boolean;
  onClose: () => void;
  onTeamChange: (team: string | null) => void;
  onListIdChange: (listId: string | null) => void;
  onSubmit: () => void;
}

export function JoinChallengeModal({
  joinTarget,
  joinTeam,
  joinListId,
  armyLists,
  joining,
  onClose,
  onTeamChange,
  onListIdChange,
  onSubmit,
}: JoinChallengeModalProps) {
  const t = useTranslations('Games');

  return (
    <Modal
      opened={Boolean(joinTarget)}
      onClose={onClose}
      title={t('joinTitle')}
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
          <Group gap="xs">
            <Badge variant="outline" className="gts-game-meta-tag">
              {joinTarget.system}
            </Badge>
            {joinTarget.uses_points !== false && joinTarget.points ? (
              <Badge variant="outline" className="gts-game-meta-tag">
                {t('pointsBadge', { points: joinTarget.points })}
              </Badge>
            ) : null}
          </Group>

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

          <Select
            label={joinTarget.is_open_list ? t('armyList') : t('armyListOptional')}
            required={Boolean(joinTarget.is_open_list)}
            clearable
            value={joinListId}
            onChange={onListIdChange}
            data={armyLists.map((l) => ({
              value: String(l.id),
              label: `${l.name}${l.points ? ` (${t('pointsBadge', { points: l.points })})` : ''}`,
            }))}
          />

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
              className="gts-btn-primary"
              loading={joining}
              disabled={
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
