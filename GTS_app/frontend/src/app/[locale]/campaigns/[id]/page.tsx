'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { Alert, Center, Loader, Stack } from '@mantine/core';
import { IconAlertTriangle, IconCheck } from '@tabler/icons-react';
import {
  CampaignArchetype,
  CampaignDetailView,
  type CampaignEditorSessionPayload,
  type CampaignEditorUpdatePayload,
  type SavedNecromundaGangSummary,
  type SavedRpgCharacterSummary,
  type UICampaign,
  type WargamingCampaignRosterOption,
} from '@gts/ui';
import { useAuth } from '../../../../context/AuthContext';
import { authHeaders } from '../../../../lib/apiClient';

export default function CampaignDetailPage() {
  const params = useParams();
  const campaignId = String(params?.id || '');
  const locale = useLocale();
  const t = useTranslations('Campaigns');
  const tShare = useTranslations('Share');
  const { token, user, openLogin } = useAuth();

  const [campaign, setCampaign] = useState<UICampaign | null>(null);
  const [myRpgCharacters, setMyRpgCharacters] = useState<SavedRpgCharacterSummary[]>([]);
  const [myNecromundaGangs, setMyNecromundaGangs] = useState<SavedNecromundaGangSummary[]>([]);
  const [myWargamingForces, setMyWargamingForces] = useState<WargamingCampaignRosterOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [editorSubmitting, setEditorSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ tone: 'success' | 'danger'; msg: string } | null>(null);

  const loadCampaign = useCallback(async () => {
    if (!campaignId) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/campaigns/${campaignId}`, {
        headers: authHeaders(token),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setErrorMsg(data.msg || t('detail.notFound'));
        setCampaign(null);
        return;
      }
      setCampaign(await res.json());
    } catch {
      setErrorMsg(t('detail.loadError'));
    } finally {
      setLoading(false);
    }
  }, [campaignId, token, t]);

  useEffect(() => {
    loadCampaign();
  }, [loadCampaign]);

  useEffect(() => {
    if (!token) return;
    if (campaign?.category === 'rpg') {
      fetch('/api/rpg/characters', { headers: authHeaders(token) })
        .then((res) => (res.ok ? res.json() : []))
        .then((data) => {
          if (Array.isArray(data)) setMyRpgCharacters(data);
        })
        .catch(() => {});
    }
    if (campaign?.category === 'wargaming' || (campaign?.system || '').toLowerCase().includes('necromunda')) {
      Promise.all([
        fetch('/api/wargaming/forces', { headers: authHeaders(token) }).then((r) => (r.ok ? r.json() : [])),
        fetch('/api/armylists', { headers: authHeaders(token) }).then((r) => (r.ok ? r.json() : [])),
      ])
        .then(([forcesData, rostersData]) => {
          const opts: WargamingCampaignRosterOption[] = [];
          if (Array.isArray(forcesData)) {
            for (const f of forcesData) {
              opts.push({
                id: f.id,
                name: f.name,
                subtitle: `${f.faction || f.system || ''} • ${f.rating || 0}`,
              });
            }
          }
          if (Array.isArray(rostersData)) {
            for (const r of rostersData) {
              opts.push({
                id: r.id,
                name: r.name,
                subtitle: `${r.system || ''} • ${r.points || 0}`,
              });
            }
          }
          setMyWargamingForces(opts);
        })
        .catch(() => {});
    }
    if ((campaign?.system || '').toLowerCase().includes('necromunda')) {
      fetch('/api/wargaming/gangs', { headers: authHeaders(token) })
        .then((res) => (res.ok ? res.json() : []))
        .then((data) => {
          if (Array.isArray(data)) setMyNecromundaGangs(data);
        })
        .catch(() => {});
    }
  }, [token, campaign?.category, campaign?.system]);

  const myParticipantRow = user?.id
    ? (campaign?.participants || []).find((p) => String(p.user_id) === String(user.id))
    : undefined;

  const handleLinkMyCharacter = async (characterId: string | null) => {
    if (!token || !campaignId) return;
    const res = await fetch(`/api/campaigns/${campaignId}/my-character`, {
      method: 'PUT',
      headers: authHeaders(token),
      body: JSON.stringify({ character_id: characterId }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.campaign) {
      setCampaign(data.campaign);
      setBanner({ tone: 'success', msg: t('actionSuccess') });
    } else if (!res.ok) {
      setBanner({ tone: 'danger', msg: data.msg || t('actionError') });
    }
  };

  const handleCreateJournalEntry = async (payload: {
    entry_type: 'gm_chronicle' | 'mission_log';
    chapter_number: number;
    title: string;
    body: string;
    image_url?: string | null;
  }) => {
    if (!token || !campaignId) return false;
    const res = await fetch(`/api/campaigns/${campaignId}/journal`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.campaign) {
      setCampaign(data.campaign);
      setBanner({ tone: 'success', msg: t('actionSuccess') });
      return true;
    }
    setBanner({ tone: 'danger', msg: data.msg || t('actionError') });
    return false;
  };

  const handleDeleteJournalEntry = async (entryId: string) => {
    if (!token || !campaignId) return;
    const res = await fetch(`/api/campaigns/${campaignId}/journal/${entryId}`, {
      method: 'DELETE',
      headers: authHeaders(token),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.campaign) {
      setCampaign(data.campaign);
      setBanner({ tone: 'success', msg: t('actionSuccess') });
    }
  };

  const handleSaveArchetypeState = async (payload: {
    archetype: CampaignArchetype;
    state_data: Record<string, any>;
  }) => {
    if (!token || !campaignId) return false;
    const res = await fetch(`/api/campaigns/${campaignId}/archetype-state`, {
      method: 'PUT',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.campaign) {
      setCampaign(data.campaign);
      setBanner({ tone: 'success', msg: t('actionSuccess') });
      return true;
    }
    setBanner({ tone: 'danger', msg: data.msg || t('actionError') });
    return false;
  };

  const isParticipant = Boolean(
    user?.id && (campaign?.participants || []).some((p) => String(p.user_id) === String(user.id))
  );

  const canEdit = Boolean(
    campaign?.can_edit ||
      (user?.id && campaign?.dm_id && String(campaign.dm_id) === String(user.id))
  );

  const handleToggleParticipation = async (id: string, join: boolean) => {
    if (!token) {
      openLogin();
      return;
    }
    const res = await fetch(`/api/campaigns/${id}/join`, {
      method: join ? 'POST' : 'DELETE',
      headers: authHeaders(token),
      body: join ? JSON.stringify({}) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    setBanner({
      tone: res.ok ? 'success' : 'danger',
      msg: data.msg || (res.ok ? t('actionSuccess') : t('actionError')),
    });
    if (res.ok) {
      await loadCampaign();
    }
  };

  const handleUpdateCampaign = async (id: string, payload: CampaignEditorUpdatePayload) => {
    if (!token) return false;
    setEditorSubmitting(true);
    setBanner(null);
    try {
      const res = await fetch(`/api/campaigns/${id}`, {
        method: 'PUT',
        headers: authHeaders(token),
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      setBanner({
        tone: res.ok ? 'success' : 'danger',
        msg: data.msg || (res.ok ? t('actionSuccess') : t('actionError')),
      });
      if (res.ok) {
        if (data.campaign) setCampaign(data.campaign);
        else await loadCampaign();
        return true;
      }
      return false;
    } finally {
      setEditorSubmitting(false);
    }
  };

  const handleAddSession = async (id: string, payload: CampaignEditorSessionPayload) => {
    if (!token) return false;
    setEditorSubmitting(true);
    setBanner(null);
    try {
      const res = await fetch(`/api/campaigns/${id}/sessions`, {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      setBanner({
        tone: res.ok ? 'success' : 'danger',
        msg: data.msg || (res.ok ? t('actionSuccess') : t('actionError')),
      });
      if (res.ok) {
        if (data.campaign) setCampaign(data.campaign);
        else await loadCampaign();
        return true;
      }
      return false;
    } finally {
      setEditorSubmitting(false);
    }
  };

  const handleToggleSessionStatus = async (
    id: string,
    sessionId: string,
    nextStatus: 'Scheduled' | 'Completed'
  ) => {
    if (!token) return;
    const res = await fetch(`/api/campaigns/${id}/sessions/${sessionId}`, {
      method: 'PUT',
      headers: authHeaders(token),
      body: JSON.stringify({ status: nextStatus }),
    });
    const data = await res.json().catch(() => ({}));
    setBanner({
      tone: res.ok ? 'success' : 'danger',
      msg: data.msg || (res.ok ? t('actionSuccess') : t('actionError')),
    });
    if (res.ok) {
      if (data.campaign) setCampaign(data.campaign);
      else await loadCampaign();
    }
  };

  const handleDeleteSession = async (id: string, sessionId: string) => {
    if (!token) return;
    const res = await fetch(`/api/campaigns/${id}/sessions/${sessionId}`, {
      method: 'DELETE',
      headers: authHeaders(token),
    });
    const data = await res.json().catch(() => ({}));
    setBanner({
      tone: res.ok ? 'success' : 'danger',
      msg: data.msg || (res.ok ? t('actionSuccess') : t('actionError')),
    });
    if (res.ok) {
      if (data.campaign) setCampaign(data.campaign);
      else await loadCampaign();
    }
  };

  if (loading) {
    return (
      <Center py="xl">
        <Loader size="md" />
      </Center>
    );
  }

  if (errorMsg || !campaign) {
    return (
      <Alert className="gts-alert" data-tone="danger" icon={<IconAlertTriangle size={18} />}>
        {errorMsg || t('detail.notFound')}
      </Alert>
    );
  }

  return (
    <Stack gap="md">
      {banner && (
        <Alert
          className="gts-alert"
          data-tone={banner.tone}
          icon={banner.tone === 'success' ? <IconCheck size={18} /> : <IconAlertTriangle size={18} />}
          withCloseButton
          onClose={() => setBanner(null)}
        >
          {banner.msg}
        </Alert>
      )}

      <CampaignDetailView
        campaign={campaign}
        locale={locale}
        isAuthenticated={Boolean(token)}
        isParticipant={isParticipant}
        canEdit={canEdit}
        editorSubmitting={editorSubmitting}
        onJoinClick={(id) => handleToggleParticipation(id, true)}
        onLeaveClick={(id) => handleToggleParticipation(id, false)}
        onUpdateCampaign={handleUpdateCampaign}
        onAddSession={handleAddSession}
        onToggleSessionStatus={handleToggleSessionStatus}
        onDeleteSession={handleDeleteSession}
        myRpgCharacters={myRpgCharacters}
        myNecromundaGangs={myNecromundaGangs}
        myWargamingForces={myWargamingForces}
        myLinkedCharacterId={myParticipantRow?.army_list_id || null}
        onLinkMyCharacter={handleLinkMyCharacter}
        currentUserId={user?.id || null}
        onCreateJournalEntry={handleCreateJournalEntry}
        onDeleteJournalEntry={handleDeleteJournalEntry}
        onSaveArchetypeState={handleSaveArchetypeState}
        archetypeLabels={{
          heading: t('archetypeBoard.heading'),
          saveBoardBtn: t('archetypeBoard.saveBoardBtn'),
          savingBoardBtn: t('archetypeBoard.savingBoardBtn'),
          archetypeNames: {
            [CampaignArchetype.SKIRMISH_LEAGUE]: t('archetypeBoard.archSkirmish'),
            [CampaignArchetype.ARMY_NARRATIVE]: t('archetypeBoard.archArmy'),
            [CampaignArchetype.MISSION_TREE]: t('archetypeBoard.archMissionTree'),
            [CampaignArchetype.RPG_HEROIC_LEVEL]: t('archetypeBoard.archRpgHeroic'),
            [CampaignArchetype.RPG_SKILL_GIG]: t('archetypeBoard.archRpgSkill'),
          },
          phaseLabel: t('archetypeBoard.phaseLabel'),
          syncPlayersBtn: t('archetypeBoard.syncPlayersBtn'),
          winsShort: t('archetypeBoard.winsShort'),
          drawsShort: t('archetypeBoard.drawsShort'),
          lossesShort: t('archetypeBoard.lossesShort'),
          turfOrTdShort: t('archetypeBoard.turfOrTdShort'),
          pointsShort: t('archetypeBoard.pointsShort'),
          supplyCapLabel: t('archetypeBoard.supplyCapLabel'),
          sectorNamePlaceholder: t('archetypeBoard.sectorNamePlaceholder'),
          controllerPlaceholder: t('archetypeBoard.controllerPlaceholder'),
          boonPlaceholder: t('archetypeBoard.boonPlaceholder'),
          addSectorBtn: t('archetypeBoard.addSectorBtn'),
          contestedBadge: t('archetypeBoard.contestedBadge'),
          securedBadge: t('archetypeBoard.securedBadge'),
          nodeCodePlaceholder: t('archetypeBoard.nodeCodePlaceholder'),
          nodeTitlePlaceholder: t('archetypeBoard.nodeTitlePlaceholder'),
          winNextPlaceholder: t('archetypeBoard.winNextPlaceholder'),
          lossNextPlaceholder: t('archetypeBoard.lossNextPlaceholder'),
          winnerBonusPlaceholder: t('archetypeBoard.winnerBonusPlaceholder'),
          addNodeBtn: t('archetypeBoard.addNodeBtn'),
          partyLevelLabel: t('archetypeBoard.partyLevelLabel'),
          partyGoldLabel: t('archetypeBoard.partyGoldLabel'),
          bastionPlaceholder: t('archetypeBoard.bastionPlaceholder'),
          questTitlePlaceholder: t('archetypeBoard.questTitlePlaceholder'),
          questRewardPlaceholder: t('archetypeBoard.questRewardPlaceholder'),
          addQuestBtn: t('archetypeBoard.addQuestBtn'),
          completedBadge: t('archetypeBoard.completedBadge'),
          activeBadge: t('archetypeBoard.activeBadge'),
          threatClockLabel: t('archetypeBoard.threatClockLabel'),
          threatNamePlaceholder: t('archetypeBoard.threatNamePlaceholder'),
          leadTitlePlaceholder: t('archetypeBoard.leadTitlePlaceholder'),
          leadDetailPlaceholder: t('archetypeBoard.leadDetailPlaceholder'),
          addLeadBtn: t('archetypeBoard.addLeadBtn'),
          emptyBoardHint: t('archetypeBoard.emptyBoardHint'),
        }}
        necromundaRosterLabels={{
          heading: t('necromundaRoster.heading'),
          linkGangPlaceholder: t('necromundaRoster.linkGangPlaceholder'),
          noGangLinked: t('necromundaRoster.noGangLinked'),
          xpLabel: t('necromundaRoster.xpLabel'),
          scarsLabel: t('necromundaRoster.scarsLabel'),
        }}
        wargamingRosterLabels={
          (campaign.system || '').toLowerCase().includes('necromunda')
            ? undefined
            : {
                heading: t('wargamingRoster.heading'),
                linkForcePlaceholder: t('wargamingRoster.linkForcePlaceholder'),
                noForceLinked: t('wargamingRoster.noForceLinked'),
                xpLabel: t('wargamingRoster.xpLabel'),
                scarsLabel: t('wargamingRoster.scarsLabel'),
              }
        }
        journalLabels={{
          heading: t('journal.heading'),
          readBookBtn: t('journal.readBookBtn'),
          exportChronicleBtn: t('journal.exportChronicleBtn'),
          gmChronicleBadge: t('journal.gmChronicleBadge'),
          missionLogBadge: t('journal.missionLogBadge'),
          chapterPrefix: t('journal.chapterPrefix'),
          writeHeading: t('journal.writeHeading'),
          titlePlaceholder: t('journal.titlePlaceholder'),
          bodyPlaceholder: t('journal.bodyPlaceholder'),
          uploadImageBtn: t('journal.uploadImageBtn'),
          publishBtn: t('journal.publishBtn'),
          emptyHint: t('journal.emptyHint'),
          bookModalTitle: t('journal.bookModalTitle'),
        }}
        gmScreenLabels={{
          heading: t('gmScreen.heading'),
          partyHeading: t('gmScreen.partyHeading'),
          linkCharacterLabel: t('gmScreen.linkCharacterLabel'),
          linkCharacterPlaceholder: t('gmScreen.linkCharacterPlaceholder'),
          noLinkedCharacter: t('gmScreen.noLinkedCharacter'),
          encounterHeading: t('gmScreen.encounterHeading'),
          roundLabel: t('gmScreen.roundLabel'),
          loadPartyBtn: t('gmScreen.loadPartyBtn'),
          sortInitBtn: t('gmScreen.sortInitBtn'),
          nextTurnBtn: t('gmScreen.nextTurnBtn'),
          resetEncounterBtn: t('gmScreen.resetEncounterBtn'),
          addCombatantNamePlaceholder: t('gmScreen.addCombatantNamePlaceholder'),
          addCombatantBtn: t('gmScreen.addCombatantBtn'),
          conditionsBtn: t('gmScreen.conditionsBtn'),
          emptyEncounterHint: t('gmScreen.emptyEncounterHint'),
        }}
        labels={{
          backToCampaigns: t('detail.backToCampaigns'),
          statusRegistration: t('card.statusRegistration'),
          statusInProgress: t('card.statusInProgress'),
          statusCompleted: t('card.statusCompleted'),
          categoryWargaming: t('wargaming'),
          categoryRpg: t('rpg'),
          venueOnline: t('card.venueOnline'),
          venueInPerson: t('card.venueInPerson'),
          chapterProgress: String(t.raw('card.chapterProgress')),
          joinCta: t('card.joinCta'),
          leaveCta: t('card.leaveCta'),
          fullCta: t('card.fullCta'),
          chaptersTitle: t('detail.chaptersTitle'),
          chapterPrefix: t('detail.chapterPrefix'),
          sessionScheduled: t('detail.sessionScheduled'),
          sessionCompleted: t('detail.sessionCompleted'),
          noSessionsYet: t('detail.noSessionsYet'),
          rosterTitle: t('detail.rosterTitle'),
          noPlayersYet: t('detail.noPlayersYet'),
          editorToggleOpen: t('detail.editorToggleOpen'),
          editorToggleClose: t('detail.editorToggleClose'),
          editorTitle: t('detail.editorTitle'),
          editorNameLabel: t('manager.nameLabel'),
          editorSettingLabel: t('manager.settingLabel'),
          editorCadenceLabel: t('manager.cadenceLabel'),
          editorStatusLabel: t('detail.editorStatusLabel'),
          editorCurrentChapterLabel: t('detail.editorCurrentChapterLabel'),
          editorTotalChaptersLabel: t('manager.totalChaptersLabel'),
          editorDescriptionLabel: t('manager.descriptionLabel'),
          editorSaveCta: t('detail.editorSaveCta'),
          editorAddSessionTitle: t('detail.editorAddSessionTitle'),
          editorSessionChapterLabel: t('manager.sessionChapterLabel'),
          editorSessionTitleLabel: t('manager.sessionTitleLabel'),
          editorSessionDateLabel: t('manager.sessionDateLabel'),
          editorSessionSummaryLabel: t('manager.sessionSummaryLabel'),
          editorAddSessionCta: t('manager.saveSessionCta'),
          editorToggleStatusTooltip: t('detail.editorToggleStatusTooltip'),
          editorDeleteSessionTooltip: t('detail.editorDeleteSessionTooltip'),
          shareLabel: tShare('shareBtn'),
          copiedLabel: tShare('copiedLabel'),
        }}
      />
    </Stack>
  );
}
