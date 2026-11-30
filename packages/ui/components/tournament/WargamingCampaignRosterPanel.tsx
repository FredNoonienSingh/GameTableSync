'use client';

import React from 'react';
import {
  Avatar,
  Badge,
  Box,
  Group,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import {
  IconAward,
  IconBandage,
  IconCoins,
  IconSwords,
  IconUserCheck,
  IconUsers,
} from '@tabler/icons-react';
import type { UICampaignForceSummary, UICampaignParticipant } from './CampaignCard';

export interface WargamingCampaignRosterOption {
  id: string;
  name: string;
  subtitle?: string;
}

export interface WargamingCampaignRosterLabels {
  heading: string;
  linkForcePlaceholder: string;
  noForceLinked: string;
  xpLabel: string;
  scarsLabel: string;
  ratingUnit?: string;
  treasuryUnit?: string;
  reputationShort?: string;
}

export interface WargamingCampaignRosterPanelProps {
  system?: string;
  participants: UICampaignParticipant[];
  isParticipant: boolean;
  myForces?: WargamingCampaignRosterOption[];
  myLinkedForceId?: string | null;
  onLinkMyForce?: (forceId: string | null) => Promise<void> | void;
  labels: WargamingCampaignRosterLabels;
}

function getSystemUnits(system?: string): { rating: string; treasury: string; rep: string } {
  const s = (system || '').toLowerCase();
  if (s.includes('necromunda')) return { rating: 'Cr', treasury: 'Cr', rep: 'Rep' };
  if (s.includes('blood bowl')) return { rating: 'TV', treasury: 'k GP', rep: 'DF' };
  if (s.includes('sigmar') || s.includes('aos')) return { rating: 'Pts', treasury: 'GP', rep: 'Glory' };
  if (s.includes('kill team')) return { rating: 'Pts', treasury: 'RP', rep: 'Spec' };
  if (s.includes('40k') || s.includes('40,000')) return { rating: 'Pts', treasury: 'RP', rep: 'Crusade' };
  return { rating: 'Pts', treasury: 'RP', rep: 'Rep' };
}

function resolveParticipantForce(p: UICampaignParticipant): UICampaignForceSummary | null {
  if (p.force_summary) return p.force_summary;
  if (p.gang_summary) {
    return {
      id: p.gang_summary.id,
      kind: 'necromunda_gang',
      system: 'Necromunda',
      name: p.gang_summary.name,
      faction: p.gang_summary.house,
      rating: p.gang_summary.rating,
      treasury: p.gang_summary.credits,
      reputation: p.gang_summary.reputation,
      territories_count: p.gang_summary.territories_count,
      units: p.gang_summary.fighters || [],
    };
  }
  return null;
}

export function WargamingCampaignRosterPanel({
  system,
  participants,
  isParticipant,
  myForces = [],
  myLinkedForceId = null,
  onLinkMyForce,
  labels,
}: WargamingCampaignRosterPanelProps) {
  const sysUnits = getSystemUnits(system);
  const ratingUnit = labels.ratingUnit || sysUnits.rating;
  const treasuryUnit = labels.treasuryUnit || sysUnits.treasury;
  const repShort = labels.reputationShort || sysUnits.rep;

  return (
    <Paper p="lg" radius="md" className="gts-panel-card">
      <Stack gap="md">
        <Group justify="space-between" align="center" wrap="wrap" gap="xs">
          <Group gap="xs">
            <IconSwords size={20} className="gts-text-accent" />
            <Title order={4}>{labels.heading}</Title>
          </Group>

          {isParticipant && onLinkMyForce && (
            <Select
              size="xs"
              placeholder={labels.linkForcePlaceholder}
              leftSection={<IconUserCheck size={14} />}
              value={myLinkedForceId || null}
              onChange={(val) => onLinkMyForce(val)}
              data={myForces.map((f) => ({
                value: f.id,
                label: f.subtitle ? `${f.name} (${f.subtitle})` : f.name,
              }))}
              clearable
              className="gts-md-deckname-input"
            />
          )}
        </Group>

        <Stack gap="md">
          {participants.map((p) => {
            const f = resolveParticipantForce(p);
            return (
              <Paper key={p.id} p="sm" radius="md" className="gts-rpg-vital-card">
                <Stack gap="sm">
                  <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                    <Group gap="xs">
                      <IconUsers size={16} className="gts-text-accent" />
                      <Text size="md" fw={800}>
                        {f ? f.name : p.faction_or_character || p.display_name}
                      </Text>
                      <Text size="xs" c="dimmed">
                        ({p.display_name})
                      </Text>
                      {f && f.faction && (
                        <Badge size="xs" variant="light" color="orange">
                          {f.faction}
                        </Badge>
                      )}
                    </Group>

                    {f ? (
                      <Group gap="xs">
                        <Badge size="xs" variant="light" color="brandBlue" ff="monospace">
                          {f.rating} {ratingUnit}
                        </Badge>
                        {f.treasury > 0 && (
                          <Badge
                            size="xs"
                            variant="light"
                            color="yellow"
                            leftSection={<IconCoins size={11} />}
                            ff="monospace"
                          >
                            {f.treasury} {treasuryUnit}
                          </Badge>
                        )}
                        {f.reputation > 0 && (
                          <Badge size="xs" variant="outline" color="cyan" ff="monospace">
                            {repShort} {f.reputation}
                          </Badge>
                        )}
                      </Group>
                    ) : (
                      <Badge size="xs" variant="light" color="gray">
                        {labels.noForceLinked}
                      </Badge>
                    )}
                  </Group>

                  {f && f.units && f.units.length > 0 && (
                    <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="xs">
                      {f.units.map((u, idx) => (
                        <Paper key={u.id || idx} p="xs" radius="sm" className="gts-rpg-list-row">
                          <Stack gap={6}>
                            <Group gap="xs" wrap="nowrap">
                              <Avatar
                                src={u.imageUrl || undefined}
                                size={42}
                                radius="sm"
                                color="orange"
                              >
                                {u.name.slice(0, 2).toUpperCase()}
                              </Avatar>
                              <Box className="gts-flex-1">
                                <Text size="xs" fw={800} lineClamp={1}>
                                  {u.name}
                                </Text>
                                <Group gap={4} wrap="wrap">
                                  <Badge size="xs" variant="outline" color="gray">
                                    {u.role}
                                  </Badge>
                                  {u.xp > 0 && (
                                    <Badge size="xs" variant="light" color="brandBlue" ff="monospace">
                                      {u.xp} {labels.xpLabel}
                                    </Badge>
                                  )}
                                  {u.status !== 'Active' && (
                                    <Badge size="xs" variant="filled" color="red">
                                      {u.status}
                                    </Badge>
                                  )}
                                </Group>
                              </Box>
                            </Group>

                            {u.advancements && u.advancements.length > 0 && (
                              <Group gap={4} wrap="wrap">
                                <IconAward size={12} className="gts-text-accent" />
                                {u.advancements.map((adv, i) => (
                                  <Badge key={`${adv}-${i}`} size="xs" variant="light" color="teal">
                                    {adv}
                                  </Badge>
                                ))}
                              </Group>
                            )}

                            {u.injuries && u.injuries.length > 0 && (
                              <Group gap={4} wrap="wrap">
                                <IconBandage size={12} className="gts-text-danger" />
                                {u.injuries.map((inj, i) => (
                                  <Badge key={`${inj}-${i}`} size="xs" variant="filled" color="red">
                                    {inj}
                                  </Badge>
                                ))}
                              </Group>
                            )}

                            {u.backstory && (
                              <Text size="xs" c="dimmed" lineClamp={3}>
                                {u.backstory}
                              </Text>
                            )}
                          </Stack>
                        </Paper>
                      ))}
                    </SimpleGrid>
                  )}
                </Stack>
              </Paper>
            );
          })}
        </Stack>
      </Stack>
    </Paper>
  );
}
