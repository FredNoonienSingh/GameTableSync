#!/usr/bin/env node
/**
 * GameTableSync Synchronization CLI
 *
 * Checks and orchestrates three sync targets across the monorepo:
 *  1. i18n parity & source drift: German ("de") as ground truth -> en, fr, pl
 *  2. /dev catalog parity: exported @gts/ui components/animations -> GTS_landingpage dev page
 *  3. Documentation parity: Flask endpoints/models & App routes -> DOCUMENTATION.md
 *
 * Commands:
 *   node scripts/gts-sync.mjs audit [--json]
 *   node scripts/gts-sync.mjs mark-hashes
 *   node scripts/gts-sync.mjs trigger
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const TARGET_LOCALES = ['en', 'fr', 'pl'];
const ALL_LOCALES = ['de', ...TARGET_LOCALES];
const HASHES_FILE = path.join(ROOT, 'scripts', '.i18n-hashes.json');

const I18N_GROUPS = [
  {
    name: 'GTS_app root messages',
    type: 'single',
    sourceFile: path.join(ROOT, 'GTS_app/frontend/src/messages/de.json'),
    targetFile: (loc) => path.join(ROOT, `GTS_app/frontend/src/messages/${loc}.json`),
  },
  {
    name: 'GTS_app namespaced messages',
    type: 'dir',
    sourceDir: path.join(ROOT, 'GTS_app/frontend/messages/de'),
    targetDir: (loc) => path.join(ROOT, `GTS_app/frontend/messages/${loc}`),
  },
  {
    name: 'GTS_landingpage messages',
    type: 'dir',
    sourceDir: path.join(ROOT, 'GTS_landingpage/messages/de'),
    targetDir: (loc) => path.join(ROOT, `GTS_landingpage/messages/${loc}`),
  },
];

// Composite internals already mounted inside top-level widgets on /dev
const DEV_INTERNAL_ALLOWLIST = new Set([
  'BattleDiceRollerModal',
  'BattleLandscapeGuard',
  'BattleRosterSidebar',
  'BattleScoreboard',
  'BattleStratagemsLog',
  'BattleTopBar',
  'BattleUnitInspector',
  'BattleEndMatchModal',
  'BattleDiceRollerCard',
  'MtgDecklistModal',
  'MtgPlayerSeatCard',
  'MtgTopBar',
  'PodiumIcons',
  'DEFAULT_40K_SETTINGS',
  'DEFAULT_MTG_SETTINGS',
  'BCMockup',
  'gtsPureLogo',
  'gtsLogo2048',
  'gtsLogoSvg',
  'Assets',
  'MantineProvider',
  'ColorSchemeScript',
  'theme',
]);

function walkFiles(dir, extFilter = null) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, extFilter));
    } else if (!extFilter || entry.name.endsWith(extFilter)) {
      results.push(full);
    }
  }
  return results.sort();
}

function flattenJson(obj, prefix = '', out = {}) {
  if (obj === null || obj === undefined) return out;
  if (typeof obj !== 'object' || Array.isArray(obj)) {
    out[prefix] = obj;
    return out;
  }
  for (const [key, val] of Object.entries(obj)) {
    const nextKey = prefix ? `${prefix}.${key}` : key;
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      flattenJson(val, nextKey, out);
    } else {
      out[nextKey] = val;
    }
  }
  return out;
}

function sha1(val) {
  return crypto.createHash('sha1').update(String(val)).digest('hex');
}

function extractPlaceholders(str) {
  if (typeof str !== 'string') return [];
  const matches = str.match(/\{[a-zA-Z0-9_]+\}/g);
  return matches ? [...new Set(matches)].sort() : [];
}

function loadJsonSafe(filePath) {
  if (!fs.existsSync(filePath)) return { exists: false, data: null, error: null };
  try {
    return { exists: true, data: JSON.parse(fs.readFileSync(filePath, 'utf8')), error: null };
  } catch (err) {
    return { exists: true, data: null, error: err.message };
  }
}

function collectGermanPairs() {
  const pairs = [];
  for (const group of I18N_GROUPS) {
    if (group.type === 'single') {
      pairs.push({
        group: group.name,
        relPath: 'messages.json',
        sourceFile: group.sourceFile,
        targets: Object.fromEntries(TARGET_LOCALES.map((loc) => [loc, group.targetFile(loc)])),
      });
    } else {
      const files = walkFiles(group.sourceDir, '.json');
      for (const file of files) {
        const rel = path.relative(group.sourceDir, file);
        pairs.push({
          group: group.name,
          relPath: rel,
          sourceFile: file,
          targets: Object.fromEntries(
            TARGET_LOCALES.map((loc) => [loc, path.join(group.targetDir(loc), rel)])
          ),
        });
      }
    }
  }
  return pairs;
}

function auditI18n() {
  const prevHashes = loadJsonSafe(HASHES_FILE).data || {};
  const pairs = collectGermanPairs();
  const issues = [];
  let totalSourceKeys = 0;

  for (const pair of pairs) {
    const srcParsed = loadJsonSafe(pair.sourceFile);
    if (!srcParsed.exists || srcParsed.error) {
      issues.push({
        kind: 'source_error',
        file: path.relative(ROOT, pair.sourceFile),
        detail: srcParsed.error || 'Missing German source file',
      });
      continue;
    }

    const srcFlat = flattenJson(srcParsed.data);
    const srcKeys = Object.keys(srcFlat);
    totalSourceKeys += srcKeys.length;
    const relSrc = path.relative(ROOT, pair.sourceFile);

    const changedSourceKeys = srcKeys.filter((k) => {
      const prev = prevHashes[`${relSrc}::${k}`];
      return prev && prev !== sha1(JSON.stringify(srcFlat[k]));
    });

    for (const loc of TARGET_LOCALES) {
      const tgtFile = pair.targets[loc];
      const relTgt = path.relative(ROOT, tgtFile);
      const tgtParsed = loadJsonSafe(tgtFile);

      if (!tgtParsed.exists) {
        issues.push({
          kind: 'missing_file',
          locale: loc,
          sourceFile: relSrc,
          targetFile: relTgt,
          missingKeysCount: srcKeys.length,
        });
        continue;
      }

      if (tgtParsed.error) {
        issues.push({
          kind: 'invalid_json',
          locale: loc,
          targetFile: relTgt,
          detail: tgtParsed.error,
        });
        continue;
      }

      const tgtFlat = flattenJson(tgtParsed.data);
      const missingKeys = srcKeys.filter(
        (k) => !(k in tgtFlat) || (srcFlat[k] !== '' && tgtFlat[k] === '')
      );
      const extraKeys = Object.keys(tgtFlat).filter((k) => !(k in srcFlat));
      const placeholderMismatches = [];

      for (const k of srcKeys) {
        if (!(k in tgtFlat)) continue;
        const srcPh = extractPlaceholders(srcFlat[k]);
        const tgtPh = extractPlaceholders(tgtFlat[k]);
        if (srcPh.join(',') !== tgtPh.join(',')) {
          placeholderMismatches.push({ key: k, expected: srcPh, found: tgtPh });
        }
      }

      if (
        missingKeys.length > 0 ||
        extraKeys.length > 0 ||
        placeholderMismatches.length > 0 ||
        changedSourceKeys.length > 0
      ) {
        issues.push({
          kind: 'locale_drift',
          locale: loc,
          sourceFile: relSrc,
          targetFile: relTgt,
          missingKeys,
          extraKeys,
          changedGermanKeys: changedSourceKeys,
          placeholderMismatches,
        });
      }
    }
  }

  // Verify routing/locale config files include all 4 locales
  const configChecks = [
    {
      file: 'GTS_app/frontend/src/i18n/routing.ts',
      check: (txt) => ALL_LOCALES.every((l) => txt.includes(`'${l}'`)),
    },
    {
      file: 'GTS_app/frontend/src/proxy.ts',
      check: (txt) => ALL_LOCALES.every((l) => txt.includes(l)),
    },
    {
      file: 'GTS_landingpage/src/i18n/routing.ts',
      check: (txt) => ALL_LOCALES.every((l) => txt.includes(`'${l}'`)),
    },
    {
      file: 'GTS_landingpage/src/proxy.ts',
      check: (txt) => ALL_LOCALES.every((l) => txt.includes(l)),
    },
    {
      file: 'packages/ui/components/shared/LanguageSwitcher.tsx',
      check: (txt) => ALL_LOCALES.every((l) => txt.includes(`'${l}'`)),
    },
    {
      file: 'GTS_app/backend/endpoints/auth.py',
      check: (txt) => ALL_LOCALES.every((l) => txt.includes(`"${l}"`)),
    },
  ];

  const configIssues = [];
  for (const cfg of configChecks) {
    const full = path.join(ROOT, cfg.file);
    if (!fs.existsSync(full) || !cfg.check(fs.readFileSync(full, 'utf8'))) {
      configIssues.push(cfg.file);
    }
  }

  return {
    totalGermanFiles: pairs.length,
    totalGermanKeys: totalSourceKeys,
    hasRecordedHashes: Object.keys(prevHashes).length > 0,
    issues,
    configIssues,
  };
}

function extractUiComponentExports() {
  const indexPath = path.join(ROOT, 'packages/ui/index.ts');
  const indexTxt = fs.readFileSync(indexPath, 'utf8');
  const exportedComponents = new Set();

  // Named exports from packages/ui/index.ts (skip `type Foo`)
  const namedRe = /export\s*\{([\s\S]*?)\}\s*from\s*['"]([^'"]+)['"]/g;
  let match;
  while ((match = namedRe.exec(indexTxt)) !== null) {
    const items = match[1].split(',');
    for (const rawItem of items) {
      const clean = rawItem.trim();
      if (!clean || clean.startsWith('type ')) continue;
      const symbol = clean.split(/\s+as\s+/).pop().trim();
      if (/^[A-Z][A-Za-z0-9]+$/.test(symbol) && !DEV_INTERNAL_ALLOWLIST.has(symbol)) {
        exportedComponents.add(symbol);
      }
    }
  }

  // `export * from './components/...'`
  const starRe = /export\s*\*\s*from\s*['"](\.[^'"]+)['"]/g;
  while ((match = starRe.exec(indexTxt)) !== null) {
    const rel = match[1];
    const resolvedTsx = path.join(ROOT, 'packages/ui', `${rel}.tsx`);
    const resolvedTs = path.join(ROOT, 'packages/ui', `${rel}.ts`);
    const target = fs.existsSync(resolvedTsx)
      ? resolvedTsx
      : fs.existsSync(resolvedTs)
        ? resolvedTs
        : null;
    if (!target) continue;
    const src = fs.readFileSync(target, 'utf8');
    const fnRe = /export\s+(?:function|const)\s+([A-Z][A-Za-z0-9]+)/g;
    let fnMatch;
    while ((fnMatch = fnRe.exec(src)) !== null) {
      const name = fnMatch[1];
      if (!DEV_INTERNAL_ALLOWLIST.has(name)) {
        exportedComponents.add(name);
      }
    }
  }

  return [...exportedComponents].sort();
}

function auditDevPage() {
  const devPagePath = path.join(ROOT, 'GTS_landingpage/src/app/[locale]/dev/page.tsx');
  const devTxt = fs.readFileSync(devPagePath, 'utf8');
  const uiExports = extractUiComponentExports();

  const missingFromDev = uiExports.filter((comp) => {
    const usageRe = new RegExp(`<${comp}[\\s/>]|graphicSlot.*${comp}|<${comp}\\b`);
    return !usageRe.test(devTxt);
  });

  // Also check packages/ui/components/animations/*.tsx files are exported in packages/ui/index.ts
  const indexTxt = fs.readFileSync(path.join(ROOT, 'packages/ui/index.ts'), 'utf8');
  const animFiles = [
    ...walkFiles(path.join(ROOT, 'packages/ui/components/animations'), '.tsx'),
  ];
  const unexportedAnimations = [];
  for (const file of animFiles) {
    const base = path.basename(file, '.tsx');
    if (base === 'types') continue;
    if (!indexTxt.includes(base)) {
      unexportedAnimations.push(path.relative(ROOT, file));
    }
  }

  return {
    totalUiExportsChecked: uiExports.length,
    missingFromDev,
    unexportedAnimations,
  };
}

function auditDocumentation() {
  const docPath = path.join(ROOT, 'DOCUMENTATION.md');
  const docTxt = fs.existsSync(docPath) ? fs.readFileSync(docPath, 'utf8') : '';

  // 1. Check backend SQLAlchemy model class names
  const modelFiles = walkFiles(path.join(ROOT, 'GTS_app/backend/models'), '.py');
  const missingModels = [];
  for (const mf of modelFiles) {
    const txt = fs.readFileSync(mf, 'utf8');
    const clsRe = /^class\s+([A-Z][A-Za-z0-9_]+)\s*\(.*db\.Model/gm;
    let m;
    while ((m = clsRe.exec(txt)) !== null) {
      if (!docTxt.includes(m[1])) {
        missingModels.push({ model: m[1], file: path.relative(ROOT, mf) });
      }
    }
  }

  // 2. Check backend route endpoints (leaf segment match to allow documented concise route tables)
  const endpointFiles = walkFiles(path.join(ROOT, 'GTS_app/backend/endpoints'), '.py');
  const undocumentedRoutes = [];
  for (const ef of endpointFiles) {
    const txt = fs.readFileSync(ef, 'utf8');
    const routeRe = /\.route\(\s*['"]([^'"]+)['"]/g;
    let r;
    while ((r = routeRe.exec(txt)) !== null) {
      const routePath = r[1];
      const segments = routePath.split('/').filter((s) => s && !s.startsWith('<') && s !== 'api');
      const keySegment = segments[segments.length - 1];
      if (keySegment && !docTxt.includes(keySegment)) {
        undocumentedRoutes.push({ route: routePath, file: path.relative(ROOT, ef) });
      }
    }
  }

  // 3. Check GTS_app frontend page sections
  const appPages = walkFiles(path.join(ROOT, 'GTS_app/frontend/src/app/[locale]'), 'page.tsx');
  const undocumentedPages = [];
  for (const pf of appPages) {
    const rel = path.relative(path.join(ROOT, 'GTS_app/frontend/src/app/[locale]'), path.dirname(pf));
    if (!rel || rel === '.') continue;
    const topSegment = rel.split(path.sep)[0];
    if (['gamefinder', 'tournament', 'auth'].includes(topSegment)) continue;
    if (!docTxt.includes(topSegment)) {
      undocumentedPages.push(`/[locale]/${rel}`);
    }
  }

  return {
    docExists: fs.existsSync(docPath),
    missingModels,
    undocumentedRoutes,
    undocumentedPages,
  };
}

function markHashes() {
  const pairs = collectGermanPairs();
  const hashes = {};
  for (const pair of pairs) {
    const parsed = loadJsonSafe(pair.sourceFile);
    if (!parsed.data) continue;
    const flat = flattenJson(parsed.data);
    const relSrc = path.relative(ROOT, pair.sourceFile);
    for (const [k, v] of Object.entries(flat)) {
      hashes[`${relSrc}::${k}`] = sha1(JSON.stringify(v));
    }
  }
  fs.writeFileSync(HASHES_FILE, JSON.stringify(hashes, null, 2) + '\n', 'utf8');
  console.log(`Updated ${Object.keys(hashes).length} German source key hashes in ${path.relative(ROOT, HASHES_FILE)}.`);
}

function buildReport() {
  const i18n = auditI18n();
  const devPage = auditDevPage();
  const docs = auditDocumentation();

  const isClean =
    i18n.issues.length === 0 &&
    i18n.configIssues.length === 0 &&
    devPage.missingFromDev.length === 0 &&
    devPage.unexportedAnimations.length === 0 &&
    docs.docExists &&
    docs.missingModels.length === 0 &&
    docs.undocumentedRoutes.length === 0 &&
    docs.undocumentedPages.length === 0;

  return { isClean, i18n, devPage, docs };
}

function findAgentApiBinary() {
  const direct = path.join(process.env.HOME || '', '.gemini/antigravity/bin/agentapi');
  if (fs.existsSync(direct)) return direct;
  const which = spawnSync('which', ['agentapi'], { encoding: 'utf8' });
  if (which.status === 0 && which.stdout.trim()) return which.stdout.trim();
  return null;
}

function printHumanReport(report) {
  console.log('=== GTS Sync Audit ===');
  console.log(`i18n source files (de): ${report.i18n.totalGermanFiles}, leaf keys: ${report.i18n.totalGermanKeys}`);
  console.log(`i18n target issues:     ${report.i18n.issues.length}`);
  if (report.i18n.configIssues.length) {
    console.log(`i18n config issues:     ${report.i18n.configIssues.join(', ')}`);
  }
  console.log(`@gts/ui exports checked: ${report.devPage.totalUiExportsChecked}`);
  console.log(`Missing on /dev:        ${report.devPage.missingFromDev.length ? report.devPage.missingFromDev.join(', ') : 'none'}`);
  console.log(`Unexported animations:  ${report.devPage.unexportedAnimations.length ? report.devPage.unexportedAnimations.join(', ') : 'none'}`);
  console.log(`Undocumented models:    ${report.docs.missingModels.length}`);
  console.log(`Undocumented routes:    ${report.docs.undocumentedRoutes.length}`);
  console.log(`Undocumented pages:     ${report.docs.undocumentedPages.length}`);

  if (report.i18n.issues.length > 0) {
    console.log('\n--- i18n Drift Details ---');
    for (const issue of report.i18n.issues) {
      if (issue.kind === 'missing_file') {
        console.log(`  [MISSING FILE] (${issue.locale}) ${issue.targetFile} <- ${issue.sourceFile} (${issue.missingKeysCount} keys)`);
      } else if (issue.kind === 'locale_drift') {
        console.log(
          `  [DRIFT] (${issue.locale}) ${issue.targetFile}: missing=${issue.missingKeys.length}, extra=${issue.extraKeys.length}, changedDe=${issue.changedGermanKeys.length}, placeholderMismatch=${issue.placeholderMismatches.length}`
        );
      } else {
        console.log(`  [${issue.kind.toUpperCase()}] ${issue.targetFile || issue.file}: ${issue.detail}`);
      }
    }
  }
}

function loadEnvFileIfPresent(filePath) {
  if (!fs.existsSync(filePath)) return;
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

function unflattenToNested(flatMap, templateObj) {
  const result = {};
  for (const [key, val] of Object.entries(templateObj)) {
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      const subPrefix = {};
      for (const [fk, fv] of Object.entries(flatMap)) {
        if (fk.startsWith(`${key}.`)) {
          subPrefix[fk.slice(key.length + 1)] = fv;
        }
      }
      result[key] = unflattenToNested(subPrefix, val);
    } else if (key in flatMap) {
      result[key] = flatMap[key];
    }
  }
  return result;
}

const LOCALE_NAMES = {
  en: 'English',
  fr: 'French',
  pl: 'Polish',
};

async function translateBatchViaGemini(apiKey, targetLocale, kvPairs) {
  const langName = LOCALE_NAMES[targetLocale] || targetLocale;
  const prompt = [
    `Translate the following UI/marketing JSON dictionary from German (de) to ${langName} (${targetLocale}) for a tabletop wargaming, TCG, and RPG platform named GameTableSync.`,
    'Rules:',
    '- Return ONLY a valid JSON object with the exact same keys.',
    '- Preserve all {placeholders}, Markdown (**bold**, links, newlines), and uppercase styling conventions.',
    '- Keep brand names untranslated: GameTableSync, Outpost, Stronghold, Citadel, Fortress of Terra, Battle Companion.',
    '',
    JSON.stringify(kvPairs, null, 2),
  ].join('\n');

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json' },
    }),
  });
  if (!res.ok) {
    throw new Error(`Gemini API HTTP ${res.status}: ${await res.text()}`);
  }
  const body = await res.json();
  const rawText = body?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) throw new Error('Empty response from Gemini API');
  return JSON.parse(rawText);
}

async function runStandaloneGeminiTranslations(apiKey, report) {
  const pairs = collectGermanPairs();
  const issueByTarget = new Map();
  for (const issue of report.i18n.issues) {
    if (issue.targetFile) issueByTarget.set(issue.targetFile, issue);
  }

  let updatedFiles = 0;
  for (const pair of pairs) {
    const srcData = loadJsonSafe(pair.sourceFile).data;
    if (!srcData) continue;
    const srcFlat = flattenJson(srcData);

    for (const loc of TARGET_LOCALES) {
      const tgtFile = pair.targets[loc];
      const relTgt = path.relative(ROOT, tgtFile);
      const issue = issueByTarget.get(relTgt);
      if (!issue) continue;

      const existing = loadJsonSafe(tgtFile).data || {};
      const existingFlat = flattenJson(existing);
      const keysToTranslate =
        issue.kind === 'missing_file'
          ? Object.keys(srcFlat)
          : [...new Set([...(issue.missingKeys || []), ...(issue.changedGermanKeys || [])])];

      if (keysToTranslate.length > 0) {
        const subset = Object.fromEntries(keysToTranslate.map((k) => [k, srcFlat[k]]));
        console.log(`Translating ${keysToTranslate.length} keys -> ${relTgt} via Gemini...`);
        const translated = await translateBatchViaGemini(apiKey, loc, subset);
        for (const k of keysToTranslate) {
          if (k in translated) existingFlat[k] = translated[k];
        }
      }

      // Drop extra orphaned keys & write matching German key order
      const cleanFlat = {};
      for (const k of Object.keys(srcFlat)) {
        if (k in existingFlat) cleanFlat[k] = existingFlat[k];
      }
      fs.mkdirSync(path.dirname(tgtFile), { recursive: true });
      fs.writeFileSync(
        tgtFile,
        JSON.stringify(unflattenToNested(cleanFlat, srcData), null, 2) + '\n',
        'utf8'
      );
      updatedFiles++;
    }
  }
  if (updatedFiles > 0) markHashes();
  return updatedFiles;
}

loadEnvFileIfPresent(path.join(ROOT, '.env'));
loadEnvFileIfPresent(path.join(ROOT, '.env.local'));

const args = process.argv.slice(2);
const cmd = args[0] || 'audit';
const asJson = args.includes('--json');

if (cmd === 'mark-hashes') {
  markHashes();
  process.exit(0);
}

if (cmd === 'audit') {
  const report = buildReport();
  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    printHumanReport(report);
  }
  process.exit(report.isClean ? 0 : 1);
}

if (cmd === 'trigger') {
  const report = buildReport();
  printHumanReport(report);

  if (report.isClean) {
    console.log('\nAll i18n translations, /dev components, and DOCUMENTATION.md are in sync!');
    process.exit(0);
  }

  const prompt = [
    `Follow the workspace skill at ${path.join(ROOT, '.agents/skills/gts-sync/SKILL.md')}.`,
    `Run \`node scripts/gts-sync.mjs audit --json\` in ${ROOT}, then:`,
    '1. Using the German (de) messages as ground truth, create/update English (en), French (fr), and Polish (pl) translations across both GTS_app/frontend and GTS_landingpage.',
    '2. Add any newly added animations or @gts/ui components missing from GTS_landingpage/src/app/[locale]/dev/page.tsx (with CSS in dev.css, zero inline CSS).',
    '3. Update DOCUMENTATION.md to reflect any new models, backend routes, or frontend pages.',
    '4. Run `node scripts/gts-sync.mjs mark-hashes` and verify `npm run sync:audit` passes cleanly.',
  ].join(' ');

  const agentapiBin = findAgentApiBinary();
  if (agentapiBin && process.env.ANTIGRAVITY_LS_ADDRESS) {
    console.log(`\nLaunching Antigravity CLI task via ${agentapiBin}...`);
    const out = execFileSync(
      agentapiBin,
      ['new-conversation', '--title=GTS Sync (i18n, /dev & Docs)', prompt],
      { cwd: ROOT, encoding: 'utf8' }
    );
    console.log(out);
    process.exit(0);
  }

  if (process.env.GEMINI_API_KEY) {
    try {
      const updated = await runStandaloneGeminiTranslations(process.env.GEMINI_API_KEY, report);
      const after = buildReport();
      console.log(`\nUpdated ${updated} translation files via Gemini API.`);
      printHumanReport(after);
      process.exit(after.isClean ? 0 : 1);
    } catch (err) {
      console.error(`\nGemini API translation failed: ${err.message}`);
      process.exit(1);
    }
  }

  // Fallback for standalone terminal without ANTIGRAVITY_LS_ADDRESS or GEMINI_API_KEY
  let copied = false;
  if (process.platform === 'darwin') {
    const pb = spawnSync('pbcopy', { input: '/gts-sync', encoding: 'utf8' });
    copied = pb.status === 0;
  }

  console.log('\nCannot start headless Antigravity agent from an external shell (ANTIGRAVITY_LS_ADDRESS is only set inside Antigravity runtime, and no GEMINI_API_KEY is configured).');
  console.log('To run the AI sync now:');
  console.log('  • Option A (Antigravity Chat): Type `/gts-sync`' + (copied ? ' (copied to clipboard!)' : ''));
  console.log('  • Option B (Headless CLI):     Add GEMINI_API_KEY=... to .env and re-run `npm run sync:gts`');
  process.exit(0);
}

console.error(`Unknown command "${cmd}". Use: audit [--json] | mark-hashes | trigger`);
process.exit(2);
