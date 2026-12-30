import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const LOCALES = ['de', 'en', 'fr', 'pl'];

function collectLeafEntries(obj, prefix = '', out = new Map()) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      collectLeafEntries(v, key, out);
    } else {
      out.set(key, v);
    }
  }
  return out;
}

function extractPlaceholders(value) {
  if (typeof value !== 'string') return [];
  const matches = value.match(/\{[a-zA-Z0-9_]+\}/g) || [];
  return [...new Set(matches)].sort();
}

function assertCatalogParity(label, filesByLocale) {
  const dePath = filesByLocale.de;
  assert.ok(fs.existsSync(dePath), `[${label}] Ground-truth de file missing: ${dePath}`);
  const deEntries = collectLeafEntries(JSON.parse(fs.readFileSync(dePath, 'utf8')));

  for (const loc of LOCALES) {
    const locPath = filesByLocale[loc];
    assert.ok(fs.existsSync(locPath), `[${label}] Locale file missing for '${loc}': ${locPath}`);
    const entries = collectLeafEntries(JSON.parse(fs.readFileSync(locPath, 'utf8')));

    const missing = [...deEntries.keys()].filter((k) => !entries.has(k));
    const extra = [...entries.keys()].filter((k) => !deEntries.has(k));

    assert.deepEqual(
      missing,
      [],
      `[${label}] '${loc}' is missing keys present in 'de': ${missing.slice(0, 10).join(', ')}`
    );
    assert.deepEqual(
      extra,
      [],
      `[${label}] '${loc}' has extra keys not in 'de': ${extra.slice(0, 10).join(', ')}`
    );

    const placeholderMismatches = [];
    for (const [key, deVal] of deEntries.entries()) {
      const locVal = entries.get(key);
      if (typeof deVal === 'string' && typeof locVal === 'string') {
        const dePh = extractPlaceholders(deVal);
        const locPh = extractPlaceholders(locVal);
        if (JSON.stringify(dePh) !== JSON.stringify(locPh)) {
          placeholderMismatches.push(`${key} (de=${dePh.join(',')}, ${loc}=${locPh.join(',')})`);
        }
      }
    }
    assert.deepEqual(
      placeholderMismatches,
      [],
      `[${label}] '${loc}' placeholder mismatches: ${placeholderMismatches.slice(0, 10).join('; ')}`
    );
  }
}

test('GTS_app/frontend/src/messages has 100% 4-locale key and placeholder parity', () => {
  const dir = path.join(ROOT, 'GTS_app/frontend/src/messages');
  assertCatalogParity('GTS_app/src/messages', {
    de: path.join(dir, 'de.json'),
    en: path.join(dir, 'en.json'),
    fr: path.join(dir, 'fr.json'),
    pl: path.join(dir, 'pl.json'),
  });
});

test('GTS_app/frontend/messages modular namespaces have 100% 4-locale parity', () => {
  const base = path.join(ROOT, 'GTS_app/frontend/messages');
  const deFiles = fs
    .readdirSync(path.join(base, 'de'))
    .filter((f) => f.endsWith('.json'))
    .sort();

  assert.ok(deFiles.length > 0, 'Expected modular namespace JSON files in GTS_app/frontend/messages/de');

  for (const file of deFiles) {
    assertCatalogParity(`GTS_app/messages/${file}`, {
      de: path.join(base, 'de', file),
      en: path.join(base, 'en', file),
      fr: path.join(base, 'fr', file),
      pl: path.join(base, 'pl', file),
    });
  }
});

test('GTS_landingpage/messages modular namespaces have 100% 4-locale parity', () => {
  const base = path.join(ROOT, 'GTS_landingpage/messages');
  const deFiles = fs
    .readdirSync(path.join(base, 'de'))
    .filter((f) => f.endsWith('.json'))
    .sort();

  assert.ok(deFiles.length > 0, 'Expected modular namespace JSON files in GTS_landingpage/messages/de');

  for (const file of deFiles) {
    assertCatalogParity(`GTS_landingpage/messages/${file}`, {
      de: path.join(base, 'de', file),
      en: path.join(base, 'en', file),
      fr: path.join(base, 'fr', file),
      pl: path.join(base, 'pl', file),
    });
  }
});

test('GTS_discord/i18n/locales has 100% 4-locale key and placeholder parity', () => {
  const dir = path.join(ROOT, 'GTS_discord/i18n/locales');
  assertCatalogParity('GTS_discord/i18n', {
    de: path.join(dir, 'de.json'),
    en: path.join(dir, 'en.json'),
    fr: path.join(dir, 'fr.json'),
    pl: path.join(dir, 'pl.json'),
  });
});

test('GTS_app/frontend never calls t(key) without params on ICU placeholder strings', () => {
  const tree = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'GTS_app/frontend/src/messages/de.json'), 'utf8')
  );
  const modularDir = path.join(ROOT, 'GTS_app/frontend/messages/de');
  for (const file of fs.readdirSync(modularDir)) {
    if (file.endsWith('.json')) {
      tree[file.replace(/\.json$/, '')] = JSON.parse(
        fs.readFileSync(path.join(modularDir, file), 'utf8')
      );
    }
  }

  const lookup = (ns, key) => {
    const parts = [...(ns ? ns.split('.') : []), ...key.split('.')];
    let cur = tree;
    for (const part of parts) {
      if (cur && typeof cur === 'object' && part in cur) cur = cur[part];
      else return null;
    }
    return typeof cur === 'string' ? cur : null;
  };

  const walk = (dir, out = []) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full, out);
      else if (entry.name.endsWith('.tsx')) out.push(full);
    }
    return out;
  };

  const useTRe = /const\s+(t[A-Za-z0-9_]*)\s*=\s*useTranslations\(\s*(?:['"]([^'"]+)['"])?\s*\)/g;
  const violations = [];

  for (const file of walk(path.join(ROOT, 'GTS_app/frontend/src'))) {
    const src = fs.readFileSync(file, 'utf8');
    const nsMap = new Map();
    for (const m of src.matchAll(useTRe)) {
      nsMap.set(m[1], m[2] || '');
    }
    if (nsMap.size === 0) continue;

    const lines = src.split('\n');
    lines.forEach((line, idx) => {
      for (const [varName, ns] of nsMap.entries()) {
        const callRe = new RegExp(`\\b${varName}\\(\\s*['"]([a-zA-Z0-9_.-]+)['"]\\s*\\)`, 'g');
        for (const m of line.matchAll(callRe)) {
          const val = lookup(ns, m[1]);
          if (val && /\{[a-zA-Z0-9_]+\}/.test(val)) {
            violations.push(
              `${path.relative(ROOT, file)}:${idx + 1} calls ${varName}('${m[1]}') without params (use ${varName}.raw('${m[1]}') or pass ICU args for "${val}")`
            );
          }
        }
      }
    });
  }

  assert.deepEqual(
    violations,
    [],
    `Unformatted ICU placeholder calls found:\n${violations.join('\n')}`
  );
});
