import type { TcgDeckCardEntry, TcgSystemId } from './types';

export interface NativeDeckExport {
  formatLabel: string;
  extension: string;
  mimeType: string;
  content: string;
  secondaryLabel?: string;
  secondaryContent?: string;
}

function encodeYdkeSection(ids: number[]): string {
  if (ids.length === 0) return '';
  const buffer = new ArrayBuffer(ids.length * 4);
  const view = new DataView(buffer);
  ids.forEach((id, idx) => {
    view.setUint32(idx * 4, id >>> 0, true);
  });
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return typeof btoa !== 'undefined' ? btoa(binary) : '';
}

export function buildNativeDeckExport(
  system: TcgSystemId,
  deckName: string,
  entries: TcgDeckCardEntry[]
): NativeDeckExport {
  if (system === 'Yu-Gi-Oh!') {
    const mainIds: number[] = [];
    const extraIds: number[] = [];
    const sideIds: number[] = [];
    for (const e of entries) {
      const numericId = Number.parseInt(String(e.card.id), 10);
      if (Number.isNaN(numericId)) continue;
      for (let i = 0; i < e.quantity; i += 1) {
        if (e.zone === 'extra') extraIds.push(numericId);
        else if (e.zone === 'side') sideIds.push(numericId);
        else mainIds.push(numericId);
      }
    }
    const ydkLines = [
      '#created by GameTableSync',
      '#main',
      ...mainIds.map(String),
      '#extra',
      ...extraIds.map(String),
      '!side',
      ...sideIds.map(String),
    ];
    const ydkeUri = `ydke://${encodeYdkeSection(mainIds)}!${encodeYdkeSection(extraIds)}!${encodeYdkeSection(sideIds)}!`;
    return {
      formatLabel: '.ydk (YGOPRODeck / EDOPro / DuelingBook)',
      extension: 'ydk',
      mimeType: 'text/plain;charset=utf-8',
      content: ydkLines.join('\n'),
      secondaryLabel: 'ydke:// Link',
      secondaryContent: ydkeUri,
    };
  }

  if (system === 'Magic: The Gathering') {
    const lines: string[] = [];
    const commanders = entries.filter((e) => e.zone === 'commander');
    const main = entries.filter((e) => e.zone === 'main');
    const side = entries.filter((e) => e.zone === 'side');
    if (commanders.length > 0) {
      lines.push('Commander');
      commanders.forEach((e) => lines.push(`${e.quantity} ${e.card.name}`));
      lines.push('');
    }
    lines.push('Deck');
    main.forEach((e) => lines.push(`${e.quantity} ${e.card.name}`));
    if (side.length > 0) {
      lines.push('');
      lines.push('Sideboard');
      side.forEach((e) => lines.push(`${e.quantity} ${e.card.name}`));
    }
    return {
      formatLabel: 'MTGA / Moxfield (.txt)',
      extension: 'txt',
      mimeType: 'text/plain;charset=utf-8',
      content: lines.join('\n'),
    };
  }

  if (system === 'Pokémon TCG') {
    const pokemon = entries.filter((e) => (e.card.card_type || '').toLowerCase() === 'pokemon');
    const trainers = entries.filter((e) => (e.card.card_type || '').toLowerCase() === 'trainer');
    const energy = entries.filter((e) => (e.card.card_type || '').toLowerCase() === 'energy');
    const other = entries.filter(
      (e) => !['pokemon', 'trainer', 'energy'].includes((e.card.card_type || '').toLowerCase())
    );
    const sum = (list: TcgDeckCardEntry[]) => list.reduce((acc, e) => acc + e.quantity, 0);
    const fmtLine = (e: TcgDeckCardEntry) => {
      const idParts = String(e.card.id).split('-');
      if (idParts.length >= 2) {
        return `${e.quantity} ${e.card.name} ${idParts[0].toUpperCase()} ${idParts.slice(1).join('-')}`;
      }
      return `${e.quantity} ${e.card.name}`;
    };
    const lines: string[] = [];
    if (pokemon.length + other.length > 0) {
      lines.push(`Pokémon: ${sum(pokemon) + sum(other)}`);
      [...pokemon, ...other].forEach((e) => lines.push(fmtLine(e)));
      lines.push('');
    }
    if (trainers.length > 0) {
      lines.push(`Trainer: ${sum(trainers)}`);
      trainers.forEach((e) => lines.push(fmtLine(e)));
      lines.push('');
    }
    if (energy.length > 0) {
      lines.push(`Energy: ${sum(energy)}`);
      energy.forEach((e) => lines.push(fmtLine(e)));
      lines.push('');
    }
    lines.push(`Total Cards: ${sum(entries)}`);
    return {
      formatLabel: 'PTCGL / Limitless (.txt)',
      extension: 'txt',
      mimeType: 'text/plain;charset=utf-8',
      content: lines.join('\n'),
    };
  }

  if (system === 'One Piece Card Game') {
    const lines = entries.map((e) => `${e.quantity}x${e.card.id}`);
    return {
      formatLabel: 'OPTCGSim (.txt)',
      extension: 'txt',
      mimeType: 'text/plain;charset=utf-8',
      content: lines.join('\n'),
    };
  }

  if (system === 'Lorcana') {
    const lines = entries.map(
      (e) => `${e.quantity} ${e.card.name.replace(/\s+—\s+/g, ' - ')}`
    );
    return {
      formatLabel: 'Dreamborn.ink (.txt)',
      extension: 'txt',
      mimeType: 'text/plain;charset=utf-8',
      content: lines.join('\n'),
    };
  }

  if (system === 'Flesh and Blood') {
    const lines: string[] = [`Name: ${deckName || 'GameTableSync Deck'}`];
    const hero = entries.find((e) => e.zone === 'hero');
    if (hero) lines.push(`Hero: ${hero.card.name}`);
    lines.push('');
    entries
      .filter((e) => e.zone !== 'hero')
      .forEach((e) => {
        const col = (e.card.colors || [])[0];
        lines.push(`${e.quantity} ${e.card.name}${col ? ` (${col.toLowerCase()})` : ''}`);
      });
    return {
      formatLabel: 'Fabrary (.txt)',
      extension: 'txt',
      mimeType: 'text/plain;charset=utf-8',
      content: lines.join('\n'),
    };
  }

  // Star Wars: Unlimited (SWUDB JSON)
  const leader = entries.find((e) => e.zone === 'leader');
  const base = entries.find((e) => e.zone === 'base');
  const toSwuId = (id: string) => id.replace('-', '_');
  const jsonObj = {
    metadata: { name: deckName || 'GameTableSync Deck', author: 'GameTableSync' },
    leader: leader ? { id: toSwuId(leader.card.id), count: 1 } : null,
    base: base ? { id: toSwuId(base.card.id), count: 1 } : null,
    deck: entries
      .filter((e) => e.zone === 'main')
      .map((e) => ({ id: toSwuId(e.card.id), count: e.quantity })),
    sideboard: entries
      .filter((e) => e.zone === 'side')
      .map((e) => ({ id: toSwuId(e.card.id), count: e.quantity })),
  };
  return {
    formatLabel: 'SWUDB (.json)',
    extension: 'json',
    mimeType: 'application/json;charset=utf-8',
    content: JSON.stringify(jsonObj, null, 2),
  };
}

export function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
