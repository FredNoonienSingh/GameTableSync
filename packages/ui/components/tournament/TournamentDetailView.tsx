'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  Avatar,
  Badge,
  Box,
  Button,
  Divider,
  Group,
  HoverCard,
  Paper,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import {
  IconArrowLeft,
  IconBuildingStore,
  IconClock,
  IconLogin,
  IconLogout,
  IconTrophy,
  IconUsers,
} from '@tabler/icons-react';
import { ProfileSmall } from '../player/ProfileSmall';
import {
  TournamentBracketGraphic,
  type BracketRound,
} from '../animations/TournamentBracketGraphic';
import {
  SwissTournamentGraphic,
  type SwissRound,
} from '../animations/SwissTournamentGraphic';
import { TournamentStandingsTable } from './TournamentStandingsTable';
import { ShareButton } from '../shared/ShareButton';
import type { UITournament } from './TournamentCard';
import type { UITournamentMatch } from './TournamentMatchupGraphic';

export interface TournamentDetailLabels {
  backToTournaments: string;
  statusRegistration: string;
  statusInProgress: string;
  statusCompleted: string;
  koBracketBadge: string;
  swissSystemBadge: string;
  venueOnline: string;
  venueInPerson: string;
  roundDurationLabel: string;
  daysUnit: string;
  hoursUnit: string;
  asyncLabel: string;
  liveLabel: string;
  registerCta: string;
  unregisterCta: string;
  fullCta: string;
  bracketSectionTitle: string;
  swissSectionTitle: string;
  standingsTitle: string;
  playersSidebarTitle: string;
  eloBadgeSuffix: string;
  noPlayersYet: string;
  roundPrefix: string;
  roundSemifinals: string;
  roundFinals: string;
  swissPendingSuffix: string;
  tbdLabel: string;
  byeLabel: string;
  shareLabel?: string;
  copiedLabel?: string;
}

export interface TournamentDetailViewProps {
  tournament: UITournament;
  locale: string;
  isAuthenticated?: boolean;
  isRegistered?: boolean;
  onRegisterClick?: (tournamentId: number | string) => void;
  onUnregisterClick?: (tournamentId: number | string) => void;
  labels: TournamentDetailLabels;
}

