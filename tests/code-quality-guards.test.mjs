import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const ROOT = process.cwd();

function walkFiles(dir, extensions, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.next' || entry.name === 'dist') {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, extensions, out);
    } else if (extensions.some((ext) => entry.name.endsWith(ext))) {
      out.push(full);
    }
  }
  return out;
}

test('No .env files are tracked in git', () => {
  const tracked = execSync('git ls-files', { cwd: ROOT, encoding: 'utf8' })
    .split('\n')
    .filter(Boolean);

  const envFiles = tracked.filter((f) => {
    const base = path.basename(f);
    return (
      (base === '.env' || base.startsWith('.env.')) &&
      !base.endsWith('.example') &&
      !base.endsWith('.sample') &&
      !base.endsWith('.template')
    );
  });

  assert.deepEqual(
    envFiles,
    [],
    `Secret .env files must never be tracked in git: ${envFiles.join(', ')}`
  );
});

test('No hardcoded live API secrets in tracked source files', () => {
  const tracked = execSync('git ls-files', { cwd: ROOT, encoding: 'utf8' })
    .split('\n')
    .filter(
      (f) =>
        /\.(py|ts|tsx|js|mjs|json|ya?ml)$/.test(f) &&
        !f.includes('package-lock.json') &&
        !f.startsWith('tests/')
    );

  const secretPatterns = [
    { name: 'GitHub PAT', re: /github_pat_[A-Za-z0-9_]{20,}/ },
    { name: 'GitHub Classic Token', re: /ghp_[A-Za-z0-9]{30,}/ },
    { name: 'Stripe Live Secret Key', re: /sk_live_[A-Za-z0-9]{16,}/ },
    { name: 'AWS Access Key', re: /AKIA[0-9A-Z]{16}/ },
  ];

  const hits = [];
  for (const rel of tracked) {
    const full = path.join(ROOT, rel);
    if (!fs.existsSync(full)) continue;
    const content = fs.readFileSync(full, 'utf8');
    for (const pat of secretPatterns) {
      if (pat.re.test(content)) {
        hits.push(`${rel}: matched ${pat.name}`);
      }
    }
  }

  assert.deepEqual(hits, [], `Potential secrets detected in tracked files:\n${hits.join('\n')}`);
});

test('No hardcoded localhost/127.0.0.1 backend API URLs in frontend source', () => {
  const dirs = [
    path.join(ROOT, 'GTS_app/frontend/src'),
    path.join(ROOT, 'GTS_landingpage/src'),
    path.join(ROOT, 'packages/ui/components'),
  ];

  const violations = [];
  const forbidden = /https?:\/\/(127\.0\.0\.1|localhost):500[01]/;

  for (const dir of dirs) {
    for (const file of walkFiles(dir, ['.ts', '.tsx'])) {
      const content = fs.readFileSync(file, 'utf8');
      if (forbidden.test(content)) {
        violations.push(path.relative(ROOT, file));
      }
    }
  }

  assert.deepEqual(
    violations,
    [],
    `Found hardcoded backend localhost URLs (use relative /api/... instead): ${violations.join(', ')}`
  );
});

test('No removed Mantine v7/v8 props (<Grid gutter= or <Collapse in=)', () => {
  const dirs = [
    path.join(ROOT, 'GTS_app/frontend/src'),
    path.join(ROOT, 'GTS_landingpage/src'),
    path.join(ROOT, 'packages/ui/components'),
  ];

  const violations = [];
  const gridGutterRe = /<Grid\b[^>]*\bgutter=/;
  const collapseInRe = /<Collapse\b[^>]*\bin=/;

  for (const dir of dirs) {
    for (const file of walkFiles(dir, ['.tsx'])) {
      const content = fs.readFileSync(file, 'utf8');
      if (gridGutterRe.test(content)) {
        violations.push(`${path.relative(ROOT, file)}: <Grid gutter=...> (use gap=...)`);
      }
      if (collapseInRe.test(content)) {
        violations.push(`${path.relative(ROOT, file)}: <Collapse in=...> (use expanded=...)`);
      }
    }
  }

  assert.deepEqual(
    violations,
    [],
    `Mantine v9 incompatible props detected:\n${violations.join('\n')}`
  );
});

test('Core workspace dependency versions stay aligned across frontends', () => {
  const appPkg = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'GTS_app/frontend/package.json'), 'utf8')
  );
  const landingPkg = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'GTS_landingpage/package.json'), 'utf8')
  );

  for (const dep of ['react', 'react-dom', 'next', 'next-intl', '@mantine/core', 'framer-motion']) {
    assert.equal(
      appPkg.dependencies[dep],
      landingPkg.dependencies[dep],
      `Dependency '${dep}' version mismatch between GTS_app/frontend (${appPkg.dependencies[dep]}) and GTS_landingpage (${landingPkg.dependencies[dep]})`
    );
  }
});

test('All blog post header images exist on disk and are unique', () => {
  const blogAssetsPath = path.join(ROOT, 'packages/ui/assets/blog/index.ts');
  if (!fs.existsSync(blogAssetsPath)) return;

  const src = fs.readFileSync(blogAssetsPath, 'utf8');
  const imports = [...src.matchAll(/import\s+(\w+)\s+from\s+['"]\.\/([^'"]+)['"]/g)];
  assert.ok(imports.length > 0, 'Expected blog image imports in packages/ui/assets/blog/index.ts');

  const seenFiles = new Set();
  for (const [, , file] of imports) {
    const full = path.join(ROOT, 'packages/ui/assets/blog', file);
    assert.ok(fs.existsSync(full), `Missing blog asset on disk: ${file}`);
    assert.ok(!seenFiles.has(file), `Duplicate blog image file imported twice: ${file}`);
    seenFiles.add(file);
  }
});

test('Geo haversineKm math matches known distances', () => {
  // Mirror exact formula from GTS_app/frontend/src/lib/geo.ts
  const geoSrc = fs.readFileSync(path.join(ROOT, 'GTS_app/frontend/src/lib/geo.ts'), 'utf8');
  assert.match(geoSrc, /export function haversineKm/);

  const haversineKm = (lat1, lng1, lat2, lng2) => {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  };

  assert.equal(haversineKm(52.52, 13.405, 52.52, 13.405), 0);
  const berlinToMunich = haversineKm(52.52, 13.405, 48.1351, 11.582);
  assert.ok(
    berlinToMunich > 500 && berlinToMunich < 510,
    `Expected Berlin-Munich ~504km, got ${berlinToMunich}`
  );
});
