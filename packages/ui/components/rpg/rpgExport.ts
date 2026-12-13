import type { RpgCharacterSheetData, RpgSystemId } from './types';

export function buildRpgGtsJson(
  system: RpgSystemId,
  name: string,
  sheet: RpgCharacterSheetData
): string {
  return JSON.stringify(
    {
      format: 'gametablesync_rpg',
      version: 1,
      system,
      name: name || sheet.roleOrClass || system,
      subtitle: sheet.roleOrClass,
      level: sheet.level,
      sheet,
    },
    null,
    2
  );
}

export function buildRpgFoundryJson(
  system: RpgSystemId,
  name: string,
  sheet: RpgCharacterSheetData
): string {
  const abilities: Record<string, { value: number }> = {};
  for (const attr of sheet.attributes) {
    abilities[attr.key.toLowerCase()] = { value: attr.value };
  }
  const foundryObj = {
    name: name || sheet.roleOrClass || system,
    type: 'character',
    system: {
      abilities,
      attributes: {
        hp: { value: sheet.hpCurrent, max: sheet.hpMax },
        ac: { value: sheet.defenseValue },
      },
      details: {
        class: sheet.roleOrClass,
        race: sheet.ancestryOrOrigin,
        level: sheet.level,
      },
    },
    items: [
      ...sheet.attacks.map((a) => ({
        name: a.name,
        type: 'weapon',
        system: { damage: { parts: [[a.damageFormula, '']] } },
      })),
      ...sheet.abilities.map((ab) => ({
        name: ab.name,
        type: 'feat',
        system: { description: { value: ab.description } },
      })),
    ],
  };
  return JSON.stringify(foundryObj, null, 2);
}

export function buildRpgMarkdownSheet(
  system: RpgSystemId,
  name: string,
  sheet: RpgCharacterSheetData
): string {
  const lines: string[] = [
    `# ${name || sheet.roleOrClass || system} (${system})`,
    `**${sheet.roleOrClass}**${sheet.ancestryOrOrigin ? ` • ${sheet.ancestryOrOrigin}` : ''} • ${system === 'DSA 5' ? `${sheet.level} AP` : `Lv. ${sheet.level}`}`,
    '',
    `## Vitals`,
    `- **HP:** ${sheet.hpCurrent} / ${sheet.hpMax}`,
    `- **${sheet.defenseLabel || 'AC'}:** ${sheet.defenseValue}`,
    ...sheet.resources.map((r) => `- **${r.label}:** ${r.current} / ${r.max}`),
    '',
    `## Attributes`,
    sheet.attributes.map((a) => `**${a.label}:** ${a.value}`).join(' | '),
    '',
  ];

  if (sheet.skills.length > 0) {
    lines.push('## Skills / Talents');
    sheet.skills.forEach((s) => {
      lines.push(`- **${s.name}** (${s.attrKey}): ${s.value}`);
    });
    lines.push('');
  }

  if (sheet.attacks.length > 0) {
    lines.push('## Attacks & Weapons');
    sheet.attacks.forEach((a) => {
      lines.push(`- **${a.name}** (${a.attackValue}) — ${a.damageFormula}${a.notes ? ` *(${a.notes})*` : ''}`);
    });
    lines.push('');
  }

  if (sheet.abilities.length > 0) {
    lines.push('## Spells & Abilities');
    sheet.abilities.forEach((ab) => {
      lines.push(`- **${ab.name}**${ab.cost ? ` [${ab.cost}]` : ''}: ${ab.description}`);
    });
    lines.push('');
  }

  if (sheet.equipment) {
    lines.push('## Equipment', sheet.equipment, '');
  }
  if (sheet.notes) {
    lines.push('## Notes', sheet.notes, '');
  }
  return lines.join('\n');
}