export function TournamentDetailView({
  tournament,
  locale,
  isAuthenticated = false,
  isRegistered = false,
  onRegisterClick,
  onUnregisterClick,
  labels,
}: TournamentDetailViewProps) {
  const startDate = new Date(tournament.start_date);
  const isRegistrationOpen = tournament.status === 'Registration';
  const isFull = tournament.participants_count >= tournament.max_players;
  const isKo = (tournament.pairing_system || 'swiss').toLowerCase() === 'ko';

  const statusLabel =
    tournament.status === 'Registration'
      ? labels.statusRegistration
      : tournament.status === 'In Progress' || tournament.status === 'Active'
        ? labels.statusInProgress
        : labels.statusCompleted;

  // Sort participants by per-system ELO descending (tie-break alphabetically)
  const sortedParticipants = useMemo(() => {
    const list = [...(tournament.participants || [])];
    list.sort((a, b) => {
      const eloA = typeof a.elo === 'number' ? a.elo : 1500;
      const eloB = typeof b.elo === 'number' ? b.elo : 1500;
      if (eloB !== eloA) return eloB - eloA;
      return (a.display_name || '').localeCompare(b.display_name || '');
    });
    return list;
  }, [tournament.participants]);

  const participantProfileMap = useMemo(() => {
    const map = new Map<string, any>();
    for (const p of sortedParticipants) {
      map.set(
        String(p.user_id),
        p.profile || {
          DisplayName: p.display_name,
          Avatar: p.avatar_url || undefined,
          city_or_zip: p.city_or_zip,
          bio: p.bio,
          discord_account: p.discord_account,
        }
      );
    }
    return map;
  }, [sortedParticipants]);

  // Smart scaling: full pairings + 1 additional slot, capped at max_players / 2
  const maxPairings = Math.max(1, Math.ceil((Number(tournament.max_players) || 8) / 2));
  const fullPairings = Math.floor(sortedParticipants.length / 2);

  const koRounds: BracketRound[] = useMemo(() => {
    const matches = tournament.matches || [];
    const totalFirstRoundMatches = Math.min(maxPairings, Math.max(2, fullPairings + 1));

    if (matches.length > 0) {
      const byRound = new Map<number, UITournamentMatch[]>();
      for (const m of matches) {
        const list = byRound.get(m.round_number) || [];
        list.push(m);
        byRound.set(m.round_number, list);
      }
      return Array.from(byRound.entries()).map(([rNum, rMatches]) => ({
        id: `ko-r-${rNum}`,
        title: `${labels.roundPrefix} ${rNum}`,
        matches: rMatches.map((m, idx) => ({
          id: `${rNum}.${idx + 1}`,
          status: m.status === 'Completed' ? 'finished' : 'open',
          top: {
            id: m.player1_id,
            name: m.player1_name || labels.tbdLabel,
            score: m.score_player1 !== null ? String(m.score_player1) : null,
            isWinner: m.winner_id !== null && m.winner_id === m.player1_id,
            profile:
              m.player1_profile ||
              (m.player1_id ? participantProfileMap.get(String(m.player1_id)) : null),
          },
          bottom: {
            id: m.player2_id,
            name: m.player2_name || labels.tbdLabel,
            score: m.score_player2 !== null ? String(m.score_player2) : null,
            isWinner: m.winner_id !== null && m.winner_id === m.player2_id,
            profile:
              m.player2_profile ||
              (m.player2_id ? participantProfileMap.get(String(m.player2_id)) : null),
          },
        })),
      }));
    }

    const round1Matches = Array.from({ length: totalFirstRoundMatches }, (_, i) => {
      const p1 = sortedParticipants[i * 2] || null;
      const p2 = sortedParticipants[i * 2 + 1] || null;
      return {
        id: `1.${i + 1}`,
        status: 'open' as const,
        top: {
          id: p1 ? p1.user_id : null,
          name: p1 ? p1.display_name : labels.tbdLabel,
          score: null,
          isWinner: false,
          profile: p1 ? participantProfileMap.get(String(p1.user_id)) : null,
        },
        bottom: {
          id: p2 ? p2.user_id : null,
          name: p2 ? p2.display_name : labels.tbdLabel,
          score: null,
          isWinner: false,
          profile: p2 ? participantProfileMap.get(String(p2.user_id)) : null,
        },
      };
    });

    const rounds: BracketRound[] = [
      {
        id: 'ko-r-1',
        title: totalFirstRoundMatches === 2 ? labels.roundSemifinals : `${labels.roundPrefix} 1`,
        matches: round1Matches,
      },
    ];

    let nextMatchCount = Math.floor(totalFirstRoundMatches / 2);
    let rIdx = 2;
    while (nextMatchCount >= 1) {
      const roundTitle =
        nextMatchCount === 1
          ? labels.roundFinals
          : nextMatchCount === 2
            ? labels.roundSemifinals
            : `${labels.roundPrefix} ${rIdx}`;
      rounds.push({
        id: `ko-r-${rIdx}`,
        title: roundTitle,
        matches: Array.from({ length: nextMatchCount }, (_, i) => ({
          id: `${rIdx}.${i + 1}`,
          status: 'open' as const,
          top: { id: null, name: labels.tbdLabel, score: null, isWinner: false },
          bottom: { id: null, name: labels.tbdLabel, score: null, isWinner: false },
        })),
      });
      nextMatchCount = Math.floor(nextMatchCount / 2);
      rIdx++;
    }

    return rounds;
  }, [
    tournament.matches,
    sortedParticipants,
    maxPairings,
    fullPairings,
    participantProfileMap,
    labels,
  ]);

  const swissRounds: SwissRound[] = useMemo(() => {
    const matches = tournament.matches || [];
    const slotsCount = Math.min(maxPairings, Math.max(1, fullPairings + 1));

    if (matches.length > 0) {
      const byRound = new Map<number, UITournamentMatch[]>();
      for (const m of matches) {
        const list = byRound.get(m.round_number) || [];
        list.push(m);
        byRound.set(m.round_number, list);
      }
      return Array.from(byRound.entries()).map(([rNum, rMatches]) => ({
        id: `swiss-r-${rNum}`,
        title: `${labels.roundPrefix} ${rNum}`,
        status: rMatches.every((m) => m.status === 'Completed') ? 'completed' : 'active',
        matches: rMatches.map((m, idx) => ({
          id: `${rNum}.${idx + 1}`,
          tableNumber: `T${idx + 1}`,
          status: m.status === 'Completed' ? 'finished' : 'open',
          top: {
            id: m.player1_id,
            name: m.player1_name || labels.tbdLabel,
            score: m.score_player1 !== null ? String(m.score_player1) : null,
            isWinner: m.winner_id !== null && m.winner_id === m.player1_id,
            profile:
              m.player1_profile ||
              (m.player1_id ? participantProfileMap.get(String(m.player1_id)) : null),
          },
          bottom: {
            id: m.player2_id,
            name: m.player2_name || labels.byeLabel,
            score: m.score_player2 !== null ? String(m.score_player2) : null,
            isWinner: m.winner_id !== null && m.winner_id === m.player2_id,
            profile:
              m.player2_profile ||
              (m.player2_id ? participantProfileMap.get(String(m.player2_id)) : null),
          },
        })),
      }));
    }

    const r1Matches = Array.from({ length: slotsCount }, (_, i) => {
      const p1 = sortedParticipants[i * 2] || null;
      const p2 = sortedParticipants[i * 2 + 1] || null;
      return {
        id: `1.${i + 1}`,
        tableNumber: `T${i + 1}`,
        status: 'open' as const,
        top: {
          id: p1 ? p1.user_id : null,
          name: p1 ? p1.display_name : labels.tbdLabel,
          score: null,
          isWinner: false,
          profile: p1 ? participantProfileMap.get(String(p1.user_id)) : null,
        },
        bottom: {
          id: p2 ? p2.user_id : null,
          name: p2 ? p2.display_name : labels.tbdLabel,
          score: null,
          isWinner: false,
          profile: p2 ? participantProfileMap.get(String(p2.user_id)) : null,
        },
      };
    });

    return [
      {
        id: 'swiss-r-1',
        title: `${labels.roundPrefix} 1`,
        status: 'active',
        matches: r1Matches,
      },
      {
        id: 'swiss-r-2',
        title: `${labels.roundPrefix} 2 (${labels.swissPendingSuffix})`,
        status: 'pending',
        matches: [],
      },
      {
        id: 'swiss-r-3',
        title: `${labels.roundPrefix} 3 (${labels.swissPendingSuffix})`,
        status: 'pending',
        matches: [],
      },
    ];
  }, [
    tournament.matches,
    sortedParticipants,
    maxPairings,
    fullPairings,
    participantProfileMap,
    labels,
  ]);

  const formattedDate = Number.isNaN(startDate.getTime())
    ? ''
    : new Intl.DateTimeFormat(locale, {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(startDate);

  return (
    <Stack gap="lg">
      {/* Top Action Bar */}
      <Group justify="space-between" align="center" wrap="wrap" gap="sm">
        <Button
          component={Link}
          href={`/${locale}/tournaments`}
          variant="default"
          size="xs"
          className="gts-btn-ghost"
          leftSection={<IconArrowLeft size={14} />}
        >
          {labels.backToTournaments}
        </Button>

        <Group gap="xs" wrap="wrap">
          {tournament.club && (
            <Button
              component={Link}
              href={`/${locale}/s/${tournament.club.slug}`}
              variant="default"
              size="xs"
              className="gts-feed-store-pill"
              leftSection={
                tournament.club.logo_url ? (
                  <Avatar src={tournament.club.logo_url} alt={tournament.club.name} size={16} radius="sm" />
                ) : (
                  <IconBuildingStore size={14} />
                )
              }
            >
              {tournament.club.name}
            </Button>
          )}
          <ShareButton
            url={`/${locale}/tournaments/${tournament.id}`}
            title={`${tournament.name} · ${tournament.system}`}
            text={`${tournament.name} (${tournament.system}${tournament.format_type ? ` · ${tournament.format_type}` : ''}${tournament.club?.name ? ` @ ${tournament.club.name}` : ''})`}
            label={labels.shareLabel || 'Share'}
            copiedLabel={labels.copiedLabel || 'Copied'}
            mode="button"
            size="xs"
          />
        </Group>
      </Group>

      {/* Main Split: Big Bracket Stage + ELO Players Sidebar */}
      <Box className="gts-tournament-detail-grid">
        <Stack gap="lg" className="gts-tournament-detail-main">
          {/* Header Panel */}
          <Paper p="lg" radius="md" className="gts-panel-header">
            <Stack gap="sm">
              <div className="gts-game-header-bar">
                <Group gap="xs" wrap="wrap">
                  <Badge variant="outline" size="sm" className="brand-logo gts-game-badge">
                    {statusLabel}
                  </Badge>
                  <Badge variant="outline" size="xs" className="brand-logo gts-game-meta-tag">
                    {isKo ? labels.koBracketBadge : labels.swissSystemBadge}
                  </Badge>
                  <Badge
                    variant="outline"
                    size="xs"
                    className="brand-logo gts-status-badge"
                    data-tone={tournament.is_virtual ? 'discord' : 'success'}
                  >
                    {tournament.is_virtual ? labels.venueOnline : labels.venueInPerson}
                  </Badge>
                </Group>

                {formattedDate && (
                  <Group gap={5} wrap="nowrap" className="gts-game-time">
                    <IconClock size={14} />
                    <span>{formattedDate}</span>
                  </Group>
                )}
              </div>

              <Group justify="space-between" align="center" wrap="wrap" gap="md">
                <Stack gap={6}>
                  <Title order={2} className="brand-logo gts-tournament-title">
                    {tournament.name}
                  </Title>

                  <Group gap="xs" wrap="wrap">
                    <Badge variant="outline" size="sm" className="gts-game-meta-tag">
                      {tournament.system}
                    </Badge>
                    <Badge variant="outline" size="sm" className="gts-game-meta-tag">
                      {tournament.format_type}
                    </Badge>
                    <Badge variant="outline" size="sm" className="gts-status-badge">
                      {labels.roundDurationLabel}:{' '}
                      {(tournament.schedule_mode || 'sync').toLowerCase() === 'async'
                        ? `${tournament.round_duration_days ?? 14} ${labels.daysUnit} (${labels.asyncLabel})`
                        : `${tournament.round_duration_hours ?? 3} ${labels.hoursUnit} (${labels.liveLabel})`}
                    </Badge>
                    <Group gap={6} ml={4}>
                      <IconUsers size={16} className="gts-text-accent" />
                      <Text size="sm" fw={600} className="gts-text-secondary">
                        <strong className="gts-text-heading">
                          {tournament.participants_count} / {tournament.max_players}
                        </strong>
                      </Text>
                    </Group>
                  </Group>
                </Stack>

                {isAuthenticated &&
                  isRegistrationOpen &&
                  (isRegistered ? (
                    <Button
                      size="sm"
                      variant="default"
                      className="brand-logo gts-btn-danger"
                      leftSection={<IconLogout size={15} />}
                      onClick={() => onUnregisterClick?.(tournament.id)}
                    >
                      {labels.unregisterCta}
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="default"
                      disabled={isFull}
                      leftSection={<IconLogin size={15} />}
                      className="brand-logo gts-game-cta-join"
                      onClick={() => onRegisterClick?.(tournament.id)}
                    >
                      {isFull ? labels.fullCta : labels.registerCta}
                    </Button>
                  ))}
              </Group>
            </Stack>
          </Paper>

          {/* Big Scaling Bracket / Swiss Graphic Stage */}
          <Paper p="lg" radius="md" className="gts-panel-card gts-tournament-detail-stage">
            <Stack gap="md">
              <Divider
                className="gts-divider"
                label={
                  <Text size="xs" fw={700} className="brand-logo gts-text-accent">
                    {isKo ? labels.bracketSectionTitle : labels.swissSectionTitle}
                  </Text>
                }
                labelPosition="center"
              />

              {isKo ? (
                <TournamentBracketGraphic rounds={koRounds} />
              ) : (
                <SwissTournamentGraphic rounds={swissRounds} />
              )}
            </Stack>
          </Paper>

          {/* Standings Table (when available) */}
          {Array.isArray(tournament.standings) && tournament.standings.length > 0 && (
            <Paper p="lg" radius="md" className="gts-panel-card">
              <Stack gap="md">
                <Group gap="xs">
                  <IconTrophy size={18} className="gts-section-icon" />
                  <Text className="gts-section-heading">{labels.standingsTitle}</Text>
                </Group>
                <TournamentStandingsTable
                  standings={tournament.standings.map((s) => ({
                    name: s.display_name,
                    wins: s.wins,
                    losses: s.losses,
                    draws: s.draws,
                    totalScore: s.vp_for,
                    isDisqualified: s.is_disqualified,
                  }))}
                />
              </Stack>
            </Paper>
          )}
        </Stack>

        {/* Right Sidebar: Participants sorted by Game-System ELO */}
        <Paper p="md" radius="md" className="gts-panel-card gts-tournament-elo-sidebar">
          <Stack gap="sm">
            <Group justify="space-between" align="center" wrap="nowrap">
              <Group gap="xs" wrap="nowrap">
                <IconUsers size={16} className="gts-section-icon" />
                <Text className="gts-section-heading">{labels.playersSidebarTitle}</Text>
              </Group>
              <Badge variant="outline" size="xs" className="gts-game-meta-tag">
                {sortedParticipants.length} / {tournament.max_players}
              </Badge>
            </Group>

            <Badge variant="outline" size="xs" className="gts-status-badge" data-tone="accent">
              {tournament.system} • {labels.eloBadgeSuffix}
            </Badge>

            <Divider className="gts-divider" />

            {sortedParticipants.length === 0 ? (
              <Box className="gts-empty-state">
                <Text size="xs" className="gts-text-muted">
                  {labels.noPlayersYet}
                </Text>
              </Box>
            ) : (
              <Stack gap={6}>
                {sortedParticipants.map((p, idx) => {
                  const elo = typeof p.elo === 'number' ? p.elo : 1500;
                  const initials = (p.display_name || '?').slice(0, 2).toUpperCase();
                  const profileObj = participantProfileMap.get(String(p.user_id));

                  const rowContent = (
                    <Box
                      className="gts-tournament-elo-row"
                      data-disqualified={p.is_disqualified ? 'true' : undefined}
                    >
                      <Group gap="xs" wrap="nowrap" className="gts-grow">
                        <Text size="xs" fw={800} className="gts-tournament-elo-rank">
                          #{idx + 1}
                        </Text>
                        <Avatar
                          src={p.avatar_url || undefined}
                          alt={p.display_name}
                          size={28}
                          radius="sm"
                          className={p.avatar_url ? 'gts-logo-frame' : 'gts-logo-fallback'}
                        >
                          {initials}
                        </Avatar>
                        <Stack gap={0} className="gts-grow">
                          <Text
                            size="sm"
                            fw={600}
                            truncate="end"
                            td={p.is_disqualified ? 'line-through' : undefined}
                            className="gts-text-heading"
                          >
                            {p.display_name}
                          </Text>
                          {p.army_list_name && (
                            <Text size="xs" truncate="end" className="gts-text-muted">
                              {p.army_list_name}
                            </Text>
                          )}
                        </Stack>
                      </Group>

                      <Badge variant="outline" size="xs" className="gts-tournament-elo-badge">
                        {elo} {labels.eloBadgeSuffix}
                      </Badge>
                    </Box>
                  );

                  return profileObj ? (
                    <HoverCard key={String(p.user_id)} width={280} shadow="md" openDelay={220}>
                      <HoverCard.Target>{rowContent}</HoverCard.Target>
                      <HoverCard.Dropdown p={0} className="gts-hovercard-dropdown">
                        <ProfileSmall player={profileObj} />
                      </HoverCard.Dropdown>
                    </HoverCard>
                  ) : (
                    <React.Fragment key={String(p.user_id)}>{rowContent}</React.Fragment>
                  );
                })}
              </Stack>
            )}
          </Stack>
        </Paper>
      </Box>
    </Stack>
  );
}
