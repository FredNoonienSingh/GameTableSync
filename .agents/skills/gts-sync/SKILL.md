---
name: gts-sync
description: >-
  Synchronize German ("de") ground-truth translations into English ("en"), French ("fr"),
  and Polish ("pl") across GTS_app and GTS_landingpage, add any new UI components or
  animations to the /dev showcase page, and update DOCUMENTATION.md. Use whenever
  triggered manually via /gts-sync or `npm run sync:gts`.
---

# GameTableSync On-Demand Sync Workflow

Follow these steps whenever synchronizing translations, the `/dev` catalog, and repository documentation.

## 1. Run the Audit

Execute the repository sync CLI from the monorepo root:

```bash
npm run sync:audit
# Or for machine-readable diff details:
node scripts/gts-sync.mjs audit --json
```

Inspect every reported item:
- `i18n.issues`: missing target files, missing keys, changed German source values, extra orphaned keys, and `{placeholder}` mismatches.
- `i18n.configIssues`: missing locales in `routing.ts`, `proxy.ts`, `LanguageSwitcher.tsx`, or backend `auth.py`.
- `devPage.missingFromDev` / `devPage.unexportedAnimations`: components/graphics exported in `packages/ui/index.ts` or placed in `packages/ui/components/animations/` that are not yet showcased in [dev/page.tsx](file:///Users/Frederic/GameTableSync/GTS_landingpage/src/app/[locale]/dev/page.tsx).
- `docs`: SQLAlchemy models, Flask routes, or App Router pages missing from [DOCUMENTATION.md](file:///Users/Frederic/GameTableSync/DOCUMENTATION.md).

## 2. Translate From German Ground Truth (`de` -> `en`, `fr`, `pl`)

For each issue in `i18n.issues`:
1. Read the German ground-truth JSON file:
   - `GTS_app/frontend/src/messages/de.json` -> write/update `en.json`, `fr.json`, `pl.json`
   - `GTS_app/frontend/messages/de/**/*.json` -> write/update `en/`, `fr/`, `pl/`
   - `GTS_landingpage/messages/de/**/*.json` -> write/update `en/`, `fr/`, `pl/`
2. Preserve:
   - Exact JSON key nesting and ordering.
   - All ICU variables (e.g., `{count}`) and Markdown formatting (`**bold**`, links, `\n`).
   - Tabletop/TCG/RPG terminology appropriate to English, French, and Polish communities (e.g., *Wargaming*, *Tournament / Tournoi / Turniej*, *Roster / Liste d'armée / Rozpiska*).
   - Brand names (`GameTableSync`, `Outpost`, `Stronghold`, `Citadel`, `Fortress of Terra`, `Battle Companion`) untranslated unless clearly localized in German.
3. Remove any obsolete keys in target locales that were removed from `de`.

## 3. Sync New Animations & Components to `/dev`

1. If `devPage.unexportedAnimations` is non-empty, verify whether each new graphic should be exported from `packages/ui/index.ts`.
2. For every symbol listed in `devPage.missingFromDev`:
   - Import it into [GTS_landingpage/src/app/[locale]/dev/page.tsx](file:///Users/Frederic/GameTableSync/GTS_landingpage/src/app/[locale]/dev/page.tsx).
   - Add an interactive preview card with realistic mock data under the matching section (or add a new section).
   - Place any preview container sizing/positioning styles inside [dev.css](file:///Users/Frederic/GameTableSync/GTS_landingpage/src/app/[locale]/dev/dev.css) rather than inline styles.

## 4. Update `DOCUMENTATION.md`

For every entry in `docs.missingModels`, `docs.undocumentedRoutes`, and `docs.undocumentedPages` (plus any newly added `@gts/ui` components or architecture changes):
- Inspect the actual Python/TypeScript implementation first.
- Document exact table names, endpoints, auth guards, dataflows, and UI data sources in [DOCUMENTATION.md](file:///Users/Frederic/GameTableSync/DOCUMENTATION.md).

## 5. Finalize & Verify

1. Record the updated German baseline checksums:
   ```bash
   npm run sync:hashes
   ```
2. Verify the audit is now completely clean (exit code `0`):
   ```bash
   npm run sync:audit
   ```
3. Run ESLint on modified `/dev` or frontend files:
   ```bash
   npm --workspace=GTS_landingpage exec -- eslint src/app/\[locale\]/dev/page.tsx
   ```
