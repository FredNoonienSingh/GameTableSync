'use client';

import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { Avatar, Paper, Group, Badge, Text, Divider, Stack, Button } from '@mantine/core';
import {
  IconBuilding,
  IconCards,
  IconChevronDown,
  IconClock,
  IconDeviceDesktop,
  IconMapPin,
  IconSwords,
  IconUsers,
  IconLogin,
  IconLogout,
} from '@tabler/icons-react';
import { useTranslations, useLocale } from 'next-intl';
import {
  type UITournamentParticipant,
  type UITournamentMatch,
} from './TournamentMatchupGraphic';
import {
  TournamentBracketGraphic,
  type BracketRound,
} from '../animations/TournamentBracketGraphic';
import {
  SwissTournamentGraphic,
  type SwissRound,
} from '../animations/SwissTournamentGraphic';

export interface UITournament {
  id: number | string;
  name: string;
  club_id?: string | null;
  club?: {
    id: string;
    name: string;
    slug: string;
    logo_url?: string | null;
    city?: string | null;
    latitude?: number | null;
    longitude?: number | null;
  } | null;
  system: string;
  category?: 'tabletop' | 'tcg' | string;
  format_type: string;
  pairing_system?: 'swiss' | 'ko' | string;
  schedule_mode?: 'sync' | 'async' | string;
  is_virtual?: boolean;
  status: 'Registration' | 'In Progress' | 'Completed' | string;
  start_date: string;
  created_at?: string | null;
  max_players: number;
  participants_count: number;
  round_duration_days?: number;
  round_duration_hours?: number;
  participants?: UITournamentParticipant[];
  matches?: UITournamentMatch[];
  standings?: Array<{
    user_id: string | number;
    display_name: string;
    wins: number;
    draws: number;
    losses: number;
    tournament_points: number;
    buchholz: number;
    vp_for: number;
    vp_against: number;
    vp_diff: number;
    elo: number;
    is_disqualified?: boolean;
  }>;
}

export interface TournamentCardProps {
  tournament: UITournament;
  isAuthenticated?: boolean;
  isRegistered?: boolean;
  distanceKm?: number | null;
  expandable?: boolean;
  defaultExpanded?: boolean;
  onRegisterClick?: (tournamentId: number | string) => void;
  onUnregisterClick?: (tournamentId: number | string) => void;
  onViewDetails?: (tournamentId: number | string) => void;
  onInspectArmyList?: (armyListId: number) => void;
}

