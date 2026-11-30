'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { Container } from '@mantine/core';
import {
  AnimatedBackground,
  AppHeader,
  NecromundaCompanionStudio,
  type NecromundaGangData,
  type NecromundaHouse,
  type SavedNecromundaGangSummary,
} from '@gts/ui';
import { useAuth } from '../../../context/AuthContext';

export default function FullPageNecromundaCompanionPage() {
  const locale = useLocale();
  const searchParams = useSearchParams();
  const t = useTranslations('Account.systems.wargaming.necromunda');
  const { token } = useAuth();

  const requestedGangId = searchParams.get('gangId');
  const [savedGangs, setSavedGangs] = useState<SavedNecromundaGangSummary[]>([]);
  const [uploadedRosters, setUploadedRosters] = useState<
    Array<{ id: string; name: string; system: string; points: number }>
  >([]);

  const getActiveToken = useCallback(
    () =>
      token ||
      (typeof window !== 'undefined' ? localStorage.getItem('token') : null),
    [token]
  );

  const loadGangs = useCallback(async () => {
    const activeToken = getActiveToken();
    if (!activeToken) return;
    try {
      const [resGangs, resRosters] = await Promise.all([
        fetch('/api/wargaming/gangs', { headers: { Authorization: `Bearer ${activeToken}` } }),
        fetch('/api/armylists', { headers: { Authorization: `Bearer ${activeToken}` } }),
      ]);
      if (resGangs.ok) {
        const data = await resGangs.json();
        if (Array.isArray(data)) setSavedGangs(data);
      }
      if (resRosters.ok) {
        const rData = await resRosters.json();
        if (Array.isArray(rData)) setUploadedRosters(rData);
      }
    } catch {
      // ignore
    }
  }, [getActiveToken]);

  const handleLoadUploadedRoster = useCallback(async (rosterId: string) => {
    const res = await fetch(`/api/armylists/${rosterId}`);
    if (!res.ok) return null;
    return res.json();
  }, []);

  useEffect(() => {
    loadGangs();
  }, [loadGangs]);

  const handleSaveGang = useCallback(
    async (payload: {
      id?: string | null;
      name: string;
      house: NecromundaHouse;
      rating: number;
      gang: NecromundaGangData;
    }) => {
      const activeToken = getActiveToken();
      if (!activeToken) return null;
      const res = await fetch('/api/wargaming/gangs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken}`,
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) return null;
      const saved = await res.json();
      await loadGangs();
      return saved;
    },
    [getActiveToken, loadGangs]
  );

  const handleDeleteGang = useCallback(
    async (gangId: string) => {
      const activeToken = getActiveToken();
      if (!activeToken) return false;
      const res = await fetch(`/api/wargaming/gangs/${gangId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (!res.ok) return false;
      await loadGangs();
      return true;
    },
    [getActiveToken, loadGangs]
  );

  return (
    <div className="gts-shell-root">
      <AppHeader locale={locale} />
      <AnimatedBackground />

      <Container fluid w="100%" px="md" py="sm" className="gts-landing-content-z">
        <NecromundaCompanionStudio
          savedGangs={savedGangs}
          uploadedRosters={uploadedRosters}
          onLoadUploadedRoster={handleLoadUploadedRoster}
          onSaveGang={handleSaveGang}
          onDeleteGang={handleDeleteGang}
          initialGangId={requestedGangId}
          backHref={`/${locale}/account/systems/wargaming`}
          backLabel={t('backToWargamingHub')}
          labels={{
            eyebrow: t('eyebrow'),
            title: t('title'),
            gangNamePlaceholder: t('gangNamePlaceholder'),
            houseLabel: t('houseLabel'),
            ratingLabel: t('ratingLabel'),
            wealthLabel: t('wealthLabel'),
            creditsLabel: t('creditsLabel'),
            reputationLabel: t('reputationLabel'),
            saveBtn: t('saveBtn'),
            savingBtn: t('savingBtn'),
            savedToast: t('savedToast'),
            saveErrorToast: t('saveErrorToast'),
            deletedToast: t('deletedToast'),
            gangMenuTitle: t('gangMenuTitle'),
            savedGangsLabel: t('savedGangsLabel'),
            savedGangsPlaceholder: t('savedGangsPlaceholder'),
            newGangBtn: t('newGangBtn'),
            deleteGangBtn: t('deleteGangBtn'),
            postBattleXpAllBtn: t('postBattleXpAllBtn'),
            recoverAllBtn: t('recoverAllBtn'),
            tabFighters: t('tabFighters'),
            tabLiveBattle: t('tabLiveBattle'),
            tabVault: t('tabVault'),
            tabTerritories: t('tabTerritories'),
            tabBattleLog: t('tabBattleLog'),
            backstoryPlaceholder: t('backstoryPlaceholder'),
            liveRoundLabel: t('liveRoundLabel'),
            liveNextRoundBtn: t('liveNextRoundBtn'),
            liveBottleTestBtn: t('liveBottleTestBtn'),
            liveReadyLabel: t('liveReadyLabel'),
            liveActivatedLabel: t('liveActivatedLabel'),
            liveWoundsLabel: t('liveWoundsLabel'),
            liveFleshWoundsLabel: t('liveFleshWoundsLabel'),
            liveResetBtn: t('liveResetBtn'),
            liveCrewLabel: t('liveCrewLabel'),
            liveSiOoaLabel: t('liveSiOoaLabel'),
            liveBottledOut: t('liveBottledOut'),
            liveHoldingFirm: t('liveHoldingFirm'),
            liveCondStanding: t('liveCondStanding'),
            liveCondPinned: t('liveCondPinned'),
            liveCondSi: t('liveCondSi'),
            liveCondOoa: t('liveCondOoa'),
            currencyUnit: t('currencyUnit'),
            reputationShort: t('reputationShort'),
            vsLabel: t('vsLabel'),
            defaultAdvancementText: t('defaultAdvancementText'),
            defaultOpponent: t('defaultOpponent'),
            defaultScenario: t('defaultScenario'),
            importRosterBtn: t('importRosterBtn'),
            importModalTitle: t('importModalTitle'),
            importUploadedSelectLabel: t('importUploadedSelectLabel'),
            importUploadedSelectPlaceholder: t('importUploadedSelectPlaceholder'),
            importUploadedApplyBtn: t('importUploadedApplyBtn'),
            importFileBtn: t('importFileBtn'),
            importSuccessToast: t('importSuccessToast'),
            importErrorToast: t('importErrorToast'),
            addFighterBtn: t('addFighterBtn'),
            fighterNamePlaceholder: t('fighterNamePlaceholder'),
            fighterCostLabel: t('fighterCostLabel'),
            xpLabel: t('xpLabel'),
            spendXpBtn: t('spendXpBtn'),
            advancementPlaceholder: t('advancementPlaceholder'),
            injuriesHeading: t('injuriesHeading'),
            rollInjuryBtn: t('rollInjuryBtn'),
            noInjuriesLabel: t('noInjuriesLabel'),
            weaponsLabel: t('weaponsLabel'),
            skillsLabel: t('skillsLabel'),
            addGearPlaceholder: t('addGearPlaceholder'),
            vaultHeading: t('vaultHeading'),
            vaultValueLabel: t('vaultValueLabel'),
            vaultItemNamePlaceholder: t('vaultItemNamePlaceholder'),
            addVaultItemBtn: t('addVaultItemBtn'),
            territoriesHeading: t('territoriesHeading'),
            collectIncomeBtn: t('collectIncomeBtn'),
            territoryNamePlaceholder: t('territoryNamePlaceholder'),
            territoryBoonPlaceholder: t('territoryBoonPlaceholder'),
            addTerritoryBtn: t('addTerritoryBtn'),
            battleLogHeading: t('battleLogHeading'),
            opponentPlaceholder: t('opponentPlaceholder'),
            scenarioPlaceholder: t('scenarioPlaceholder'),
            logBattleBtn: t('logBattleBtn'),
            notesLabel: t('notesLabel'),
            notesPlaceholder: t('notesPlaceholder'),
            statusLabels: {
              Active: t('statusLabels.Active'),
              'In Recovery': t('statusLabels.In Recovery'),
              Captured: t('statusLabels.Captured'),
              Dead: t('statusLabels.Dead'),
            },
            outcomeLabels: {
              Win: t('outcomeLabels.Win'),
              Loss: t('outcomeLabels.Loss'),
              Draw: t('outcomeLabels.Draw'),
            },
          }}
        />
      </Container>
    </div>
  );
}
