'use client';

import { useTranslations } from 'next-intl';
import {
  IconListCheck,
  IconSwords,
  IconMap2,
  IconTrophy,
  IconCalendarEvent,
  IconBrandDiscord,
} from '@tabler/icons-react';
import {
  Section,
  SubSection,
  FallingD6Graphic,
  HobbyEssentialsGraphic,
} from '@gts/ui';

export function WargamingTab() {
  const t = useTranslations('PlayersPage.wargaming');

  return (
    <>
      <Section
        badge={t('arsenal.badge')}
        title={t('arsenal.title')}
        description={t('arsenal.description')}
        graphicSlot={(progress) => <FallingD6Graphic progress={progress} />}
      >
        <SubSection
          icon={<IconSwords size={20} />}
          title={t('arsenal.subMatchmaking.title')}
          description={t('arsenal.subMatchmaking.description')}
        />
        <SubSection
          icon={<IconListCheck size={20} />}
          title={t('arsenal.subListViewer.title')}
          description={t('arsenal.subListViewer.description')}
        />
        <SubSection
          icon={<IconMap2 size={20} />}
          title={t('arsenal.subCrusade.title')}
          description={t('arsenal.subCrusade.description')}
        />
      </Section>

      <Section
        reverse
        badge={t('competitive.badge')}
        title={t('competitive.title')}
        description={t('competitive.description')}
        graphicSlot={(progress) => <HobbyEssentialsGraphic progress={progress} />}
      >
        <SubSection
          icon={<IconTrophy size={20} />}
          title={t('competitive.subElo.title')}
          description={t('competitive.subElo.description')}
        />
        <SubSection
          icon={<IconCalendarEvent size={20} />}
          title={t('competitive.subTournaments.title')}
          description={t('competitive.subTournaments.description')}
        />
        <SubSection
          icon={<IconBrandDiscord size={20} />}
          title={t('competitive.subDiscord.title')}
          description={t('competitive.subDiscord.description')}
        />
      </Section>
    </>
  );
}
