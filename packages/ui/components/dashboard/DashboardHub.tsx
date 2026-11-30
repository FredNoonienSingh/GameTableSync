'use client';

import React, { useState } from 'react';
import { Stack, Tabs } from '@mantine/core';
import {
  IconBuildingStore,
  IconCalendarTime,
  IconCompass,
  IconCrown,
  IconGavel,
  IconNews,
  IconUser,
} from '@tabler/icons-react';
import { ClubManagerHubPanel } from './ClubManagerHubPanel';
import { LeaderboardsHubPanel } from './LeaderboardsHubPanel';
import { PlayerHubPanel } from './PlayerHubPanel';
import {
  DmCampaignsHubPanel,
  EmployeeShiftsHubPanel,
  JudgeDutiesHubPanel,
} from './RoleDutyPanels';
import { DashboardHubProps } from './types';

export * from './types';
export * from './PlayerHubPanel';
export * from './LeaderboardsHubPanel';
export * from './ClubManagerHubPanel';
export * from './RoleDutyPanels';

export function DashboardHub({
  locale,
  hub,
  loadingHub = false,
  leaderboard,
  loadingLeaderboard = false,
  onSelectLeaderboardSystem,
  activeTab: controlledTab,
  onTabChange,
  feedSlot,
  labels,
}: DashboardHubProps) {
  const [internalTab, setInternalTab] = useState<string>('feed');
  const activeTab = controlledTab ?? internalTab;
  const handleTabChange = (next: string | null) => {
    if (!next) return;
    if (onTabChange) {
      onTabChange(next);
    } else {
      setInternalTab(next);
    }
  };
  const [selectedClubId, setSelectedClubId] = useState<string | null>(null);

  const roles = hub?.roles || {
    is_club_manager: false,
    is_employee: false,
    is_judge: false,
    is_dm: false,
  };

  const clubs = hub?.clubs || [];
  const activeClub =
    clubs.find((c) => c.id === selectedClubId) || clubs[0] || null;

  return (
    <Stack gap="md" className="gts-full-width gts-hub-shell">
      <Tabs
        value={activeTab}
        onChange={handleTabChange}
        variant="pills"
        radius="md"
        className="gts-pill-tabs gts-hub-tabs"
      >
        <Tabs.List className="gts-hub-tabs-list">
          <Tabs.Tab value="feed" leftSection={<IconNews size={15} />}>
            {labels.tabFeed}
          </Tabs.Tab>
          <Tabs.Tab value="player" leftSection={<IconUser size={15} />}>
            {labels.tabPlayer}
          </Tabs.Tab>
          <Tabs.Tab value="leaderboards" leftSection={<IconCrown size={15} />}>
            {labels.tabLeaderboards}
          </Tabs.Tab>
          {roles.is_club_manager && (
            <Tabs.Tab value="club" leftSection={<IconBuildingStore size={15} />}>
              {labels.tabClub}
            </Tabs.Tab>
          )}
          {roles.is_employee && (
            <Tabs.Tab value="shifts" leftSection={<IconCalendarTime size={15} />}>
              {labels.tabShifts}
            </Tabs.Tab>
          )}
          {roles.is_judge && (
            <Tabs.Tab value="judge" leftSection={<IconGavel size={15} />}>
              {labels.tabJudge}
            </Tabs.Tab>
          )}
          {roles.is_dm && (
            <Tabs.Tab value="dm" leftSection={<IconCompass size={15} />}>
              {labels.tabDm}
            </Tabs.Tab>
          )}
        </Tabs.List>

        <Tabs.Panel value="feed" pt="md" className="gts-hub-panel-feed">
          {feedSlot}
        </Tabs.Panel>

        <Tabs.Panel value="player" pt="md" className="gts-hub-panel-scroll">
          <PlayerHubPanel
            locale={locale}
            hub={hub}
            loadingHub={loadingHub}
            labels={labels}
          />
        </Tabs.Panel>

        <Tabs.Panel value="leaderboards" pt="md" className="gts-hub-panel-scroll">
          <LeaderboardsHubPanel
            leaderboard={leaderboard}
            loadingLeaderboard={loadingLeaderboard}
            onSelectLeaderboardSystem={onSelectLeaderboardSystem}
            labels={labels}
          />
        </Tabs.Panel>

        {roles.is_club_manager && activeClub && (
          <Tabs.Panel value="club" pt="md" className="gts-hub-panel-scroll">
            <ClubManagerHubPanel
              locale={locale}
              clubs={clubs}
              selectedClubId={selectedClubId}
              onSelectClubId={setSelectedClubId}
              activeClub={activeClub}
              labels={labels}
            />
          </Tabs.Panel>
        )}

        {roles.is_employee && hub && (
          <Tabs.Panel value="shifts" pt="md" className="gts-hub-panel-scroll">
            <EmployeeShiftsHubPanel
              locale={locale}
              shifts={hub.shifts}
              labels={labels}
            />
          </Tabs.Panel>
        )}

        {roles.is_judge && hub && (
          <Tabs.Panel value="judge" pt="md" className="gts-hub-panel-scroll">
            <JudgeDutiesHubPanel
              locale={locale}
              judge={hub.judge}
              labels={labels}
            />
          </Tabs.Panel>
        )}

        {roles.is_dm && hub && (
          <Tabs.Panel value="dm" pt="md" className="gts-hub-panel-scroll">
            <DmCampaignsHubPanel
              locale={locale}
              campaigns={hub.dm.campaigns}
              labels={labels}
            />
          </Tabs.Panel>
        )}
      </Tabs>
    </Stack>
  );
}
