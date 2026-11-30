'use client';

import React, { useRef, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Divider,
  Group,
  Modal,
  Stack,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core';
import {
  IconAlertTriangle,
  IconFileImport,
  IconUpload,
} from '@tabler/icons-react';
import type {
  RpgCharacterSheetData,
  RpgStudioLabels,
  RpgSystemId,
} from './types';

export interface RpgImportResult {
  name: string;
  system: RpgSystemId;
  subtitle: string;
  level: number;
  sheet: RpgCharacterSheetData;
  detected_format?: string;
}

export interface RpgImportModalProps {
  opened: boolean;
  onClose: () => void;
  system: RpgSystemId;
  onImportCharacter: (payload: {
    system: RpgSystemId;
    rawJson?: string;
    pathbuilderId?: string;
  }) => Promise<RpgImportResult>;
  onApplyImported: (result: RpgImportResult) => void;
  labels: RpgStudioLabels;
}

function getSupportedFormatBadge(system: RpgSystemId): string {
  if (system === 'Pathfinder 2e') return 'Pathbuilder 2e (.json / ID), GameTableSync JSON';
  if (system === 'DSA 5') return 'Optolith (.json), GameTableSync JSON';
  if (system === 'Call of Cthulhu 7e') return "The Dhole's House (.json), GameTableSync JSON";
  if (system === 'D&D 5e') return 'Foundry VTT dnd5e Actor (.json), GameTableSync JSON';
  if (system === 'Shadowrun') return 'Chummer5 / Genesis (.json), GameTableSync JSON';
  return 'Cyberpunk RED Companion (.json), GameTableSync JSON';
}

export function RpgImportModal({
  opened,
  onClose,
  system,
  onImportCharacter,
  onApplyImported,
  labels,
}: RpgImportModalProps) {
  const [rawJson, setRawJson] = useState('');
  const [pathbuilderId, setPathbuilderId] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.currentTarget.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      setRawJson(text);
      setErrorMsg(null);
    } catch {
      setErrorMsg(labels.importErrorMsg || 'Could not read file.');
    } finally {
      e.currentTarget.value = '';
    }
  };

  const handleSubmit = async () => {
    const trimmedJson = rawJson.trim();
    const trimmedPb = pathbuilderId.trim();
    if (!trimmedJson && !trimmedPb) return;

    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await onImportCharacter({
        system,
        rawJson: trimmedJson || undefined,
        pathbuilderId: trimmedPb || undefined,
      });
      onApplyImported(res);
      setRawJson('');
      setPathbuilderId('');
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error && err.message
          ? err.message
          : labels.importErrorMsg || 'Import failed.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={`${labels.importModalTitle || 'Import Character'} — ${system}`}
      size="lg"
      centered
    >
      <Stack gap="sm">
        <Group justify="space-between" align="center" wrap="wrap" gap="xs">
          <Badge size="sm" variant="light" color="cyan">
            {getSupportedFormatBadge(system)}
          </Badge>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileUpload}
            hidden
          />
          <Button
            size="xs"
            variant="default"
            leftSection={<IconUpload size={14} />}
            onClick={() => fileInputRef.current?.click()}
          >
            {labels.importFileBtn || 'Upload .json File'}
          </Button>
        </Group>

        {system === 'Pathfinder 2e' && (
          <>
            <TextInput
              size="xs"
              label={labels.pathbuilderIdLabel || 'Pathbuilder 2e JSON ID'}
              placeholder="e.g. 123456"
              value={pathbuilderId}
              onChange={(e) => setPathbuilderId(e.currentTarget.value)}
            />
            <Divider label="JSON" labelPosition="center" />
          </>
        )}

        <Textarea
          minRows={8}
          maxRows={14}
          autosize
          placeholder="{ ... }"
          value={rawJson}
          onChange={(e) => setRawJson(e.currentTarget.value)}
        />

        {errorMsg && (
          <Alert color="red" icon={<IconAlertTriangle size={15} />}>
            <Text size="xs">{errorMsg}</Text>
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
            disabled={!rawJson.trim() && !pathbuilderId.trim()}
            leftSection={<IconFileImport size={14} />}
            onClick={handleSubmit}
          >
            {labels.importSubmitBtn || 'Import Character'}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
