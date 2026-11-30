'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { Container } from '@mantine/core';
import {
  AnimatedBackground,
  AppHeader,
  CampaignArchetype,
  WARGAMING_FORCE_SYSTEMS,
  WargamingCampaignStudio,
  type CampaignForceData,
  type SavedWargamingForceSummary,
  type WargamingForceSystemId,
} from '@gts/ui';
import { useAuth } from '../../../context/AuthContext';
import { authHeaders, getBearerHeader } from '../../../lib/apiClient';

export default function WargamingCampaignStudioPage() {
  const locale = useLocale();
  const searchParams = useSearchParams();
  const t = useTranslations('Account.systems.wargaming.campaignStudio');
  const tHub = useTranslations('Account.systems.wargaming');
  const { token } = useAuth();

  const requestedSystem = searchParams.get('system');
  const requestedForceId = searchParams.get('forceId');

  const initialSystem: WargamingForceSystemId =
    requestedSystem && WARGAMING_FORCE_SYSTEMS.includes(requestedSystem as WargamingForceSystemId)
      ? (requestedSystem as WargamingForceSystemId)
      : 'Warhammer 40k';

  const [savedForces, setSavedForces] = useState<SavedWargamingForceSummary[]>([]);
  const [uploadedRosters, setUploadedRosters] = useState<
    Array<{ id: string; name: string; system: string; points: number }>
  >([]);

  const loadData = useCallback(async () => {
    const bearer = getBearerHeader(token);
    if (!bearer.Authorization) return;
    try {
      const [resForces, resRosters] = await Promise.all([
        fetch('/api/wargaming/forces', { headers: bearer }),
        fetch('/api/armylists', { headers: bearer }),
      ]);
      if (resForces.ok) {
        const fData = await resForces.json();
        if (Array.isArray(fData)) setSavedForces(fData);
      }
      if (resRosters.ok) {
        const rData = await resRosters.json();
        if (Array.isArray(rData)) setUploadedRosters(rData);
      }
    } catch {
      // ignore
    }
  }, [token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveForce = useCallback(
    async (payload: {
      id?: string | null;
      name: string;
      system: WargamingForceSystemId;
      faction: string;
      rating: number;
      force: CampaignForceData;
    }): Promise<{ id: string; name: string } | null> => {
      const headers = authHeaders(token);
      if (!headers.Authorization) return null;
      const res = await fetch('/api/wargaming/forces', {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });
      if (!res.ok) return null;
      const data = await res.json();
      await loadData();
      return { id: data.id, name: data.name };
    },
    [token, loadData]
  );

  const handleDeleteForce = useCallback(
    async (forceId: string): Promise<boolean> => {
      const bearer = getBearerHeader(token);
      if (!bearer.Authorization) return false;
      const res = await fetch(`/api/wargaming/forces/${forceId}`, {
        method: 'DELETE',
        headers: bearer,
      });
      if (!res.ok) return false;
      await loadData();
      return true;
    },
    [token, loadData]
  );

  const handleLoadUploadedRoster = useCallback(async (rosterId: string) => {
    const res = await fetch(`/api/armylists/${rosterId}`);
    if (!res.ok) return null;
    return res.json();
  }, []);

  return (
    <div className="gts-shell-root">
      <AppHeader locale={locale} />
      <AnimatedBackground />

      <Container fluid w="100%" px="md" py="sm" className="gts-landing-content-z">
        <WargamingCampaignStudio
          savedForces={savedForces}
          uploadedRosters={uploadedRosters}
          onLoadUploadedRoster={handleLoadUploadedRoster}
          onSaveForce={handleSaveForce}
          onDeleteForce={handleDeleteForce}
          initialSystem={initialSystem}
          initialForceId={requestedForceId}
          backHref={`/${locale}/account/systems/wargaming`}
          backLabel={tHub('title')}
          labels={{
            eyebrow: t('eyebrow'),
            forceNamePlaceholder: t('forceNamePlaceholder'),
            systemLabel: t('systemLabel'),
            factionPlaceholder: t('factionPlaceholder'),
            archetypeLabels: {
              [CampaignArchetype.SKIRMISH_LEAGUE]: t('archSkirmish'),
              [CampaignArchetype.ARMY_NARRATIVE]: t('archArmy'),
              [CampaignArchetype.MISSION_TREE]: t('archMissionTree'),
              [CampaignArchetype.RPG_HEROIC_LEVEL]: t('archRpgHeroic'),
              [CampaignArchetype.RPG_SKILL_GIG]: t('archRpgSkill'),
            },
            supplyUsedLabel: t('supplyUsedLabel'),
            supplyLimitLabel: t('supplyLimitLabel'),
            treasuryLabel: t('treasuryLabel'),
            reputationLabel: t('reputationLabel'),
            saveBtn: t('saveBtn'),
            savingBtn: t('savingBtn'),
            savedToast: t('savedToast'),
            saveErrorToast: t('saveErrorToast'),
            deletedToast: t('deletedToast'),
            menuTitle: t('menuTitle'),
            savedForcesLabel: t('savedForcesLabel'),
            savedForcesPlaceholder: t('savedForcesPlaceholder'),
            newForceBtn: t('newForceBtn'),
            deleteForceBtn: t('deleteForceBtn'),
            importRosterBtn: t('importRosterBtn'),
            importModalTitle: t('importModalTitle'),
            importSelectLabel: t('importSelectLabel'),
            importSelectPlaceholder: t('importSelectPlaceholder'),
            importApplyBtn: t('importApplyBtn'),
            importFileBtn: t('importFileBtn'),
            importSuccessToast: t('importSuccessToast'),
            importErrorToast: t('importErrorToast'),
            tabRoster: t('tabRoster'),
            tabArchetype: t('tabArchetype'),
            tabLive: t('tabLive'),
            tabBattles: t('tabBattles'),
            addUnitBtn: t('addUnitBtn'),
            unitNamePlaceholder: t('unitNamePlaceholder'),
            xpLabel: t('xpLabel'),
            killsLabel: t('killsLabel'),
            spendXpBtn: t('spendXpBtn'),
            advancementPlaceholder: t('advancementPlaceholder'),
            defaultAdvancementText: t('defaultAdvancementText'),
            scarsHeading: t('scarsHeading'),
            rollScarBtn: t('rollScarBtn'),
            noScarsLabel: t('noScarsLabel'),
            weaponsLabel: t('weaponsLabel'),
            addGearPlaceholder: t('addGearPlaceholder'),
            backstoryPlaceholder: t('backstoryPlaceholder'),
            postBattleXpAllBtn: t('postBattleXpAllBtn'),
            recoverAllBtn: t('recoverAllBtn'),
            statusLabels: {
              Active: t('statusActive'),
              'Miss Next Game': t('statusMissNext'),
              Destroyed: t('statusDestroyed'),
            },
            veterancyLabels: {
              Inexperienced: t('vetInexperienced'),
              Regular: t('vetRegular'),
              Veteran: t('vetVeteran'),
            },
            outcomeLabels: {
              Win: t('outcomeWin'),
              Loss: t('outcomeLoss'),
              Draw: t('outcomeDraw'),
            },
            missionOutcomeLabels: {
              Pending: t('missionPending'),
              Win: t('outcomeWin'),
              Loss: t('outcomeLoss'),
            },
            bbStaffHeading: t('bbStaffHeading'),
            bbRerollsLabel: t('bbRerollsLabel'),
            bbFansLabel: t('bbFansLabel'),
            bbApothecaryLabel: t('bbApothecaryLabel'),
            bbCoachesLabel: t('bbCoachesLabel'),
            bbCheerleadersLabel: t('bbCheerleadersLabel'),
            bbSppQuickHeading: t('bbSppQuickHeading'),
            bbTdBtn: t('bbTdBtn'),
            bbCasBtn: t('bbCasBtn'),
            bbCompBtn: t('bbCompBtn'),
            bbIntBtn: t('bbIntBtn'),
            bbMvpBtn: t('bbMvpBtn'),
            ktSpecOpHeading: t('ktSpecOpHeading'),
            ktSpecOpPlaceholder: t('ktSpecOpPlaceholder'),
            ktBaseHeading: t('ktBaseHeading'),
            vaultHeading: t('vaultHeading'),
            vaultNamePlaceholder: t('vaultNamePlaceholder'),
            vaultCategoryPlaceholder: t('vaultCategoryPlaceholder'),
            addVaultBtn: t('addVaultBtn'),
            territoriesHeading: t('territoriesHeading'),
            territoryNamePlaceholder: t('territoryNamePlaceholder'),
            territorySectorPlaceholder: t('territorySectorPlaceholder'),
            territoryBoonPlaceholder: t('territoryBoonPlaceholder'),
            addTerritoryBtn: t('addTerritoryBtn'),
            controlledLabel: t('controlledLabel'),
            contestedLabel: t('contestedLabel'),
            missionTreeHeading: t('missionTreeHeading'),
            missionCodePlaceholder: t('missionCodePlaceholder'),
            missionTitlePlaceholder: t('missionTitlePlaceholder'),
            missionWinNextPlaceholder: t('missionWinNextPlaceholder'),
            missionLossNextPlaceholder: t('missionLossNextPlaceholder'),
            missionBonusPlaceholder: t('missionBonusPlaceholder'),
            addMissionNodeBtn: t('addMissionNodeBtn'),
            tacticCardsHeading: t('tacticCardsHeading'),
            tacticCardPlaceholder: t('tacticCardPlaceholder'),
            addTacticCardBtn: t('addTacticCardBtn'),
            liveRoundLabel: t('liveRoundLabel'),
            liveNextRoundBtn: t('liveNextRoundBtn'),
            liveResetBtn: t('liveResetBtn'),
            liveCpLabel: t('liveCpLabel'),
            liveVpLabel: t('liveVpLabel'),
            liveHomeScoreLabel: t('liveHomeScoreLabel'),
            liveAwayScoreLabel: t('liveAwayScoreLabel'),
            liveReadyLabel: t('liveReadyLabel'),
            liveActivatedLabel: t('liveActivatedLabel'),
            liveMarkedBtn: t('liveMarkedBtn'),
            battleLogHeading: t('battleLogHeading'),
            opponentPlaceholder: t('opponentPlaceholder'),
            scenarioPlaceholder: t('scenarioPlaceholder'),
            logBattleBtn: t('logBattleBtn'),
            vsLabel: t('vsLabel'),
            defaultOpponent: t('defaultOpponent'),
            defaultScenario: t('defaultScenario'),
            notesLabel: t('notesLabel'),
            notesPlaceholder: t('notesPlaceholder'),
          }}
        />
      </Container>
    </div>
  );
}
