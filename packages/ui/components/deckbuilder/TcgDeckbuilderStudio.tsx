'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Divider,
  Drawer,
  Group,
  Menu,
  Notification,
  Paper,
  Select,
  Stack,
  Text,
  TextInput,
  Tooltip,
} from '@mantine/core';
import {
  IconArrowLeft,
  IconBook2,
  IconCheck,
  IconCopy,
  IconDeviceFloppy,
  IconDownload,
  IconFileImport,
  IconFilePlus,
  IconLink,
  IconMenu2,
  IconTrash,
  IconX,
} from '@tabler/icons-react';
import type { TcgCardItem } from '../companions/TcgCardDatabasePanel';
import { DeckCardBrowserPane } from './DeckCardBrowserPane';
import { DeckCardDetailPane } from './DeckCardDetailPane';
import { DeckImportModal } from './DeckImportModal';
import { DeckVisualBoardPane } from './DeckVisualBoardPane';
import { buildNativeDeckExport, triggerFileDownload } from './deckExport';
import {
  SUPPORTED_TCG_SYSTEMS,
  TCG_FORMAT_SPECS,
  formatDeckAsPlainText,
  getCardLimitInfo,
  getCardTotalCopiesInDeck,
  getFormatSpec,
  validateDeck,
} from './rulesEngine';
import type {
  TcgDeckCardEntry,
  TcgDeckZone,
  TcgDeckbuilderStudioProps,
  TcgSearchFilters,
  TcgSystemId,
} from './types';

