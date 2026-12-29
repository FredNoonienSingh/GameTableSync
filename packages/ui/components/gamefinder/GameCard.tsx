'use client';

import { useState, type KeyboardEvent, type MouseEvent } from 'react';
import {
  Paper,
  Group,
  Badge,
  Text,
  Stack,
  Button,
  Box,
  Avatar,
} from '@mantine/core';
import { useLocale, useTranslations } from 'next-intl';
import {
  IconClock,
  IconShield,
  IconSwords,
  IconCards,
  IconTrash,
  IconDoorExit,
  IconDeviceDesktop,
  IconBuilding,
  IconLock,
  IconMapPin,
  IconChevronDown,
} from '@tabler/icons-react';
import { ShareButton } from '../shared/ShareButton';

export interface UIPlayer {
  user_id: number | string;
  display_name: string;
  army?: string | null;
  army_list_id?: number | string | null;
  army_list_name?: string | null;
  team?: string | null;
}

export interface UIGameRestriction {
  restriction_id: string;
  key: string;
  label: string;
  label_en?: string;
  label_de?: string;
  field_type: 'boolean' | 'select' | 'number' | 'text' | string;
  value: string;
  display_value: string;
  display_value_en?: string;
  display_value_de?: string;
}

export interface UIGame {
  id: number | string;
  status: string;
  start_time: string;
  created_at?: string | null;
  created_by_id: number | string;
  is_virtual: boolean;
  is_approved: boolean;
  format_type: string;
  system: string;
  category?: string;
  uses_points?: boolean;
  points?: number | null;
  restrictions?: UIGameRestriction[];
  club_id?: string | null;
  club_name?: string | null;
  club_slug?: string | null;
  club_logo_url?: string | null;
  club_city?: string | null;
  club_latitude?: number | null;
  club_longitude?: number | null;
  is_club_only?: boolean;
  location_type?: 'virtual' | 'store' | 'club';
  is_open_list?: boolean;
  description?: string | null;
  players: UIPlayer[];
}

export interface GameCardProps {
  game: UIGame;
  currentUserId?: number | string | null;
  isAuthenticated?: boolean;
  distanceKm?: number | null;
  variant?: 'card' | 'row';
  expandable?: boolean;
  defaultExpanded?: boolean;
  onJoinClick?: (gameId: number | string) => void;
  onLeaveClick?: (gameId: number | string) => void;
  onDeleteClick?: (gameId: number | string) => void;
}

function formatRelativeAge(isoDate: string | null | undefined, locale: string): string | null {
  if (!isoDate) return null;
  const ts = new Date(isoDate).getTime();
  if (Number.isNaN(ts)) return null;
  const diffSec = Math.round((ts - Date.now()) / 1000);
  if (Math.abs(diffSec) > 365 * 86400) return null;
  try {
    const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto', style: 'short' });
    const abs = Math.abs(diffSec);
    if (abs < 60) return rtf.format(0, 'minute');
    if (abs < 3600) return rtf.format(Math.round(diffSec / 60), 'minute');
    if (abs < 86400) return rtf.format(Math.round(diffSec / 3600), 'hour');
    return rtf.format(Math.round(diffSec / 86400), 'day');
  } catch {
    return null;
  }
}

function resolveCategory(game: UIGame): 'wargaming' | 'tcg' {
  const c = (game.category || '').toLowerCase();
  if (c === 'tcg') return 'tcg';
  if (c === 'wargaming') return 'wargaming';
  const s = (game.system || '').toLowerCase();
  if (
    s.includes('magic') ||
    s.includes('mtg') ||
    s.includes('yu-gi-oh') ||
    s.includes('pokémon') ||
    s.includes('pokemon') ||
    s.includes('lorcana') ||
    s.includes('one piece') ||
    s.includes('flesh and blood') ||
    s.includes('star wars: unlimited')
  ) {
    return 'tcg';
  }
  return 'wargaming';
}

