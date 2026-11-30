'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useMediaQuery } from '@mantine/hooks';
import type { ParsedUnit } from '../../army-viewer/armyParser';
import {
  BattleArmyViewerModal,
  BattleCompareModal,
  BattleRosterSidebar,
  BattleUnitInspector,
  createInitialUnitStatus,
  type BattleCompanionArmyInput,
  type UnitLiveStatus,
} from '../../game/battle-hud';

export interface EmbeddedArmyWorkspaceProps {
  playerArmy: BattleCompanionArmyInput;
  opponentArmy: BattleCompanionArmyInput;
  armyViewerSide: 'player' | 'opponent' | null;
  onCloseArmyViewer: () => void;
}

export function EmbeddedArmyWorkspace({
  playerArmy,
  opponentArmy,
  armyViewerSide,
  onCloseArmyViewer,
}: EmbeddedArmyWorkspaceProps) {
  const isPhone = useMediaQuery('(max-width: 56em)');
  const isCompactHud = useMediaQuery('(max-width: 64em)');

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [ownListOpen, setOwnListOpen] = useState(true);
  const [enemyListOpen, setEnemyListOpen] = useState(true);
  const [inspectorSide, setInspectorSide] = useState<'player' | 'opponent'>('player');
  const [selectedPlayerUnitId, setSelectedPlayerUnitId] = useState<string>(
    playerArmy.units[0]?.id ?? ''
  );
  const [selectedOpponentUnitId, setSelectedOpponentUnitId] = useState<string>(
    opponentArmy.units[0]?.id ?? ''
  );
  const [swipeDir, setSwipeDir] = useState(0);
  const [compareModalOpen, setCompareModalOpen] = useState(false);

  const [unitStatuses, setUnitStatuses] = useState<Record<string, UnitLiveStatus>>(() => {
    const map: Record<string, UnitLiveStatus> = {};
    playerArmy.units.forEach((u) => {
      map[`player:${u.id}`] = createInitialUnitStatus(u);
    });
    opponentArmy.units.forEach((u) => {
      map[`opponent:${u.id}`] = createInitialUnitStatus(u);
    });
    return map;
  });

  useEffect(() => {
    const map: Record<string, UnitLiveStatus> = {};
    playerArmy.units.forEach((u) => {
      map[`player:${u.id}`] = createInitialUnitStatus(u);
    });
    opponentArmy.units.forEach((u) => {
      map[`opponent:${u.id}`] = createInitialUnitStatus(u);
    });
    setUnitStatuses(map);
    setSelectedPlayerUnitId(playerArmy.units[0]?.id ?? '');
    setSelectedOpponentUnitId(opponentArmy.units[0]?.id ?? '');
  }, [playerArmy.units, opponentArmy.units]);

  const adjustUnitWounds = (
    side: 'player' | 'opponent',
    unit: ParsedUnit,
    delta: number
  ) => {
    const key = `${side}:${unit.id}`;
    setUnitStatuses((prev) => {
      const cur = prev[key] ?? createInitialUnitStatus(unit);
      const nextWounds = Math.max(0, Math.min(cur.maxWounds, cur.currentWounds + delta));
      const nextModels =
        nextWounds === 0
          ? 0
          : cur.maxModels === 1
            ? 1
            : Math.min(
                cur.maxModels,
                Math.max(1, Math.ceil(nextWounds / cur.woundsPerModel))
              );
      const isNowDestroyed = nextWounds === 0;
      return {
        ...prev,
        [key]: {
          ...cur,
          currentWounds: nextWounds,
          currentModels: nextModels,
          destroyed: isNowDestroyed,
          battleShocked: isNowDestroyed ? false : cur.battleShocked,
        },
      };
    });
  };

  const adjustUnitModels = (
    side: 'player' | 'opponent',
    unit: ParsedUnit,
    delta: number
  ) => {
    const key = `${side}:${unit.id}`;
    setUnitStatuses((prev) => {
      const cur = prev[key] ?? createInitialUnitStatus(unit);
      const nextModels = Math.max(0, Math.min(cur.maxModels, cur.currentModels + delta));
      const nextWounds =
        nextModels === 0
          ? 0
          : Math.min(cur.maxWounds, Math.max(1, nextModels * cur.woundsPerModel));
      const isNowDestroyed = nextModels === 0;
      return {
        ...prev,
        [key]: {
          ...cur,
          currentModels: nextModels,
          currentWounds: nextWounds,
          destroyed: isNowDestroyed,
          battleShocked: isNowDestroyed ? false : cur.battleShocked,
        },
      };
    });
  };

  const toggleUnitBattleShock = (side: 'player' | 'opponent', unit: ParsedUnit) => {
    const key = `${side}:${unit.id}`;
    setUnitStatuses((prev) => {
      const cur = prev[key] ?? createInitialUnitStatus(unit);
      if (cur.destroyed || cur.currentWounds === 0) return prev;
      return {
        ...prev,
        [key]: { ...cur, battleShocked: !cur.battleShocked },
      };
    });
  };

  const playerUnitIndex = Math.max(
    0,
    playerArmy.units.findIndex((u) => u.id === selectedPlayerUnitId)
  );
  const opponentUnitIndex = Math.max(
    0,
    opponentArmy.units.findIndex((u) => u.id === selectedOpponentUnitId)
  );

  const paginateUnit = (direction: number) => {
    setSwipeDir(direction);
    if (inspectorSide === 'player') {
      const list = playerArmy.units;
      if (list.length <= 1) return;
      let nextIdx = playerUnitIndex + direction;
      if (nextIdx < 0) nextIdx = list.length - 1;
      if (nextIdx >= list.length) nextIdx = 0;
      setSelectedPlayerUnitId(list[nextIdx].id);
    } else {
      const list = opponentArmy.units;
      if (list.length <= 1) return;
      let nextIdx = opponentUnitIndex + direction;
      if (nextIdx < 0) nextIdx = list.length - 1;
      if (nextIdx >= list.length) nextIdx = 0;
      setSelectedOpponentUnitId(list[nextIdx].id);
    }
  };

  const selectedPlayerUnit = playerArmy.units[playerUnitIndex] ?? playerArmy.units[0];
  const selectedOpponentUnit =
    opponentArmy.units[opponentUnitIndex] ?? opponentArmy.units[0];

  const activeInspectedUnit =
    inspectorSide === 'player' ? selectedPlayerUnit : selectedOpponentUnit;

  const activeInspectedStatus = activeInspectedUnit
    ? unitStatuses[`${inspectorSide}:${activeInspectedUnit.id}`] ??
      createInitialUnitStatus(activeInspectedUnit)
    : null;

  const playerUnitSelectData = useMemo(
    () =>
      playerArmy.units.map((u) => ({
        value: u.id,
        label: `${u.name} (${u.points} pts)`,
      })),
    [playerArmy.units]
  );

  const opponentUnitSelectData = useMemo(
    () =>
      opponentArmy.units.map((u) => ({
        value: u.id,
        label: `${u.name} (${u.points} pts)`,
      })),
    [opponentArmy.units]
  );

  const modalArmy =
    armyViewerSide === 'player'
      ? playerArmy
      : armyViewerSide === 'opponent'
        ? opponentArmy
        : null;

  return (
    <>
      <div className="gts-battle-workspace">
        {!isPhone && (
          <BattleRosterSidebar
            playerArmy={playerArmy}
            opponentArmy={opponentArmy}
            unitStatuses={unitStatuses}
            inspectorSide={inspectorSide}
            selectedPlayerUnitId={selectedPlayerUnitId}
            selectedOpponentUnitId={selectedOpponentUnitId}
            sidebarCollapsed={sidebarCollapsed}
            onToggleSidebar={() => setSidebarCollapsed((c) => !c)}
            ownListOpen={ownListOpen}
            onToggleOwnList={() => setOwnListOpen((o) => !o)}
            enemyListOpen={enemyListOpen}
            onToggleEnemyList={() => setEnemyListOpen((o) => !o)}
            onSelectUnit={(side, unitId) => {
              setInspectorSide(side);
              if (side === 'player') setSelectedPlayerUnitId(unitId);
              else setSelectedOpponentUnitId(unitId);
            }}
            onAdjustModels={adjustUnitModels}
            onAdjustWounds={adjustUnitWounds}
            onToggleShock={toggleUnitBattleShock}
          />
        )}

        <BattleUnitInspector
          inspectorSide={inspectorSide}
          onChangeInspectorSide={(side) => {
            setSwipeDir(0);
            setInspectorSide(side);
          }}
          playerUnitIndex={playerUnitIndex}
          playerUnitCount={playerArmy.units.length}
          opponentUnitIndex={opponentUnitIndex}
          opponentUnitCount={opponentArmy.units.length}
          selectedUnitId={
            inspectorSide === 'player' ? selectedPlayerUnitId : selectedOpponentUnitId
          }
          onSelectUnitId={(val) => {
            if (inspectorSide === 'player') setSelectedPlayerUnitId(val);
            else setSelectedOpponentUnitId(val);
          }}
          unitSelectData={
            inspectorSide === 'player' ? playerUnitSelectData : opponentUnitSelectData
          }
          onPaginateUnit={paginateUnit}
          swipeDir={swipeDir}
          activeUnit={activeInspectedUnit}
          activeStatus={activeInspectedStatus}
          onAdjustModels={(delta) =>
            activeInspectedUnit &&
            adjustUnitModels(inspectorSide, activeInspectedUnit, delta)
          }
          onAdjustWounds={(delta) =>
            activeInspectedUnit &&
            adjustUnitWounds(inspectorSide, activeInspectedUnit, delta)
          }
          onToggleShock={() =>
            activeInspectedUnit &&
            toggleUnitBattleShock(inspectorSide, activeInspectedUnit)
          }
          isPhone={Boolean(isPhone)}
          isCompactHud={Boolean(isCompactHud)}
          onToggleBottomTray={() => {}}
          onOpenCompareModal={() => setCompareModalOpen(true)}
        />
      </div>

      {!isPhone && (
        <BattleCompareModal
          opened={compareModalOpen}
          onClose={() => setCompareModalOpen(false)}
          playerFaction={playerArmy.metadata.faction}
          opponentFaction={opponentArmy.metadata.faction}
          selectedPlayerUnitId={selectedPlayerUnitId}
          onSelectPlayerUnitId={setSelectedPlayerUnitId}
          playerUnitSelectData={playerUnitSelectData}
          selectedPlayerUnit={selectedPlayerUnit}
          selectedOpponentUnitId={selectedOpponentUnitId}
          onSelectOpponentUnitId={setSelectedOpponentUnitId}
          opponentUnitSelectData={opponentUnitSelectData}
          selectedOpponentUnit={selectedOpponentUnit}
        />
      )}

      <BattleArmyViewerModal
        army={modalArmy}
        opened={armyViewerSide !== null}
        onClose={onCloseArmyViewer}
        onSelectUnit={(unitId) => {
          if (armyViewerSide === 'player') {
            setInspectorSide('player');
            setSelectedPlayerUnitId(unitId);
          } else {
            setInspectorSide('opponent');
            setSelectedOpponentUnitId(unitId);
          }
          onCloseArmyViewer();
        }}
      />
    </>
  );
}