export function TournamentCard({
  tournament,
  isAuthenticated = false,
  isRegistered = false,
  distanceKm,
  expandable = true,
  defaultExpanded = false,
  onRegisterClick,
  onUnregisterClick,
  onViewDetails,
}: TournamentCardProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  useEffect(() => {
    setExpanded(defaultExpanded);
  }, [defaultExpanded]);

  const isExpanded = expandable ? expanded : true;
  const toggleExpanded = () => {
    if (!expandable) return;
    setExpanded((prev) => !prev);
  };
  const handleHeaderKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggleExpanded();
    }
  };
  const t = useTranslations();
  const locale = useLocale();
  const tr = (key: string, fallback: string) =>
    t.has(key as any) ? t(key as any) : fallback;

  const startDate = new Date(tournament.start_date);
  const isRegistrationOpen = tournament.status === 'Registration';
  const isFull = tournament.participants_count >= tournament.max_players;
  const isKo = (tournament.pairing_system || 'swiss').toLowerCase() === 'ko';

  const roundPrefix = tr('Tournaments.detail.roundPrefix', 'RUNDE');
  const roundSemifinals = tr('Tournaments.detail.roundSemifinals', 'HALBFINALE');
  const roundFinals = tr('Tournaments.detail.roundFinals', 'FINALE');
  const swissPendingSuffix = tr('Tournaments.detail.swissPendingSuffix', 'SWISS');
  const tbdLabel = tr('Tournaments.detail.tbdLabel', 'TBD');
  const byeLabel = tr('Tournaments.detail.byeLabel', 'BYE');

  const statusLabel =
    tournament.status === 'Registration'
      ? tr('Tournament.statusRegistration', tr('Tournaments.detail.statusRegistration', 'ANMELDUNG LÄUFT'))
      : tournament.status === 'In Progress'
        ? tr('Tournament.statusInProgress', tr('Tournaments.detail.statusInProgress', 'LÄUFT AKTUELL'))
        : tr('Tournament.statusCompleted', tr('Tournaments.detail.statusCompleted', 'BEENDET'));

  const participantProfileMap = useMemo(() => {
    const map = new Map<string, any>();
    for (const p of tournament.participants || []) {
      const profileObj = p.profile || {
        DisplayName: p.display_name,
        Avatar: p.avatar_url || undefined,
        city_or_zip: p.city_or_zip,
        bio: p.bio,
        discord_account: p.discord_account,
      };
      map.set(String(p.user_id), profileObj);
    }
    return map;
  }, [tournament.participants]);

  // Build KO Bracket Rounds for TournamentBracketGraphic (scales as fullPairings + 1 up to max_players)
  const koRounds: BracketRound[] = useMemo(() => {
    const matches = tournament.matches || [];
    const parts = tournament.participants || [];
    const maxPairings = Math.max(1, Math.ceil((Number(tournament.max_players) || 8) / 2));
    const fullPairings = Math.floor(parts.length / 2);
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
        title: `${roundPrefix} ${rNum}`,
        matches: rMatches.map((m, idx) => ({
          id: `${rNum}.${idx + 1}`,
          status: m.status === 'Completed' ? 'finished' : 'open',
          top: {
            id: m.player1_id,
            name: m.player1_name || tbdLabel,
            score: m.score_player1 !== null ? String(m.score_player1) : null,
            isWinner: m.winner_id !== null && m.winner_id === m.player1_id,
            profile:
              m.player1_profile ||
              (m.player1_id ? participantProfileMap.get(String(m.player1_id)) : null),
          },
          bottom: {
            id: m.player2_id,
            name: m.player2_name || tbdLabel,
            score: m.score_player2 !== null ? String(m.score_player2) : null,
            isWinner: m.winner_id !== null && m.winner_id === m.player2_id,
            profile:
              m.player2_profile ||
              (m.player2_id ? participantProfileMap.get(String(m.player2_id)) : null),
          },
        })),
      }));
    }

    // Pre-seeded bracket during Registration so the KO animation is always visible
    const round1Matches = Array.from({ length: totalFirstRoundMatches }, (_, i) => {
      const p1 = parts[i * 2] || null;
      const p2 = parts[i * 2 + 1] || null;
      return {
        id: `1.${i + 1}`,
        status: 'open' as const,
        top: {
          id: p1 ? p1.user_id : null,
          name: p1 ? p1.display_name : 'TBD',
          score: null,
          isWinner: false,
          profile: p1 ? participantProfileMap.get(String(p1.user_id)) : null,
        },
        bottom: {
          id: p2 ? p2.user_id : null,
          name: p2 ? p2.display_name : 'TBD',
          score: null,
          isWinner: false,
          profile: p2 ? participantProfileMap.get(String(p2.user_id)) : null,
        },
      };
    });

    const rounds: BracketRound[] = [
      {
        id: 'ko-r-1',
        title: totalFirstRoundMatches === 2 ? roundSemifinals : `${roundPrefix} 1`,
        matches: round1Matches,
      },
    ];

    let nextMatchCount = Math.floor(totalFirstRoundMatches / 2);
    let rIdx = 2;
    while (nextMatchCount >= 1) {
      const roundTitle =
        nextMatchCount === 1
          ? roundFinals
          : nextMatchCount === 2
            ? roundSemifinals
            : `${roundPrefix} ${rIdx}`;
      rounds.push({
        id: `ko-r-${rIdx}`,
        title: roundTitle,
        matches: Array.from({ length: nextMatchCount }, (_, i) => ({
          id: `${rIdx}.${i + 1}`,
          status: 'open' as const,
          top: { id: null, name: tbdLabel, score: null, isWinner: false },
          bottom: { id: null, name: tbdLabel, score: null, isWinner: false },
        })),
      });
      nextMatchCount = Math.floor(nextMatchCount / 2);
      rIdx++;
    }

    return rounds;
  }, [
    tournament.matches,
    tournament.participants,
    tournament.max_players,
    participantProfileMap,
    roundPrefix,
    roundSemifinals,
    roundFinals,
    tbdLabel,
  ]);

  // Build Swiss Rounds for SwissTournamentGraphic (scales as fullPairings + 1 up to max_players)
  const swissRounds: SwissRound[] = useMemo(() => {
    const matches = tournament.matches || [];
    const parts = tournament.participants || [];
    const maxPairings = Math.max(1, Math.ceil((Number(tournament.max_players) || 8) / 2));
    const fullPairings = Math.floor(parts.length / 2);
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
        title: `${roundPrefix} ${rNum}`,
        status: rMatches.every((m) => m.status === 'Completed') ? 'completed' : 'active',
        matches: rMatches.map((m, idx) => ({
          id: `${rNum}.${idx + 1}`,
          tableNumber: `T${idx + 1}`,
          status: m.status === 'Completed' ? 'finished' : 'open',
          top: {
            id: m.player1_id,
            name: m.player1_name || tbdLabel,
            score: m.score_player1 !== null ? String(m.score_player1) : null,
            isWinner: m.winner_id !== null && m.winner_id === m.player1_id,
            profile:
              m.player1_profile ||
              (m.player1_id ? participantProfileMap.get(String(m.player1_id)) : null),
          },
          bottom: {
            id: m.player2_id,
            name: m.player2_name || byeLabel,
            score: m.score_player2 !== null ? String(m.score_player2) : null,
            isWinner: m.winner_id !== null && m.winner_id === m.player2_id,
            profile:
              m.player2_profile ||
              (m.player2_id ? participantProfileMap.get(String(m.player2_id)) : null),
          },
        })),
      }));
    }

    // Pre-seeded Swiss Round 1 + upcoming Swiss columns during Registration
    const r1Matches = Array.from({ length: slotsCount }, (_, i) => {
      const p1 = parts[i * 2] || null;
      const p2 = parts[i * 2 + 1] || null;
      return {
        id: `1.${i + 1}`,
        tableNumber: `T${i + 1}`,
        status: 'open' as const,
        top: {
          id: p1 ? p1.user_id : null,
          name: p1 ? p1.display_name : 'TBD',
          score: null,
          isWinner: false,
          profile: p1 ? participantProfileMap.get(String(p1.user_id)) : null,
        },
        bottom: {
          id: p2 ? p2.user_id : null,
          name: p2 ? p2.display_name : 'TBD',
          score: null,
          isWinner: false,
          profile: p2 ? participantProfileMap.get(String(p2.user_id)) : null,
        },
      };
    });

    return [
      {
        id: 'swiss-r-1',
        title: `${roundPrefix} 1`,
        status: 'active',
        matches: r1Matches,
      },
      {
        id: 'swiss-r-2',
        title: `${roundPrefix} 2 (${swissPendingSuffix})`,
        status: 'pending',
        matches: [],
      },
      {
        id: 'swiss-r-3',
        title: `${roundPrefix} 3 (${swissPendingSuffix})`,
        status: 'pending',
        matches: [],
      },
    ];
  }, [
    tournament.matches,
    tournament.participants,
    tournament.max_players,
    participantProfileMap,
    roundPrefix,
    swissPendingSuffix,
    tbdLabel,
    byeLabel,
  ]);

  const isTcg =
    tournament.category === 'tcg' ||
    /magic|mtg|yu-gi-oh|pokémon|pokemon|lorcana|one piece|flesh and blood|star wars: unlimited/i.test(
      tournament.system || ''
    );
  const venueLabel = tournament.is_virtual
    ? tournament.club?.name
      ? `${tournament.club.name} (${tr('Tournaments.detail.venueOnline', 'ONLINE / REMOTE')})`
      : tr('Tournaments.detail.venueOnline', 'ONLINE / REMOTE')
    : tournament.club?.name || tr('Tournaments.detail.venueInPerson', 'VOR ORT (IN-PERSON)');
  const distanceLabel =
    typeof distanceKm === 'number' && Number.isFinite(distanceKm)
      ? distanceKm < 1
        ? '< 1 km'
        : `${distanceKm.toFixed(1)} km`
      : null;

  return (
    <Paper
      radius="md"
      className="gts-game-row gts-tournament-card"
      data-category={isTcg ? 'tcg' : 'wargaming'}
      data-status={tournament.status}
      data-expandable={expandable ? 'true' : undefined}
      data-expanded={isExpanded ? 'true' : undefined}
    >
      {/* Clickable Collapsible Header Row */}
      <div
        role={expandable ? 'button' : undefined}
        tabIndex={expandable ? 0 : undefined}
        aria-expanded={expandable ? isExpanded : undefined}
        className="gts-game-row-header"
        onClick={toggleExpanded}
        onKeyDown={handleHeaderKeyDown}
      >
        {/* Col 1: Category Symbol + Tournament Name + System & Status */}
        <Group gap="sm" wrap="nowrap" className="gts-game-row-system-col">
          <span className="gts-game-category-icon">
            {isTcg ? <IconCards size={18} /> : <IconSwords size={18} />}
          </span>
          <Stack gap={2} className="gts-grow">
            <Text className="brand-logo gts-game-row-system" title={tournament.name}>
              {tournament.name}
            </Text>
            <Group gap={6} wrap="wrap">
              <Badge variant="outline" size="xs" className="gts-game-meta-tag">
                {tournament.system}
              </Badge>
              <Badge variant="outline" size="xs" className="brand-logo gts-game-badge">
                {statusLabel}
              </Badge>
            </Group>
          </Stack>
        </Group>

        {/* Col 2: Store/Club Logo + Venue + City + Distance + Player Count */}
        <Group gap="xs" wrap="nowrap" className="gts-game-row-venue-col">
          <Avatar
            src={!tournament.is_virtual && tournament.club?.logo_url ? tournament.club.logo_url : null}
            alt={venueLabel}
            size={34}
            radius="sm"
            className="gts-game-club-logo"
          >
            {tournament.is_virtual ? <IconDeviceDesktop size={16} /> : <IconBuilding size={16} />}
          </Avatar>
          <Stack gap={1} className="gts-grow">
            <Group gap={6} wrap="nowrap">
              <span className="gts-game-venue-name" title={venueLabel}>
                {venueLabel}
              </span>
              {distanceLabel && (
                <Badge size="xs" variant="outline" className="gts-game-distance-pill">
                  {distanceLabel}
                </Badge>
              )}
            </Group>
            <Group gap={8} wrap="nowrap">
              {!tournament.is_virtual && tournament.club?.city && (
                <Group gap={3} wrap="nowrap">
                  <IconMapPin size={11} className="gts-text-muted" />
                  <Text size="xs" className="gts-text-muted">
                    {tournament.club.city}
                  </Text>
                </Group>
              )}
              <Group gap={4} wrap="nowrap">
                <IconUsers size={12} className="gts-text-accent" />
                <Text size="xs" fw={700} className="gts-text-heading">
                  {tournament.participants_count} / {tournament.max_players}
                </Text>
              </Group>
            </Group>
          </Stack>
        </Group>

        {/* Col 3: Date & Time */}
        <Group gap={5} wrap="nowrap" className="gts-game-time gts-game-row-time-col">
          <IconClock size={14} />
          <span suppressHydrationWarning>
            {startDate.toLocaleDateString(
              locale === 'de' ? 'de-DE' : locale === 'fr' ? 'fr-FR' : locale === 'pl' ? 'pl-PL' : 'en-GB',
              {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
              }
            )}{' '}
            ·{' '}
            {startDate.toLocaleTimeString(
              locale === 'de' ? 'de-DE' : locale === 'fr' ? 'fr-FR' : locale === 'pl' ? 'pl-PL' : 'en-GB',
              {
                hour: '2-digit',
                minute: '2-digit',
              }
            )}
          </span>
        </Group>

        {/* Col 4: Expand Chevron */}
        {expandable && (
          <IconChevronDown
            size={18}
            className="gts-game-expand-chevron gts-game-row-chevron"
            data-expanded={isExpanded ? 'true' : undefined}
          />
        )}
      </div>

      {/* Expanded Full Body */}
      {isExpanded && (
        <div className="gts-game-row-details">
          <Stack gap="sm">
            <Group justify="space-between" align="center" wrap="wrap" gap="sm">
              <Group gap="xs" wrap="wrap">
                <Badge variant="outline" size="xs" className="brand-logo gts-game-meta-tag">
                  {isKo
                    ? tr('Tournaments.detail.koBracketBadge', 'KO BRACKET')
                    : tr('Tournaments.detail.swissSystemBadge', 'SWISS SYSTEM')}
                </Badge>
                <Badge variant="outline" size="xs" className="gts-game-meta-tag">
                  {tournament.format_type}
                </Badge>
                <Badge
                  variant="outline"
                  size="xs"
                  className="brand-logo gts-status-badge"
                  data-tone={tournament.is_virtual ? 'discord' : 'success'}
                >
                  {tournament.is_virtual
                    ? tr('Tournaments.detail.venueOnline', 'ONLINE / REMOTE')
                    : tr('Tournaments.detail.venueInPerson', 'VOR ORT (IN-PERSON)')}
                </Badge>
                <Badge variant="outline" size="xs" className="gts-status-badge">
                  ⏳ {tr('Tournament.roundDuration', tr('Tournaments.detail.roundDurationLabel', 'Rundendauer'))}:{' '}
                  {(tournament.schedule_mode || 'sync').toLowerCase() === 'async'
                    ? `${tournament.round_duration_days ?? 14} ${tr('Tournament.days', tr('Tournaments.detail.daysUnit', 'Tage'))} (${tr('Tournaments.detail.asyncLabel', 'Async')})`
                    : `${tournament.round_duration_hours ?? 3} ${tr('Tournaments.detail.hoursUnit', 'Std.')} (${tr('Tournaments.detail.liveLabel', 'Live')})`}
                </Badge>
              </Group>

              <Group gap="xs" wrap="wrap">
                {onViewDetails && (
                  <Button
                    size="xs"
                    variant="default"
                    className="brand-logo gts-tournament-secondary-btn"
                    onClick={() => onViewDetails(tournament.id)}
                  >
                    {tr('Tournament.viewDetails', 'RANGLISTE & DETAILS')}
                  </Button>
                )}

                {isAuthenticated &&
                  isRegistrationOpen &&
                  (isRegistered ? (
                    <Button
                      size="xs"
                      variant="default"
                      className="brand-logo gts-btn-danger"
                      leftSection={<IconLogout size={14} />}
                      onClick={() => onUnregisterClick?.(tournament.id)}
                    >
                      {tr('Tournament.unregister', 'ABMELDEN')}
                    </Button>
                  ) : (
                    <Button
                      size="xs"
                      variant="default"
                      disabled={isFull}
                      leftSection={<IconLogin size={14} />}
                      className="brand-logo gts-game-cta-join"
                      onClick={() => onRegisterClick?.(tournament.id)}
                    >
                      {isFull
                        ? tr('Tournament.full', 'VOLL')
                        : tr('Tournament.register', 'FÜR TURNIER ANMELDEN')}
                    </Button>
                  ))}
              </Group>
            </Group>

            <Divider
              className="gts-divider"
              my={4}
              label={
                <Text size="10px" fw={700} className="brand-logo gts-text-muted">
                  {isKo ? 'KO TOURNAMENT BRACKET' : 'SWISS ROUND TRACKER'}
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
        </div>
      )}
    </Paper>
  );
}