export function GameCard({
  game,
  currentUserId,
  isAuthenticated,
  distanceKm,
  variant = 'card',
  expandable = true,
  defaultExpanded = false,
  onJoinClick,
  onLeaveClick,
  onDeleteClick,
}: GameCardProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const intl = useTranslations();
  const locale = useLocale();
  const localeKey = (locale === 'de' || locale === 'fr' || locale === 'pl' ? locale : 'en') as
    | 'de'
    | 'en'
    | 'fr'
    | 'pl';
  const dateLocale =
    localeKey === 'de'
      ? 'de-DE'
      : localeKey === 'fr'
        ? 'fr-FR'
        : localeKey === 'pl'
          ? 'pl-PL'
          : 'en-GB';

  const t = (key: string, values?: Record<string, any>) => {
    const fullKey = `Games.${key}`;
    if (intl.has(fullKey as any)) {
      return intl(fullKey as any, values);
    }
    const pts = values?.points ?? 0;
    const fallbacksByLocale: Record<'de' | 'en' | 'fr' | 'pl', Record<string, string>> = {
      de: {
        'card.statusPending': 'AUSSTEHEND',
        'card.statusMatched': 'GEMATCHT',
        'card.statusChallenge': 'HERAUSFORDERUNG',
        'card.team1': 'TEAM 1',
        'card.team2': 'TEAM 2',
        'card.vs': 'VS',
        'card.openSlot': 'OFFENER SLOT',
        'card.acceptChallenge': 'HERAUSFORDERUNG ANNEHMEN',
        'card.leaveMatch': 'MATCH VERLASSEN',
        'card.deleteChallenge': 'HERAUSFORDERUNG LÖSCHEN',
        'card.unknownArmy': 'Unbekannt',
        'badges.publicVirtual': 'Online',
        'badges.publicStore': 'Store',
        'badges.membersOnlyClub': 'Club',
        pointsBadge: `${pts} PKT`,
      },
      en: {
        'card.statusPending': 'PENDING',
        'card.statusMatched': 'MATCHED',
        'card.statusChallenge': 'CHALLENGE',
        'card.team1': 'TEAM 1',
        'card.team2': 'TEAM 2',
        'card.vs': 'VS',
        'card.openSlot': 'OPEN SLOT',
        'card.acceptChallenge': 'ACCEPT CHALLENGE',
        'card.leaveMatch': 'LEAVE MATCH',
        'card.deleteChallenge': 'DELETE CHALLENGE',
        'card.unknownArmy': 'Unknown',
        'badges.publicVirtual': 'Online',
        'badges.publicStore': 'Store',
        'badges.membersOnlyClub': 'Club',
        pointsBadge: `${pts} PTS`,
      },
      fr: {
        'card.statusPending': 'EN ATTENTE',
        'card.statusMatched': 'APPARIÉ',
        'card.statusChallenge': 'DÉFI',
        'card.team1': 'ÉQUIPE 1',
        'card.team2': 'ÉQUIPE 2',
        'card.vs': 'VS',
        'card.openSlot': 'PLACE LIBRE',
        'card.acceptChallenge': 'ACCEPTER LE DÉFI',
        'card.leaveMatch': 'QUITTER LE MATCH',
        'card.deleteChallenge': 'SUPPRIMER LE DÉFI',
        'card.unknownArmy': 'Inconnu',
        'badges.publicVirtual': 'En ligne',
        'badges.publicStore': 'Boutique',
        'badges.membersOnlyClub': 'Club',
        pointsBadge: `${pts} PTS`,
      },
      pl: {
        'card.statusPending': 'OCZEKUJĄCE',
        'card.statusMatched': 'DOPASOWANE',
        'card.statusChallenge': 'WYZWANIE',
        'card.team1': 'DRUŻYNA 1',
        'card.team2': 'DRUŻYNA 2',
        'card.vs': 'VS',
        'card.openSlot': 'WOLNE MIEJSCE',
        'card.acceptChallenge': 'PRZYJMIJ WYZWANIE',
        'card.leaveMatch': 'OPUŚĆ MECZ',
        'card.deleteChallenge': 'USUŃ WYZWANIE',
        'card.unknownArmy': 'Nieznana',
        'badges.publicVirtual': 'Online',
        'badges.publicStore': 'Sklep',
        'badges.membersOnlyClub': 'Klub',
        pointsBadge: `${pts} PKT`,
      },
    };
    return fallbacksByLocale[localeKey][key] || key;
  };

  const isExpanded = expandable ? expanded : true;
  const isMatched = game.status === 'Matched' || game.status === 'Locked';
  const gameCategory = resolveCategory(game);
  const gameDate = new Date(game.start_time);
  const ageLabel = formatRelativeAge(game.created_at, locale);
  const isCreator =
    currentUserId !== null &&
    currentUserId !== undefined &&
    String(currentUserId) === String(game.created_by_id);
  const userIsInGame = Boolean(
    currentUserId &&
      game.players.some((p) => String(p.user_id) === String(currentUserId))
  );
  const isVirtual = game.is_virtual;
  const isApproved = game.is_approved;
  const isClubOnly = Boolean(game.is_club_only || game.location_type === 'club');
  const showPoints =
    game.uses_points !== false && typeof game.points === 'number' && game.points > 0;

  const toggleExpanded = () => {
    if (!expandable) return;
    setExpanded((prev) => !prev);
  };

  const handleSummaryKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggleExpanded();
    }
  };

  const stopAnd = (fn: () => void) => (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    fn();
  };

  const shareLabels = {
    de: { share: 'Teilen', copied: 'Link kopiert' },
    en: { share: 'Share', copied: 'Link copied' },
    fr: { share: 'Partager', copied: 'Lien copié' },
    pl: { share: 'Udostępnij', copied: 'Skopiowano link' },
  }[localeKey];
  const gameShareUrl = `/${locale}/games/match/${game.id}`;
  const gameShareTitle = `${game.system}${game.format_type ? ` (${game.format_type})` : ''}${showPoints ? ` · ${game.points} Pkt` : ''}`;
  const gameSharePlace = isVirtual ? t('badges.publicVirtual') : game.club_name || '';
  const gameShareText = `${gameShareTitle}${gameSharePlace ? ` @ ${gameSharePlace}` : ''}`;

  // Deduplicate restrictions by normalized key & label
  const uniqueRestrictions = (() => {
    const seen = new Set<string>();
    const out: { id: string; label: string; value: string }[] = [];
    for (const r of game.restrictions || []) {
      const rLabel = (localeKey === 'de' ? r.label_de || r.label : r.label_en || r.label).trim();
      const rVal = (
        localeKey === 'de' ? r.display_value_de || r.display_value : r.display_value_en || r.display_value
      ).trim();
      const normKey = (r.key || rLabel).toLowerCase();
      const normLabel = rLabel.toLowerCase();
      if (seen.has(normKey) || seen.has(normLabel)) continue;
      seen.add(normKey);
      seen.add(normLabel);
      out.push({ id: r.restriction_id || r.key || rLabel, label: rLabel, value: rVal });
    }
    return out;
  })();

  // --- TEAM SPLIT (1v1 & 2v2) ---
  const is2v2 = game.format_type === '2v2';
  const maxPerSide = is2v2 ? 2 : 1;

  let team1Players: UIPlayer[] = [];
  let team2Players: UIPlayer[] = [];

  if (is2v2) {
    team1Players = game.players.filter((p) => p.team === 'Team 1');
    team2Players = game.players.filter((p) => p.team === 'Team 2');
    const unassigned = game.players.filter(
      (p) => p.team !== 'Team 1' && p.team !== 'Team 2'
    );
    unassigned.forEach((p) => {
      if (team1Players.length < 2) team1Players.push(p);
      else team2Players.push(p);
    });
  } else {
    if (game.players.length > 0) team1Players.push(game.players[0]);
    if (game.players.length > 1) team2Players.push(game.players[1]);
  }

  const team1EmptyCount = Math.max(0, maxPerSide - team1Players.length);
  const team2EmptyCount = Math.max(0, maxPerSide - team2Players.length);
  const totalOpenSlots = team1EmptyCount + team2EmptyCount;

  const formattedDate = gameDate.toLocaleDateString(dateLocale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const formattedTime = gameDate.toLocaleTimeString(dateLocale, {
    hour: '2-digit',
    minute: '2-digit',
  });
  const distanceLabel =
    typeof distanceKm === 'number' && Number.isFinite(distanceKm)
      ? distanceKm < 1
        ? '< 1 km'
        : `${distanceKm.toFixed(1)} km`
      : null;

  const venueName = isVirtual
    ? t('badges.publicVirtual')
    : game.club_name ||
      (isClubOnly ? t('badges.membersOnlyClub') : t('badges.publicStore'));

  const categoryIcon =
    gameCategory === 'tcg' ? <IconCards size={18} /> : <IconSwords size={18} />;

  const clubLogoAvatar = (
    <Avatar
      src={!isVirtual && game.club_logo_url ? game.club_logo_url : null}
      alt={venueName}
      size={34}
      radius="sm"
      className="gts-game-club-logo"
    >
      {isVirtual ? (
        <IconDeviceDesktop size={16} />
      ) : isClubOnly ? (
        <IconLock size={16} />
      ) : (
        <IconBuilding size={16} />
      )}
    </Avatar>
  );

  const renderPlayerSlot = (p: UIPlayer, alignRight = false) => {
    const isMe =
      currentUserId !== null &&
      currentUserId !== undefined &&
      String(p.user_id) === String(currentUserId);
    const armyLabel = p.army || t('card.unknownArmy');
    return (
      <div key={String(p.user_id)} className="gts-game-player-slot">
        <div className={alignRight ? 'gts-game-player-row-right' : 'gts-game-player-row'}>
          <IconShield
            size={15}
            className={isMe ? 'gts-game-player-icon-me' : 'gts-game-player-icon'}
          />
          <span className="gts-game-player-name" title={p.display_name}>
            {p.display_name}
          </span>
        </div>
        <Text
          c={isMe ? 'brandCyan.4' : 'gray.4'}
          size="xs"
          fw={600}
          ta={alignRight ? 'right' : 'left'}
          className={alignRight ? 'gts-game-army-right' : 'gts-game-army-left'}
          title={armyLabel}
        >
          {armyLabel}
        </Text>
      </div>
    );
  };

  const renderEmptySlot = (idx: number, alignRight = false) => (
    <Text
      key={`empty-${idx}`}
      size="xs"
      ta={alignRight ? 'right' : 'left'}
      className="gts-game-empty-slot"
    >
      {t('card.openSlot')}
    </Text>
  );

  // =========================================================================
  // EXPANDABLE LIST ROW (PRE-EXPANDED: SYMBOL + SYSTEM + LOGO/PLACE + TIME)
  // =========================================================================
  if (variant === 'row') {
    return (
      <Paper
        radius="md"
        className="gts-game-row"
        data-category={gameCategory}
        data-expandable={expandable ? 'true' : undefined}
        data-expanded={isExpanded ? 'true' : undefined}
        data-matched={isMatched ? 'true' : undefined}
        data-pending={!isApproved ? 'true' : undefined}
      >
        {/* Clickable Collapsed Row Summary */}
        <div
          role={expandable ? 'button' : undefined}
          tabIndex={expandable ? 0 : undefined}
          aria-expanded={expandable ? isExpanded : undefined}
          className="gts-game-row-header"
          onClick={toggleExpanded}
          onKeyDown={handleSummaryKeyDown}
        >
          {/* Col 1: Category Symbol + Game System */}
          <Group gap="sm" wrap="nowrap" className="gts-game-row-system-col">
            <span
              className="gts-game-category-icon"
              title={gameCategory === 'tcg' ? 'TCG' : 'Wargaming'}
            >
              {categoryIcon}
            </span>
            <Text className="brand-logo gts-game-row-system" title={game.system}>
              {game.system}
            </Text>
          </Group>

          {/* Col 2: Store/Club Logo + Place + Distance */}
          <Group gap="xs" wrap="nowrap" className="gts-game-row-venue-col">
            {clubLogoAvatar}
            <Stack gap={1} className="gts-grow">
              <Group gap={6} wrap="nowrap">
                <span className="gts-game-venue-name" title={venueName}>
                  {venueName}
                </span>
                {distanceLabel && (
                  <Badge size="xs" variant="outline" className="gts-game-distance-pill">
                    {distanceLabel}
                  </Badge>
                )}
              </Group>
              {!isVirtual && game.club_city && (
                <Group gap={3} wrap="nowrap">
                  <IconMapPin size={11} className="gts-text-muted" />
                  <Text size="xs" className="gts-text-muted">
                    {game.club_city}
                  </Text>
                </Group>
              )}
            </Stack>
          </Group>

          {/* Col 3: Date & Time */}
          <Group gap={5} wrap="nowrap" className="gts-game-time gts-game-row-time-col">
            <IconClock size={14} />
            <span suppressHydrationWarning>
              {formattedDate} · {formattedTime}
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

        {/* Expanded Row Details */}
        {isExpanded && (
          <div className="gts-game-row-details">
            <Stack gap="sm">
              {/* Format, Points, Posted Age & Deduplicated Rules */}
              <Group gap={8} wrap="wrap" align="center">
                <Badge variant="outline" size="xs" className="brand-logo gts-game-badge">
                  {!isApproved
                    ? t('card.statusPending')
                    : isMatched
                      ? t('card.statusMatched')
                      : game.format_type || t('card.statusChallenge')}
                </Badge>
                {showPoints && (
                  <Badge size="xs" variant="outline" className="gts-game-meta-tag">
                    {t('pointsBadge', { points: game.points ?? 0 })}
                  </Badge>
                )}
                {uniqueRestrictions.map((r) => (
                  <span key={r.id} className="gts-game-rule-chip">
                    {r.label}: {r.value}
                  </span>
                ))}
                {ageLabel && (
                  <Text size="xs" className="gts-text-muted">
                    · {ageLabel}
                  </Text>
                )}
              </Group>

              {game.description && (
                <Text size="xs" className="gts-text-secondary">
                  {game.description}
                </Text>
              )}

              {/* Matchup Arena + Action CTA side-by-side on desktop */}
              <div className="gts-game-row-details-grid">
                <Box p="sm" className="gts-game-arena-box">
                  <div className="gts-game-team-col">
                    <Text fw={700} className="brand-logo gts-game-team-header">
                      {t('card.team1')}
                    </Text>
                    {team1Players.map((p) => renderPlayerSlot(p, false))}
                    {Array.from({ length: team1EmptyCount }).map((_, i) =>
                      renderEmptySlot(i, false)
                    )}
                  </div>

                  <div className="gts-game-vs-col">
                    <IconSwords size={20} className="gts-game-vs-icon" />
                    <Text className="brand-logo gts-game-vs-text">{t('card.vs')}</Text>
                  </div>

                  <div className="gts-game-team-col-right">
                    <Text fw={700} className="brand-logo gts-game-team-header">
                      {t('card.team2')}
                    </Text>
                    {team2Players.map((p) => renderPlayerSlot(p, true))}
                    {Array.from({ length: team2EmptyCount }).map((_, i) =>
                      renderEmptySlot(i, true)
                    )}
                  </div>
                </Box>

                  <div className="gts-game-row-actions">
                    <ShareButton
                      url={gameShareUrl}
                      title={gameShareTitle}
                      text={gameShareText}
                      label={shareLabels.share}
                      copiedLabel={shareLabels.copied}
                      mode="button"
                      size="xs"
                    />
                    {isAuthenticated && !isMatched && !userIsInGame && onJoinClick && (
                      <Button
                        size="sm"
                        radius="md"
                        variant="default"
                        leftSection={<IconSwords size={16} />}
                        className="brand-logo gts-game-cta-join"
                        onClick={stopAnd(() => onJoinClick(game.id))}
                      >
                        {t('card.acceptChallenge')}
                      </Button>
                    )}
                    {isAuthenticated && userIsInGame && !isCreator && onLeaveClick && (
                      <Button
                        size="sm"
                        radius="md"
                        variant="outline"
                        color="gray"
                        leftSection={<IconDoorExit size={16} />}
                        className="brand-logo"
                        onClick={stopAnd(() => onLeaveClick(game.id))}
                      >
                        {t('card.leaveMatch')}
                      </Button>
                    )}
                    {isAuthenticated && isCreator && onDeleteClick && (
                      <Button
                        size="sm"
                        radius="md"
                        variant="outline"
                        color="red"
                        leftSection={<IconTrash size={16} />}
                        className="brand-logo"
                        onClick={stopAnd(() => onDeleteClick(game.id))}
                      >
                        {t('card.deleteChallenge')}
                      </Button>
                    )}
                  </div>
              </div>
            </Stack>
          </div>
        )}
      </Paper>
    );
  }

  // =========================================================================
  // EXPANDABLE CARD VARIANT (CLEAN SUMMARY -> CLICK TO EXPAND)
  // =========================================================================

  return (
    <Paper
      p="md"
      radius="md"
      className="gts-game-card"
      data-category={gameCategory}
      data-expandable={expandable ? 'true' : undefined}
      data-expanded={isExpanded ? 'true' : undefined}
      data-matched={isMatched ? 'true' : undefined}
      data-pending={!isApproved ? 'true' : undefined}
    >
      {/* PRE-EXPANDED SUMMARY: Category Symbol + Game System + Store/Club Logo & Place + Time */}
      <div
        role={expandable ? 'button' : undefined}
        tabIndex={expandable ? 0 : undefined}
        aria-expanded={expandable ? isExpanded : undefined}
        className="gts-game-card-summary"
        onClick={toggleExpanded}
        onKeyDown={handleSummaryKeyDown}
      >
        {/* Row 1: Category Symbol + Game System Title + Expand Chevron */}
        <Group justify="space-between" align="center" wrap="nowrap" gap="sm">
          <Group gap="sm" wrap="nowrap" className="gts-grow">
            <span
              className="gts-game-category-icon"
              title={gameCategory === 'tcg' ? 'TCG' : 'Wargaming'}
            >
              {categoryIcon}
            </span>
            <Text fw={700} className="brand-logo gts-game-system-title" title={game.system}>
              {game.system}
            </Text>
          </Group>

          {expandable && (
            <IconChevronDown
              size={18}
              className="gts-game-expand-chevron"
              data-expanded={isExpanded ? 'true' : undefined}
            />
          )}
        </Group>

        {/* Row 2: Store/Club Logo + Place + Time */}
        <Group justify="space-between" align="center" wrap="wrap" gap="xs">
          <Group gap="xs" wrap="nowrap" className="gts-grow">
            {clubLogoAvatar}

            <Stack gap={1} className="gts-grow">
              <Group gap={6} wrap="nowrap">
                <span className="gts-game-venue-name" title={venueName}>
                  {venueName}
                </span>
                {distanceLabel && (
                  <Badge size="xs" variant="outline" className="gts-game-distance-pill">
                    {distanceLabel}
                  </Badge>
                )}
              </Group>
              {!isVirtual && game.club_city && (
                <Group gap={3} wrap="nowrap">
                  <IconMapPin size={11} className="gts-text-muted" />
                  <Text size="xs" className="gts-text-muted">
                    {game.club_city}
                  </Text>
                </Group>
              )}
            </Stack>
          </Group>

          <Group gap={5} wrap="nowrap" className="gts-game-time">
            <IconClock size={14} />
            <span suppressHydrationWarning>
              {formattedDate} · {formattedTime}
            </span>
          </Group>
        </Group>
      </div>

      {/* EXPANDED DETAILS: Format, Points, Rules, Description, Matchup Arena & Action CTA */}
      {isExpanded && (
        <div className="gts-game-card-details">
          <Stack gap="sm">
            {/* Format + Points + Status + Age */}
            <Group gap={6} wrap="wrap" align="center">
              <Badge variant="outline" size="xs" className="brand-logo gts-game-badge">
                {!isApproved
                  ? t('card.statusPending')
                  : isMatched
                    ? t('card.statusMatched')
                    : game.format_type || t('card.statusChallenge')}
              </Badge>
              {showPoints && (
                <Badge size="xs" variant="outline" className="gts-game-meta-tag">
                  {t('pointsBadge', { points: game.points ?? 0 })}
                </Badge>
              )}
              {ageLabel && (
                <Text size="xs" className="gts-text-muted" suppressHydrationWarning>
                  · {ageLabel}
                </Text>
              )}
            </Group>

            {/* Deduplicated Rules / Restrictions */}
            {uniqueRestrictions.length > 0 && (
              <div className="gts-game-rules-row">
                {uniqueRestrictions.map((r) => (
                  <span key={r.id} className="gts-game-rule-chip">
                    {r.label}: {r.value}
                  </span>
                ))}
              </div>
            )}

            {/* Optional Note / Description */}
            {game.description && (
              <Text size="xs" className="gts-text-secondary">
                {game.description}
              </Text>
            )}

            {/* Matchup Arena Box */}
            <Box p="sm" className="gts-game-arena-box">
              {/* Team 1 Column */}
              <div className="gts-game-team-col">
                <Text fw={700} className="brand-logo gts-game-team-header">
                  {t('card.team1')}
                </Text>
                {team1Players.map((p) => renderPlayerSlot(p, false))}
                {Array.from({ length: team1EmptyCount }).map((_, i) =>
                  renderEmptySlot(i, false)
                )}
              </div>

              {/* Center VS Column */}
              <div className="gts-game-vs-col">
                <IconSwords size={20} className="gts-game-vs-icon" />
                <Text className="brand-logo gts-game-vs-text">{t('card.vs')}</Text>
              </div>

              {/* Team 2 Column */}
              <div className="gts-game-team-col-right">
                <Text fw={700} className="brand-logo gts-game-team-header">
                  {t('card.team2')}
                </Text>
                {team2Players.map((p) => renderPlayerSlot(p, true))}
                {Array.from({ length: team2EmptyCount }).map((_, i) =>
                  renderEmptySlot(i, true)
                )}
              </div>
            </Box>

            {/* Bottom Action CTA */}
            <Stack gap="xs">
              {isAuthenticated && !isMatched && !userIsInGame && onJoinClick && (
                <Button
                  fullWidth
                  radius="md"
                  variant="default"
                  leftSection={<IconSwords size={18} />}
                  className="brand-logo gts-game-cta-join"
                  onClick={stopAnd(() => onJoinClick(game.id))}
                >
                  {t('card.acceptChallenge')}
                </Button>
              )}
              {isAuthenticated && userIsInGame && !isCreator && onLeaveClick && (
                <Button
                  fullWidth
                  radius="md"
                  variant="outline"
                  color="gray"
                  leftSection={<IconDoorExit size={16} />}
                  className="brand-logo"
                  onClick={stopAnd(() => onLeaveClick(game.id))}
                >
                  {t('card.leaveMatch')}
                </Button>
              )}
              {isAuthenticated && isCreator && onDeleteClick && (
                <Button
                  fullWidth
                  radius="md"
                  variant="outline"
                  color="red"
                  leftSection={<IconTrash size={16} />}
                  className="brand-logo"
                  onClick={stopAnd(() => onDeleteClick(game.id))}
                >
                  {t('card.deleteChallenge')}
                </Button>
              )}
              <Group justify="flex-end">
                <ShareButton
                  url={gameShareUrl}
                  title={gameShareTitle}
                  text={gameShareText}
                  label={shareLabels.share}
                  copiedLabel={shareLabels.copied}
                  mode="button"
                  size="xs"
                />
              </Group>
            </Stack>
          </Stack>
        </div>
      )}
    </Paper>
  );
}
