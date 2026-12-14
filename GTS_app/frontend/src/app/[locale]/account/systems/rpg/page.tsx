'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import {
  RpgAccountHubView,
  SUPPORTED_RPG_SYSTEMS,
  type RpgSystemId,
  type SavedRpgCharacterSummary,
} from '@gts/ui';
import { useAuth } from '../../../../../context/AuthContext';
import { getBearerHeader } from '../../../../../lib/apiClient';
import { getDocsPageUrl } from '../../../../../lib/legalUrl';

export default function AccountSystemsRpgPage() {
  const locale = useLocale();
  const searchParams = useSearchParams();
  const t = useTranslations('Account.systems.rpg');
  const { token } = useAuth();

  const requestedTab = searchParams.get('tab');
  const initialSystem: RpgSystemId =
    requestedTab && SUPPORTED_RPG_SYSTEMS.includes(requestedTab as RpgSystemId)
      ? (requestedTab as RpgSystemId)
      : 'D&D 5e';

  const [characters, setCharacters] = useState<SavedRpgCharacterSummary[]>([]);

  const loadCharacters = useCallback(async () => {
    const bearer = getBearerHeader(token);
    if (!bearer.Authorization) return;
    try {
      const res = await fetch('/api/rpg/characters', {
        headers: bearer,
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) setCharacters(data);
      }
    } catch {
      // ignore
    }
  }, [token]);

  useEffect(() => {
    loadCharacters();
  }, [loadCharacters]);

  const handleDeleteCharacter = useCallback(
    async (charId: string) => {
      const bearer = getBearerHeader(token);
      if (!bearer.Authorization) return false;
      const res = await fetch(`/api/rpg/characters/${charId}`, {
        method: 'DELETE',
        headers: bearer,
      });
      if (!res.ok) return false;
      await loadCharacters();
      return true;
    },
    [token, loadCharacters]
  );

  return (
    <RpgAccountHubView
      characters={characters}
      initialSystem={initialSystem}
      builderBasePath={`/${locale}/rpg-builder`}
      onDeleteCharacter={handleDeleteCharacter}
      docsHref={getDocsPageUrl(locale, 'companions')}
      docsLabel={t('docsGuide')}
      labels={{
        eyebrow: t('badge'),
        title: t('title'),
        subtitle: t('subtitle'),
        charactersCountSuffix: t('hub.charactersCountSuffix'),
        newCharacterTileTitle: t('hub.newCharacterTileTitle'),
        newCharacterTileSubtitle: t('hub.newCharacterTileSubtitle'),
        openCharacterBtn: t('hub.openCharacterBtn'),
        deleteCharacterBtn: t('hub.deleteCharacterBtn'),
        levelPrefix: t('hub.levelPrefix'),
        hpLabel: t('hub.hpLabel'),
        emptyHint: t('hub.emptyHint'),
        backToRpgHub: t('hub.backToRpgHub'),
      }}
    />
  );
}