export function TcgDeckbuilderStudio({
  savedDecks,
  onSearchCards,
  onSaveDeck,
  onDeleteDeck,
  onImportDeck,
  initialSystem = 'Yu-Gi-Oh!',
  initialDeckId = null,
  lockSystem = false,
  backHref,
  backLabel,
  docsHref,
  docsLabel,
  labels,
}: TcgDeckbuilderStudioProps) {
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [importModalOpen, setImportModalOpen] = useState<boolean>(false);
  const [system, setSystem] = useState<TcgSystemId>(initialSystem);
  const [formatId, setFormatId] = useState<string>(
    (TCG_FORMAT_SPECS[initialSystem] || TCG_FORMAT_SPECS['Yu-Gi-Oh!'])[0].id
  );
  const [activeDeckId, setActiveDeckId] = useState<string | null>(initialDeckId);
  const [deckName, setDeckName] = useState<string>('');
  const [entries, setEntries] = useState<TcgDeckCardEntry[]>([]);
  const [hydratedInitialDeck, setHydratedInitialDeck] = useState<boolean>(false);

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filters, setFilters] = useState<TcgSearchFilters>({ sort: 'new' });
  const [searchResults, setSearchResults] = useState<TcgCardItem[]>([]);
  const [selectedCard, setSelectedCard] = useState<TcgCardItem | null>(null);
  const [searching, setSearching] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(
    null
  );

  const format = useMemo(() => getFormatSpec(system, formatId), [system, formatId]);
  const validation = useMemo(() => validateDeck(entries, format), [entries, format]);

  const runSearch = useCallback(
    async (targetSystem: TcgSystemId, q: string, activeFilters: TcgSearchFilters) => {
      setSearching(true);
      try {
        const res = await onSearchCards(targetSystem, q, {
          ...activeFilters,
          format: format.banlistKey,
        });
        const cards = res.cards || [];
        setSearchResults(cards);
        setSelectedCard((prev) => {
          if (prev && cards.some((c) => c.id === prev.id)) return prev;
          return prev || cards[0] || null;
        });
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    },
    [onSearchCards, format.banlistKey]
  );

  useEffect(() => {
    runSearch(system, searchQuery, filters);
  }, [system, filters, runSearch]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!initialDeckId || hydratedInitialDeck || savedDecks.length === 0) return;
    const found = savedDecks.find((d) => d.id === initialDeckId);
    if (!found) return;
    const sys = SUPPORTED_TCG_SYSTEMS.includes(found.system as TcgSystemId)
      ? (found.system as TcgSystemId)
      : initialSystem;
    setSystem(sys);
    const fmt = getFormatSpec(sys, found.format);
    setFormatId(fmt.id);
    setActiveDeckId(found.id);
    setDeckName(found.name);
    const loadedEntries = Array.isArray(found.entries) ? found.entries : [];
    setEntries(loadedEntries);
    if (loadedEntries.length > 0) {
      setSelectedCard(loadedEntries[0].card);
    }
    setHydratedInitialDeck(true);
  }, [initialDeckId, hydratedInitialDeck, savedDecks, initialSystem]);

  const handleSystemChange = (nextVal: string | null) => {
    if (!nextVal) return;
    const nextSys = nextVal as TcgSystemId;
    setSystem(nextSys);
    const nextFormats = TCG_FORMAT_SPECS[nextSys] || [];
    if (nextFormats.length > 0) {
      setFormatId(nextFormats[0].id);
    }
    setActiveDeckId(null);
    setEntries([]);
    setSearchQuery('');
    setFilters({ sort: 'new' });
    setSelectedCard(null);
    setFeedback(null);
  };

  const handleLoadSavedDeck = (deckId: string | null) => {
    if (!deckId) return;
    const found = savedDecks.find((d) => d.id === deckId);
    if (!found) return;
    const sys = SUPPORTED_TCG_SYSTEMS.includes(found.system as TcgSystemId)
      ? (found.system as TcgSystemId)
      : 'Yu-Gi-Oh!';
    setSystem(sys);
    const fmt = getFormatSpec(sys, found.format);
    setFormatId(fmt.id);
    setActiveDeckId(found.id);
    setDeckName(found.name);
    const loadedEntries = Array.isArray(found.entries) ? found.entries : [];
    setEntries(loadedEntries);
    if (loadedEntries.length > 0) {
      setSelectedCard(loadedEntries[0].card);
    }
    setMenuOpen(false);
    setFeedback(null);
  };

  const handleAddCard = (card: TcgCardItem, targetZone: TcgDeckZone) => {
    const limitInfo = getCardLimitInfo(card, format);
    if (limitInfo.banStatus === 'banned' || limitInfo.banStatus === 'not_legal') {
      return;
    }
    setEntries((prev) => {
      const totalCopies = getCardTotalCopiesInDeck(prev, card);
      if (totalCopies >= limitInfo.max) {
        return prev;
      }

      const zoneRule = format.zones.find((z) => z.zone === targetZone);
      if (
        (targetZone === 'commander' ||
          targetZone === 'leader' ||
          targetZone === 'base' ||
          targetZone === 'hero') &&
        zoneRule?.max === 1
      ) {
        const filtered = prev.filter((e) => e.zone !== targetZone);
        return [...filtered, { card, zone: targetZone, quantity: 1 }];
      }

      const idx = prev.findIndex((e) => e.card.id === card.id && e.zone === targetZone);
      if (idx >= 0) {
        return prev.map((item, i) =>
          i === idx ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { card, zone: targetZone, quantity: 1 }];
    });
  };

  const handleChangeQuantity = (cardId: string, zone: TcgDeckZone, delta: number) => {
    setEntries((prev) => {
      const target = prev.find((e) => e.card.id === cardId && e.zone === zone);
      if (!target) return prev;
      if (delta > 0) {
        const limitInfo = getCardLimitInfo(target.card, format);
        const total = getCardTotalCopiesInDeck(prev, target.card);
        if (total >= limitInfo.max) return prev;
      }
      return prev
        .map((e) =>
          e.card.id === cardId && e.zone === zone
            ? { ...e, quantity: e.quantity + delta }
            : e
        )
        .filter((e) => e.quantity > 0);
    });
  };

  const handleShowRelatedArchetype = (archetype: string) => {
    setSearchQuery('');
    setFilters({ archetype });
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setFilters({ sort: 'new' });
  };

  const handleSave = async () => {
    if (!onSaveDeck) return;
    const trimmed = deckName.trim() || `${system} (${format.id.toUpperCase()})`;
    setSaving(true);
    setFeedback(null);
    try {
      const saved = await onSaveDeck({
        id: activeDeckId,
        name: trimmed,
        system,
        format: format.id,
        is_legal: validation.isValid,
        entries,
      });
      if (saved) {
        setActiveDeckId(saved.id);
        setDeckName(saved.name);
        setFeedback({ kind: 'success', text: labels.savedToast });
      } else {
        setFeedback({ kind: 'error', text: labels.saveErrorToast });
      }
    } catch {
      setFeedback({ kind: 'error', text: labels.saveErrorToast });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!activeDeckId || !onDeleteDeck) return;
    const ok = await onDeleteDeck(activeDeckId);
    if (ok) {
      setActiveDeckId(null);
      setDeckName('');
      setEntries([]);
      setMenuOpen(false);
      setFeedback({ kind: 'success', text: labels.deletedToast });
    }
  };

  const nativeExport = useMemo(
    () => buildNativeDeckExport(system, deckName.trim() || system, entries),
    [system, deckName, entries]
  );

  const handleCopyNativeExport = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(nativeExport.content).catch(() => {});
    }
    setFeedback({ kind: 'success', text: labels.copiedToast });
  };

  const handleCopySecondaryExport = () => {
    if (!nativeExport.secondaryContent) return;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(nativeExport.secondaryContent).catch(() => {});
    }
    setFeedback({ kind: 'success', text: labels.copiedToast });
  };

  const handleDownloadNativeExport = () => {
    const safeName = (deckName.trim() || system)
      .toLowerCase()
      .replace(/[^a-z0-9\-_]+/g, '_')
      .replace(/^_+|_+$/g, '');
    triggerFileDownload(
      `${safeName || 'deck'}.${nativeExport.extension}`,
      nativeExport.content,
      nativeExport.mimeType
    );
  };

  const handleExportText = () => {
    const txt = formatDeckAsPlainText(
      deckName.trim() || system,
      format,
      entries,
      labels.zones
    );
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(txt).catch(() => {});
    }
    setFeedback({ kind: 'success', text: labels.copiedToast });
  };

  const systemOptions = SUPPORTED_TCG_SYSTEMS.map((sys) => ({
    value: sys,
    label: sys,
  }));

  const formatOptions = (TCG_FORMAT_SPECS[system] || []).map((f) => ({
    value: f.id,
    label: labels.formats[f.labelKey] || f.id,
  }));

  const savedDeckOptions = savedDecks
    .filter((d) => (!lockSystem ? true : d.system === system))
    .map((d) => ({
      value: d.id,
      label: `${d.name} (${d.cards_count})`,
    }));

  return (
    <Box className="gts-md-studio-shell">
      {/* Slim Master Duel Top Bar */}
      <Paper px="sm" py="xs" radius="md" className="gts-panel-card gts-md-topbar">
        <Group justify="space-between" align="center" gap="xs" wrap="wrap">
          <Group gap="xs" align="center" wrap="wrap" className="gts-md-topbar-left">
            {backHref && backLabel && (
              <Tooltip label={backLabel}>
                <ActionIcon
                  component="a"
                  href={backHref}
                  size="md"
                  variant="default"
                  aria-label={backLabel}
                >
                  <IconArrowLeft size={16} />
                </ActionIcon>
              </Tooltip>
            )}

            <Badge size="sm" variant="light" color="brandBlue">
              {system}
            </Badge>

            <TextInput
              size="xs"
              placeholder={labels.deckNamePlaceholder}
              value={deckName}
              onChange={(e) => setDeckName(e.currentTarget.value)}
              className="gts-md-deckname-input"
            />

            <Select
              size="xs"
              value={format.id}
              onChange={(val) => val && setFormatId(val)}
              data={formatOptions}
              className="gts-md-format-select"
            />
          </Group>

          <Group gap="xs" align="center" wrap="wrap">
            {docsHref && docsLabel && (
              <Button
                component="a"
                href={docsHref}
                target="_blank"
                rel="noopener noreferrer"
                size="xs"
                variant="default"
                className="gts-btn-ghost"
                leftSection={<IconBook2 size={14} />}
              >
                {docsLabel}
              </Button>
            )}
            {onImportDeck && (
              <Button
                size="xs"
                variant="default"
                leftSection={<IconFileImport size={14} />}
                onClick={() => setImportModalOpen(true)}
              >
                {labels.importBtn || 'Import'}
              </Button>
            )}

            <Menu shadow="md" width={260} position="bottom-end">
              <Menu.Target>
                <Button
                  size="xs"
                  variant="default"
                  disabled={entries.length === 0}
                  leftSection={<IconDownload size={14} />}
                >
                  {labels.exportMenuLabel || 'Export'}
                </Button>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Label>{nativeExport.formatLabel}</Menu.Label>
                <Menu.Item
                  leftSection={<IconCopy size={14} />}
                  onClick={handleCopyNativeExport}
                >
                  {labels.exportCopyNativeBtn || 'Copy Native Format'}
                </Menu.Item>
                <Menu.Item
                  leftSection={<IconDownload size={14} />}
                  onClick={handleDownloadNativeExport}
                >
                  {labels.exportDownloadNativeBtn || `Download .${nativeExport.extension}`}
                </Menu.Item>
                {nativeExport.secondaryContent && (
                  <Menu.Item
                    leftSection={<IconLink size={14} />}
                    onClick={handleCopySecondaryExport}
                  >
                    {labels.exportCopyYdkeBtn || nativeExport.secondaryLabel}
                  </Menu.Item>
                )}
              </Menu.Dropdown>
            </Menu>

            {onSaveDeck && (
              <Button
                size="xs"
                color="brandBlue"
                loading={saving}
                leftSection={<IconDeviceFloppy size={14} />}
                onClick={handleSave}
              >
                {saving ? labels.savingDeckBtn : labels.saveDeckBtn}
              </Button>
            )}

            <Tooltip label={labels.deckMenuTitle || 'Deck Menu'}>
              <ActionIcon
                size="md"
                variant="default"
                onClick={() => setMenuOpen(true)}
                aria-label={labels.deckMenuTitle || 'Deck Menu'}
              >
                <IconMenu2 size={16} />
              </ActionIcon>
            </Tooltip>
          </Group>
        </Group>
      </Paper>

      {feedback && (
        <Notification
          color={feedback.kind === 'success' ? 'teal' : 'red'}
          icon={feedback.kind === 'success' ? <IconCheck size={16} /> : <IconX size={16} />}
          onClose={() => setFeedback(null)}
          withBorder
        >
          {feedback.text}
        </Notification>
      )}

      {/* 3-Pane Master Duel Workspace: Left Detail | Center Deck Board | Right Card Browser */}
      <Box className="gts-md-workspace">
        <DeckCardDetailPane
          card={selectedCard}
          format={format}
          entries={entries}
          onAddCard={handleAddCard}
          onChangeQuantity={handleChangeQuantity}
          onShowRelatedArchetype={handleShowRelatedArchetype}
          labels={labels}
        />

        <DeckVisualBoardPane
          format={format}
          entries={entries}
          validation={validation}
          selectedCardId={selectedCard?.id || null}
          onSelectCard={setSelectedCard}
          onChangeQuantity={handleChangeQuantity}
          labels={labels}
        />

        <DeckCardBrowserPane
          system={system}
          query={searchQuery}
          onQueryChange={setSearchQuery}
          filters={filters}
          onFiltersChange={setFilters}
          onClearFilters={handleClearFilters}
          onSearch={() => runSearch(system, searchQuery, filters)}
          searching={searching}
          results={searchResults}
          format={format}
          entries={entries}
          selectedCardId={selectedCard?.id || null}
          onSelectCard={setSelectedCard}
          onAddCard={handleAddCard}
          labels={labels}
        />
      </Box>

      {/* Slide-out Deck Menu Drawer (Saved Decks, System Switch, Export, Clear, Delete) */}
      <Drawer
        opened={menuOpen}
        onClose={() => setMenuOpen(false)}
        position="right"
        size="sm"
        title={labels.deckMenuTitle || labels.title}
      >
        <Stack gap="md">
          {!lockSystem && (
            <Select
              size="xs"
              label={labels.systemLabel}
              value={system}
              onChange={handleSystemChange}
              data={systemOptions}
            />
          )}

          <Select
            size="xs"
            label={labels.formatLabel}
            value={format.id}
            onChange={(val) => val && setFormatId(val)}
            data={formatOptions}
          />

          <Select
            size="xs"
            label={labels.savedDecksLabel}
            placeholder={labels.savedDecksPlaceholder}
            value={activeDeckId}
            onChange={handleLoadSavedDeck}
            data={savedDeckOptions}
            clearable
          />

          <Divider />

          <Stack gap="xs">
            <Button
              size="xs"
              variant="default"
              fullWidth
              leftSection={<IconFilePlus size={14} />}
              onClick={() => {
                setActiveDeckId(null);
                setDeckName('');
                setEntries([]);
                setMenuOpen(false);
                setFeedback(null);
              }}
            >
              {labels.newDeckBtn}
            </Button>

            <Button
              size="xs"
              variant="default"
              fullWidth
              leftSection={<IconCopy size={14} />}
              onClick={handleExportText}
              disabled={entries.length === 0}
            >
              {labels.exportTextBtn}
            </Button>

            <Button
              size="xs"
              variant="subtle"
              color="gray"
              fullWidth
              onClick={() => {
                setEntries([]);
                setMenuOpen(false);
              }}
              disabled={entries.length === 0}
            >
              {labels.clearDeckBtn}
            </Button>

            {activeDeckId && onDeleteDeck && (
              <Button
                size="xs"
                variant="light"
                color="red"
                fullWidth
                leftSection={<IconTrash size={14} />}
                onClick={handleDelete}
              >
                {labels.deleteDeckBtn}
              </Button>
            )}
          </Stack>

          <Divider />

          <Text size="xs" c="dimmed">
            {labels.subtitle}
          </Text>
        </Stack>
      </Drawer>

      {onImportDeck && (
        <DeckImportModal
          opened={importModalOpen}
          onClose={() => setImportModalOpen(false)}
          system={system}
          onImportDeck={onImportDeck}
          onApplyImported={(importedEntries) => {
            setEntries(importedEntries);
            if (importedEntries.length > 0) {
              setSelectedCard(importedEntries[0].card);
            }
            setFeedback({
              kind: 'success',
              text: labels.importedToast || labels.savedToast,
            });
          }}
          labels={labels}
        />
      )}
    </Box>
  );
}
