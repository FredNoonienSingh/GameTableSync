'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import {
  BattleCompanion40k,
  BattleCompanionMtg,
  CompanionPreviewStudio,
  DEFAULT_30K_OPPONENT_ARMY,
  DEFAULT_30K_PLAYER_ARMY,
  type TcgCardItem,
  type TcgDataSourceItem,
} from '@gts/ui';
import { buildCompanionPreviewLabels } from '@/lib/companionPreviewLabels';

export default function SudoAdminCompanionsPreviewPage() {
  const t = useTranslations('Companions');

  const [sources, setSources] = useState<TcgDataSourceItem[]>([]);
  const [cards, setCards] = useState<TcgCardItem[]>([]);
  const [selectedSystem, setSelectedSystem] = useState<string>('Magic: The Gathering');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sourceMode, setSourceMode] = useState<'live' | 'curated'>('curated');
  const [loadingCards, setLoadingCards] = useState<boolean>(false);

  const fetchSources = useCallback(async () => {
    try {
      const res = await fetch('/api/tcg/sources');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) setSources(data);
      }
    } catch {
      // Fallback handled by component defaults
    }
  }, []);

  const searchCards = useCallback(async (system: string, query: string) => {
    setLoadingCards(true);
    try {
      const params = new URLSearchParams({ system, q: query });
      const res = await fetch(`/api/tcg/cards/search?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setCards(Array.isArray(data.cards) ? data.cards : []);
        setSourceMode(data.source_mode === 'live' ? 'live' : 'curated');
      }
    } finally {
      setLoadingCards(false);
    }
  }, []);

  useEffect(() => {
    fetchSources();
  }, [fetchSources]);

  useEffect(() => {
    searchCards(selectedSystem, '');
  }, [selectedSystem, searchCards]);

  return (
    <CompanionPreviewStudio
      defaultFullscreenDesktop
      wargaming40kSlot={
        <BattleCompanion40k
          playerArmy={{
            playerName: 'CommanderVex',
            metadata: {
              name: 'Black Templars Strike Force',
              system: 'Warhammer 40k',
              faction: 'Black Templars',
              detachment: 'Righteous Crusaders',
              points: 2000,
              points_limit: 2000,
            },
            units: DEFAULT_30K_PLAYER_ARMY.units,
          }}
          opponentArmy={{
            playerName: 'ValkyrieSora',
            metadata: {
              name: 'Aeldari Warhost',
              system: 'Warhammer 40k',
              faction: 'Aeldari',
              detachment: 'Battle Host',
              points: 1995,
              points_limit: 2000,
            },
            units: DEFAULT_30K_OPPONENT_ARMY.units,
          }}
        />
      }
      tcgMtgSlot={
        <BattleCompanionMtg
          players={[
            {
              id: 'p1',
              playerName: 'AtraxaPilot',
              deckName: 'Praetor Proliferate',
              commanderName: "Atraxa, Praetors' Voice",
              colorIdentity: ['W', 'U', 'B', 'G'],
              cards: [],
            },
            {
              id: 'p2',
              playerName: 'KrenkoMob',
              deckName: 'Goblin Swarm',
              commanderName: 'Krenko, Mob Boss',
              colorIdentity: ['R'],
              cards: [],
            },
          ]}
        />
      }
      tcgSources={sources}
      tcgCards={cards}
      tcgSelectedSystem={selectedSystem}
      tcgSearchQuery={searchQuery}
      tcgSourceMode={sourceMode}
      tcgLoading={loadingCards}
      onTcgSystemChange={(sys) => {
        setSelectedSystem(sys);
        setSearchQuery('');
      }}
      onTcgSearchQueryChange={setSearchQuery}
      onTcgSearchSubmit={() => searchCards(selectedSystem, searchQuery)}
      labels={buildCompanionPreviewLabels(t)}
    />
  );
}
