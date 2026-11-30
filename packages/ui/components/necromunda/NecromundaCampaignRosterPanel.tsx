'use client';

import React from 'react';
import {
  WargamingCampaignRosterPanel,
  type WargamingCampaignRosterOption,
} from '../tournament/WargamingCampaignRosterPanel';
import type { UICampaignParticipant } from '../tournament/CampaignCard';
import type { SavedNecromundaGangSummary } from './types';

export interface NecromundaCampaignRosterLabels {
  heading: string;
  linkGangPlaceholder: string;
  noGangLinked: string;
  xpLabel: string;
  scarsLabel: string;
  currencyUnit?: string;
  reputationShort?: string;
}

export interface NecromundaCampaignRosterPanelProps {
  participants: UICampaignParticipant[];
  isParticipant: boolean;
  myGangs?: SavedNecromundaGangSummary[];
  myLinkedGangId?: string | null;
  onLinkMyGang?: (gangId: string | null) => Promise<void> | void;
  labels?: Partial<NecromundaCampaignRosterLabels>;
}

export function NecromundaCampaignRosterPanel({
  participants,
  isParticipant,
  myGangs = [],
  myLinkedGangId = null,
  onLinkMyGang,
  labels,
}: NecromundaCampaignRosterPanelProps) {
  const currency = labels?.currencyUnit || 'Cr';
  const myForces: WargamingCampaignRosterOption[] = myGangs.map((g) => ({
    id: g.id,
    name: g.name,
    subtitle: `${g.house} • ${g.rating} ${currency}`,
  }));

  return (
    <WargamingCampaignRosterPanel
      system="Necromunda"
      participants={participants}
      isParticipant={isParticipant}
      myForces={myForces}
      myLinkedForceId={myLinkedGangId}
      onLinkMyForce={onLinkMyGang}
      labels={{
        heading: labels?.heading || '',
        linkForcePlaceholder: labels?.linkGangPlaceholder || '',
        noForceLinked: labels?.noGangLinked || '',
        xpLabel: labels?.xpLabel || 'XP',
        scarsLabel: labels?.scarsLabel || '',
        ratingUnit: currency,
        treasuryUnit: currency,
        reputationShort: labels?.reputationShort,
      }}
    />
  );
}
