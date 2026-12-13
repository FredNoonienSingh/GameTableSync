'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { Container } from '@mantine/core';
import {
  AnimatedBackground,
  AppHeader,
  RpgCharacterStudio,
  SUPPORTED_RPG_SYSTEMS,
  type RpgCharacterSheetData,
  type RpgCompendiumEntry,
  type RpgSystemId,
  type SavedRpgCharacterSummary,
} from '@gts/ui';
import { useAuth } from '../../../context/AuthContext';
import { getAuthToken } from '../../../lib/apiClient';

export default function FullPageRpgBuilderPage() {
  const locale = useLocale();
  const searchParams = useSearchParams();
  const t = useTranslations('Account.systems.rpg.studio');
  const tHub = useTranslations('Account.systems.rpg.hub');
  const { token } = useAuth();

  const requestedSystem = searchParams.get('system');
  const requestedCharId = searchParams.get('characterId');

  const initialSystem: RpgSystemId =
    requestedSystem && SUPPORTED_RPG_SYSTEMS.includes(requestedSystem as RpgSystemId)
      ? (requestedSystem as RpgSystemId)
      : 'D&D 5e';

  const [savedCharacters, setSavedCharacters] = useState<SavedRpgCharacterSummary[]>([]);

  const getActiveToken = useCallback(
    () => token || getAuthToken(),
    [token]
  );

  const loadCharacters = useCallback(async () => {
    const activeToken = getActiveToken();
    if (!activeToken) return;
    try {
      const res = await fetch('/api/rpg/characters', {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) setSavedCharacters(data);
      }
    } catch {
      // ignore
    }
  }, [getActiveToken]);

  useEffect(() => {
    loadCharacters();
  }, [loadCharacters]);

  const handleSaveCharacter = useCallback(
    async (payload: {
      id?: string | null;
      name: string;
      system: RpgSystemId;
      subtitle: string;
      level: number;
      sheet: RpgCharacterSheetData;
    }) => {
      const activeToken = getActiveToken();
      if (!activeToken) return null;
      const res = await fetch('/api/rpg/characters', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken}`,
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) return null;
      const saved = await res.json();
      await loadCharacters();
      return saved;
    },
    [getActiveToken, loadCharacters]
  );

  const handleDeleteCharacter = useCallback(
    async (charId: string) => {
      const activeToken = getActiveToken();
      if (!activeToken) return false;
      const res = await fetch(`/api/rpg/characters/${charId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (!res.ok) return false;
      await loadCharacters();
      return true;
    },
    [getActiveToken, loadCharacters]
  );

  const handleImportCharacter = useCallback(
    async (payload: { system: RpgSystemId; rawJson?: string; pathbuilderId?: string }) => {
      const res = await fetch('/api/rpg/characters/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system: payload.system,
          raw_json: payload.rawJson || '',
          pathbuilder_id: payload.pathbuilderId || '',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.msg || 'Import failed');
      }
      return data;
    },
    []
  );

  const handleSearchCompendium = useCallback(
    async (
      system: RpgSystemId,
      category: string,
      query: string
    ): Promise<RpgCompendiumEntry[]> => {
      const params = new URLSearchParams({ system, category, q: query, limit: '24' });
      const res = await fetch(`/api/rpg/compendium/search?${params.toString()}`);
      if (!res.ok) return [];
      const data = await res.json();
      return Array.isArray(data.items) ? data.items : [];
    },
    []
  );

  const backHref = `/${locale}/account/systems/rpg?tab=${encodeURIComponent(initialSystem)}`;

  return (
    <div className="gts-shell-root">
      <AppHeader locale={locale} />
      <AnimatedBackground />

      <Container fluid w="100%" px="md" py="sm" className="gts-landing-content-z">
        <RpgCharacterStudio
          savedCharacters={savedCharacters}
          onSaveCharacter={handleSaveCharacter}
          onDeleteCharacter={handleDeleteCharacter}
          onImportCharacter={handleImportCharacter}
          onSearchCompendium={handleSearchCompendium}
          initialSystem={initialSystem}
          initialCharacterId={requestedCharId}
          lockSystem={Boolean(requestedSystem)}
          backHref={backHref}
          backLabel={tHub('backToRpgHub')}
          labels={{
            eyebrow: t('eyebrow'),
            title: t('title'),
            subtitle: t('subtitle'),
            characterNamePlaceholder: t('characterNamePlaceholder'),
            classPlaceholder: t('classPlaceholder'),
            originPlaceholder: t('originPlaceholder'),
            levelLabel: t('levelLabel'),
            saveBtn: t('saveBtn'),
            savingBtn: t('savingBtn'),
            savedToast: t('savedToast'),
            saveErrorToast: t('saveErrorToast'),
            deletedToast: t('deletedToast'),
            newCharacterBtn: t('newCharacterBtn'),
            deleteCharacterBtn: t('deleteCharacterBtn'),
            characterMenuTitle: t('characterMenuTitle'),
            savedCharactersLabel: t('savedCharactersLabel'),
            savedCharactersPlaceholder: t('savedCharactersPlaceholder'),
            systemLabel: t('systemLabel'),
            hpLabel: t('hpLabel'),
            defenseLabel: t('defenseLabel'),
            attributesHeading: t('attributesHeading'),
            clickToRollHint: t('clickToRollHint'),
            tabSkills: t('tabSkills'),
            tabAttacks: t('tabAttacks'),
            tabAbilities: t('tabAbilities'),
            tabInventory: t('tabInventory'),
            addSkillBtn: t('addSkillBtn'),
            addAttackBtn: t('addAttackBtn'),
            addAbilityBtn: t('addAbilityBtn'),
            skillNamePlaceholder: t('skillNamePlaceholder'),
            attackNamePlaceholder: t('attackNamePlaceholder'),
            damagePlaceholder: t('damagePlaceholder'),
            abilityNamePlaceholder: t('abilityNamePlaceholder'),
            abilityCostPlaceholder: t('abilityCostPlaceholder'),
            abilityDescPlaceholder: t('abilityDescPlaceholder'),
            equipmentLabel: t('equipmentLabel'),
            equipmentPlaceholder: t('equipmentPlaceholder'),
            notesLabel: t('notesLabel'),
            notesPlaceholder: t('notesPlaceholder'),
            rollAttackBtn: t('rollAttackBtn'),
            rollDamageBtn: t('rollDamageBtn'),
            diceTrayTitle: t('diceTrayTitle'),
            diceModeNormal: t('diceModeNormal'),
            diceModeAdv: t('diceModeAdv'),
            diceModeDis: t('diceModeDis'),
            targetDcLabel: t('targetDcLabel'),
            clearLogBtn: t('clearLogBtn'),
            emptyRollLog: t('emptyRollLog'),
            importBtn: t('importBtn'),
            importModalTitle: t('importModalTitle'),
            importFileBtn: t('importFileBtn'),
            importSubmitBtn: t('importSubmitBtn'),
            importCloseBtn: t('importCloseBtn'),
            importErrorMsg: t('importErrorMsg'),
            importedToast: t('importedToast'),
            pathbuilderIdLabel: t('pathbuilderIdLabel'),
            exportMenuLabel: t('exportMenuLabel'),
            exportGtsJsonBtn: t('exportGtsJsonBtn'),
            exportFoundryJsonBtn: t('exportFoundryJsonBtn'),
            exportMarkdownBtn: t('exportMarkdownBtn'),
            copiedToast: t('copiedToast'),
            compendiumBtn: t('compendiumBtn'),
            compendiumTitle: t('compendiumTitle'),
            compendiumSearchPlaceholder: t('compendiumSearchPlaceholder'),
            compendiumSearchBtn: t('compendiumSearchBtn'),
            compendiumAddBtn: t('compendiumAddBtn'),
            compendiumAddedToast: t('compendiumAddedToast'),
            compendiumEmpty: t('compendiumEmpty'),
            tabProgression: t('tabProgression'),
            progXpHeading: t('progXpHeading'),
            progMilestoneBtn: t('progMilestoneBtn'),
            progTreasuryLabel: t('progTreasuryLabel'),
            progSurvivalHeading: t('progSurvivalHeading'),
            progDeathSuccessLabel: t('progDeathSuccessLabel'),
            progDeathFailLabel: t('progDeathFailLabel'),
            progDyingLabel: t('progDyingLabel'),
            progWoundedLabel: t('progWoundedLabel'),
            progAttunementHeading: t('progAttunementHeading'),
            progAttunementPlaceholder: t('progAttunementPlaceholder'),
            progAddItemBtn: t('progAddItemBtn'),
            progCocDevHeading: t('progCocDevHeading'),
            progCocRunDevBtn: t('progCocRunDevBtn'),
            progPhobiasHeading: t('progPhobiasHeading'),
            progPhobiaPlaceholder: t('progPhobiaPlaceholder'),
            progDsaApTotalLabel: t('progDsaApTotalLabel'),
            progDsaApSpentLabel: t('progDsaApSpentLabel'),
            progDsaConditionsHeading: t('progDsaConditionsHeading'),
            progGigKarmaLabel: t('progGigKarmaLabel'),
            progGigCashLabel: t('progGigCashLabel'),
            progGigEssenceLabel: t('progGigEssenceLabel'),
            progGigLifestyleLabel: t('progGigLifestyleLabel'),
            progContactsHeading: t('progContactsHeading'),
            progContactNamePlaceholder: t('progContactNamePlaceholder'),
            progContactRolePlaceholder: t('progContactRolePlaceholder'),
            progRollCritInjuryBtn: t('progRollCritInjuryBtn'),
            outcomeLabels: {
              crit_success: t('outcomeLabels.crit_success'),
              extreme_success: t('outcomeLabels.extreme_success'),
              hard_success: t('outcomeLabels.hard_success'),
              success: t('outcomeLabels.success'),
              failure: t('outcomeLabels.failure'),
              crit_failure: t('outcomeLabels.crit_failure'),
              neutral: t('outcomeLabels.neutral'),
            },
          }}
        />
      </Container>
    </div>
  );
}
