'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Badge,
  Button,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Table,
  Tabs,
  Text,
  Title,
} from '@mantine/core';
import { IconChartLine, IconSwords, IconTrophy } from '@tabler/icons-react';
import {
  formatOverviewDate,
  type AccountOverviewLabels,
  type AccountSystemEloSeries,
} from './types';

export interface AccountEloChartCardProps {
  locale: string;
  series: AccountSystemEloSeries[];
  labels: AccountOverviewLabels;
}

export function AccountEloChartCard({
  locale,
  series,
  labels,
}: AccountEloChartCardProps) {
  const [selectedSys, setSelectedSys] = useState<string>(series[0]?.system || '');
  const activeSeries = useMemo(
    () => series.find((s) => s.system === selectedSys) || series[0] || null,
    [series, selectedSys]
  );

  const chartGeometry = useMemo(() => {
    if (!activeSeries || activeSeries.history.length === 0) return null;
    const pts = activeSeries.history;
    const w = 640;
    const h = 170;
    const padL = 44;
    const padR = 18;
    const padT = 16;
    const padB = 26;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    const elos = pts.map((p) => p.elo);
    const rawMin = Math.min(...elos, 1450);
    const rawMax = Math.max(...elos, 1550);
    const minElo = Math.floor((rawMin - 20) / 25) * 25;
    const maxElo = Math.ceil((rawMax + 20) / 25) * 25;
    const span = Math.max(50, maxElo - minElo);

    const coords = pts.map((p, idx) => {
      const x =
        pts.length === 1
          ? padL + plotW / 2
          : padL + (idx / (pts.length - 1)) * plotW;
      const y = padT + plotH - ((p.elo - minElo) / span) * plotH;
      return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)), point: p };
    });

    const linePath = coords
      .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`)
      .join(' ');
    const areaPath =
      coords.length > 1
        ? `${linePath} L ${coords[coords.length - 1].x} ${padT + plotH} L ${coords[0].x} ${padT + plotH} Z`
        : '';

    const midElo = Math.round((minElo + maxElo) / 2);
    const gridLevels = [maxElo, midElo, minElo].map((val) => ({
      val,
      y: Number((padT + plotH - ((val - minElo) / span) * plotH).toFixed(1)),
    }));

    return { w, h, padL, padR, padT, padB, plotW, plotH, coords, linePath, areaPath, gridLevels };
  }, [activeSeries]);

  return (
    <Paper p="lg" radius="md" className="gts-panel-card">
      <Stack gap="md">
        <Group justify="space-between" align="flex-start" wrap="wrap" gap="sm">
          <Group gap="xs">
            <IconChartLine size={18} className="gts-section-icon" />
            <Stack gap={2}>
              <Text className="gts-section-heading">{labels.eloSectionTitle}</Text>
              <Text size="xs" className="gts-text-secondary">
                {labels.eloSectionSubtitle}
              </Text>
            </Stack>
          </Group>

          {series.length > 0 && (
            <Tabs
              value={activeSeries?.system || ''}
              onChange={(v) => v && setSelectedSys(v)}
              variant="pills"
              className="gts-pill-tabs"
            >
              <Tabs.List className="gts-hub-tabs-list">
                {series.map((s) => (
                  <Tabs.Tab key={s.system} value={s.system}>
                    {s.system} ({s.current_elo})
                  </Tabs.Tab>
                ))}
              </Tabs.List>
            </Tabs>
          )}
        </Group>

        {!activeSeries ? (
          <Stack align="flex-start" gap="sm">
            <div className="gts-empty-state">{labels.eloEmpty}</div>
            <Button
              component={Link}
              href={`/${locale}/games`}
              size="xs"
              variant="light"
              leftSection={<IconSwords size={14} />}
            >
              {labels.eloFindGamesCta}
            </Button>
          </Stack>
        ) : (
          <Stack gap="md">
            {/* KPI Summary Row */}
            <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="sm">
              <Paper p="sm" radius="md" className="gts-subcard gts-hub-elo-card">
                <Text size="11px" className="gts-text-muted">
                  {labels.eloCurrentLabel}
                </Text>
                <Title order={2} className="brand-logo gts-hub-elo-value">
                  {activeSeries.current_elo}
                </Title>
              </Paper>

              <Paper p="sm" radius="md" className="gts-subcard">
                <Text size="11px" className="gts-text-muted">
                  {labels.eloPeakLabel}
                </Text>
                <Title order={3} className="brand-logo gts-text-heading">
                  {activeSeries.peak_elo}
                </Title>
              </Paper>

              <Paper p="sm" radius="md" className="gts-subcard">
                <Text size="11px" className="gts-text-muted">
                  {labels.eloRankLabel}
                </Text>
                <Group gap={6} align="baseline">
                  <Title order={3} className="brand-logo gts-text-heading">
                    #{activeSeries.rank}
                  </Title>
                  <Text size="xs" className="gts-text-muted">
                    / {activeSeries.total_players}
                  </Text>
                </Group>
              </Paper>

              <Paper p="sm" radius="md" className="gts-subcard">
                <Text size="11px" className="gts-text-muted">
                  {labels.eloRecordLabel} ({activeSeries.matches_played} {labels.eloMatchesUnit})
                </Text>
                <Group gap={6} mt={4}>
                  <Badge size="xs" color="teal" variant="light">
                    {activeSeries.wins} {labels.eloWinsShort}
                  </Badge>
                  <Badge size="xs" color="red" variant="light">
                    {activeSeries.losses} {labels.eloLossesShort}
                  </Badge>
                  {activeSeries.draws > 0 && (
                    <Badge size="xs" color="gray" variant="light">
                      {activeSeries.draws} {labels.eloDrawsShort}
                    </Badge>
                  )}
                </Group>
              </Paper>
            </SimpleGrid>

            {/* SVG ELO Progression Line/Area Chart */}
            {chartGeometry && (
              <div className="gts-account-elo-chart-wrap">
                <svg
                  viewBox={`0 0 ${chartGeometry.w} ${chartGeometry.h}`}
                  className="gts-account-elo-svg"
                  role="img"
                  aria-label={`${activeSeries.system} ELO`}
                >
                  {chartGeometry.gridLevels.map((g) => (
                    <g key={g.val}>
                      <line
                        x1={chartGeometry.padL}
                        y1={g.y}
                        x2={chartGeometry.w - chartGeometry.padR}
                        y2={g.y}
                        className="gts-account-elo-grid-line"
                      />
                      <text
                        x={chartGeometry.padL - 8}
                        y={g.y + 3}
                        textAnchor="end"
                        className="gts-account-elo-axis-label"
                      >
                        {g.val}
                      </text>
                    </g>
                  ))}

                  {chartGeometry.areaPath && (
                    <path d={chartGeometry.areaPath} className="gts-account-elo-area" />
                  )}
                  <path d={chartGeometry.linePath} className="gts-account-elo-line" />

                  {chartGeometry.coords.map((c) => (
                    <g key={c.point.index}>
                      <circle
                        cx={c.x}
                        cy={c.y}
                        r={4.5}
                        className="gts-account-elo-dot"
                        data-result={c.point.result}
                      >
                        <title>
                          {`${c.point.label} • ${c.point.elo} ELO (${
                            c.point.delta >= 0 ? `+${c.point.delta}` : c.point.delta
                          })`}
                        </title>
                      </circle>
                      <text
                        x={c.x}
                        y={chartGeometry.h - 6}
                        textAnchor="middle"
                        className="gts-account-elo-axis-label"
                      >
                        #{c.point.index}
                      </text>
                    </g>
                  ))}
                </svg>
              </div>
            )}

            {/* Rated Match History Table */}
            {activeSeries.history.length > 1 && (
              <Stack gap="xs">
                <Group gap={6}>
                  <IconTrophy size={15} className="gts-section-icon" />
                  <Text size="xs" fw={700} className="gts-text-secondary">
                    {labels.eloHistoryHeading}
                  </Text>
                </Group>
                <Table.ScrollContainer minWidth={480}>
                  <Table highlightOnHover verticalSpacing="xs">
                    <Table.Thead>
                      <Table.Tr>
                        <Table.Th>{labels.eloColMatch}</Table.Th>
                        <Table.Th>{labels.eloColOpponent}</Table.Th>
                        <Table.Th>{labels.eloColResult}</Table.Th>
                        <Table.Th>{labels.eloColDelta}</Table.Th>
                        <Table.Th>{labels.eloColRating}</Table.Th>
                      </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                      {[...activeSeries.history]
                        .reverse()
                        .slice(0, 6)
                        .map((pt) => {
                          const resLabel =
                            pt.result === 'win'
                              ? labels.eloResultWin
                              : pt.result === 'loss'
                                ? labels.eloResultLoss
                                : pt.result === 'draw'
                                  ? labels.eloResultDraw
                                  : labels.eloResultSeed;
                          const resColor =
                            pt.result === 'win'
                              ? 'teal'
                              : pt.result === 'loss'
                                ? 'red'
                                : 'gray';
                          return (
                            <Table.Tr key={pt.index}>
                              <Table.Td>
                                <Text size="xs" fw={600} className="gts-text-heading">
                                  {pt.label}
                                </Text>
                                <Text size="10px" className="gts-text-muted">
                                  {formatOverviewDate(pt.date, locale)}
                                </Text>
                              </Table.Td>
                              <Table.Td>
                                <Text size="xs">{pt.opponent_name}</Text>
                              </Table.Td>
                              <Table.Td>
                                <Badge size="xs" variant="light" color={resColor}>
                                  {resLabel} ({pt.score_label})
                                </Badge>
                              </Table.Td>
                              <Table.Td>
                                <Text
                                  size="xs"
                                  fw={700}
                                  c={pt.delta > 0 ? 'teal.4' : pt.delta < 0 ? 'red.4' : 'dimmed'}
                                >
                                  {pt.delta > 0 ? `+${pt.delta}` : pt.delta}
                                </Text>
                              </Table.Td>
                              <Table.Td>
                                <Text size="xs" fw={800} className="gts-text-heading">
                                  {pt.elo}
                                </Text>
                              </Table.Td>
                            </Table.Tr>
                          );
                        })}
                    </Table.Tbody>
                  </Table>
                </Table.ScrollContainer>
              </Stack>
            )}
          </Stack>
        )}
      </Stack>
    </Paper>
  );
}
