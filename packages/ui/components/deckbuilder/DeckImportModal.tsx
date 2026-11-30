'use client';

import React, { useRef, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Group,
  Modal,
  Stack,
  Text,
  Textarea,
} from '@mantine/core';
import {
  IconAlertTriangle,
  IconFileImport,
  IconUpload,
} from '@tabler/icons-react';
import type {
  TcgDeckCardEntry,
  TcgDeckbuilderLabels,
  TcgSystemId,
} from './types';

export interface DeckImportResult {
  entries: TcgDeckCardEntry[];
  unmatched: string[];
  detected_format?: string;
}

export interface DeckImportModalProps {
  opened: boolean;
  onClose: () => void;
  system: TcgSystemId;
  onImportDeck: (system: TcgSystemId, rawText: string) => Promise<DeckImportResult>;
  onApplyImported: (entries: TcgDeckCardEntry[]) => void;
  labels: TcgDeckbuilderLabels;
}

function getFormatHint(system: TcgSystemId): { formats: string; example: string } {
  if (system === 'Yu-Gi-Oh!') {
    return {
      formats: '.ydk, ydke://, Text',
      example: '#main\n89631139\n89631139\n89631139\n#extra\n86066372',
    };
  }
  if (system === 'Magic: The Gathering') {
    return {
      formats: 'Moxfield, Archidekt, MTGA, MTGO (.txt / .dec)',
      example: 'Deck\n4 Lightning Bolt (STA) 42\n2 Counterspell (MH2) 267\n\nSideboard\n2 Negate (M20) 69',
    };
  }
  if (system === 'Pokémon TCG') {
    return {
      formats: 'PTCGL, Limitless TCG, RK9 (.txt)',
      example: 'Pokémon: 4\n2 Charizard ex OBF 125\n2 Pidgeot ex OBF 164\n\nTrainer: 4\n4 Rare Candy SVI 191',
    };
  }
  if (system === 'One Piece Card Game') {
    return {
      formats: 'OPTCGSim (.txt / JSON)',
      example: '1xOP01-001\n4xOP01-016\n4xOP01-025',
    };
  }
  if (system === 'Lorcana') {
    return {
      formats: 'Dreamborn.ink (.txt)',
      example: '4 Elsa - Spirit of Winter\n4 A Whole New World',
    };
  }
  if (system === 'Flesh and Blood') {
    return {
      formats: 'Fabrary (.txt)',
      example: 'Hero: Bravo, Showstopper\n3 Command and Conquer (red)\n3 Tear Asunder (blue)',
    };
  }
  return {
    formats: 'SWUDB (.json), Melee.gg (.txt)',
    example: '1 Sabine Wren (SOR) 014\n3 Millennium Falcon (SOR) 193',
  };
}

export function DeckImportModal({
  opened,
  onClose,
  system,
  onImportDeck,
  onApplyImported,
  labels,
}: DeckImportModalProps) {
  const [rawText, setRawText] = useState('');
  const [loading, setLoading] = useState(false);
  const [unmatched, setUnmatched] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const hint = getFormatHint(system);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.currentTarget.files?.[0];
    if (!file) return;
    try {
      const txt = await file.text();
      setRawText(txt);
      setErrorMsg(null);
      setUnmatched([]);
    } catch {
      setErrorMsg(labels.importErrorMsg || 'Could not read file.');
    } finally {
      e.currentTarget.value = '';
    }
  };

  const handleSubmit = async () => {
    const trimmed = rawText.trim();
    if (!trimmed) return;
    setLoading(true);
    setErrorMsg(null);
    setUnmatched([]);
    try {
      const res = await onImportDeck(system, trimmed);
      if (res.entries.length === 0) {
        setUnmatched(res.unmatched || []);
        setErrorMsg(labels.importEmptyMsg || 'No matching cards found.');
        return;
      }
      onApplyImported(res.entries);
      if (res.unmatched && res.unmatched.length > 0) {
        setUnmatched(res.unmatched);
      } else {
        setRawText('');
        onClose();
      }
    } catch {
      setErrorMsg(labels.importErrorMsg || 'Import failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={`${labels.importModalTitle || 'Import Deck'} — ${system}`}
      size="lg"
      centered
    >
      <Stack gap="sm">
        <Group justify="space-between" align="center" wrap="wrap" gap="xs">
          <Badge size="sm" variant="light" color="cyan">
            {hint.formats}
          </Badge>

          <input
            ref={fileInputRef}
            type="file"
            accept=".ydk,.txt,.dec,.json"
            onChange={handleFileChange}
            hidden
          />
          <Button
            size="xs"
            variant="default"
            leftSection={<IconUpload size={14} />}
            onClick={() => fileInputRef.current?.click()}
          >
            {labels.importFileBtn || 'Upload File (.ydk / .txt / .json)'}
          </Button>
        </Group>

        <Textarea
          minRows={8}
          maxRows={14}
          autosize
          placeholder={hint.example}
          value={rawText}
          onChange={(e) => setRawText(e.currentTarget.value)}
        />

        {errorMsg && (
          <Alert color="red" icon={<IconAlertTriangle size={15} />}>
            <Text size="xs">{errorMsg}</Text>
          </Alert>
        )}

        {unmatched.length > 0 && (
          <Alert
            color="yellow"
            icon={<IconAlertTriangle size={15} />}
            title={labels.importUnmatchedTitle || 'Some lines could not be matched'}
          >
            <Text size="xs">{unmatched.slice(0, 12).join(', ')}</Text>
          </Alert>
        )}

        <Group justify="flex-end" gap="xs">
          <Button size="xs" variant="subtle" color="gray" onClick={onClose}>
            {labels.importCloseBtn || 'Close'}
          </Button>
          <Button
            size="xs"
            color="brandBlue"
            loading={loading}
            disabled={!rawText.trim()}
            leftSection={<IconFileImport size={14} />}
            onClick={handleSubmit}
          >
            {labels.importSubmitBtn || 'Import Decklist'}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
