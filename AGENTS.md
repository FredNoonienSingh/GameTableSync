# GameTableSync — Agent Engineering & Code Quality Rules

These rules apply to **all** changes across `GTS_app/` (backend & frontend), `GTS_landingpage/`, `packages/ui/`, `GTS_discord/`, `GTS_mobile/`, and Docker/CI configuration.

---

## 1. Shared UI Package (`packages/ui` / `@gts/ui`)

- **Single Source of Truth for Shared UI:** Reusable components, layouts, animations, design tokens, shared assets (`packages/ui/assets/`), and canonical TypeScript enums (`packages/ui/components/types.tsx`) belong in `packages/ui/` — never copy-paste components or logo images into `GTS_app/frontend` or `GTS_landingpage`.
- **Barrel Exports:** Every new shared component, hook, or type in `packages/ui/` must be exported from `packages/ui/index.ts`.
- **Mantine v9 Compatibility Only:** All workspaces run `@mantine/core` v9. Never use removed v7/v8 props (e.g., use `<Grid gap="...">` not `gutter`, `<Collapse expanded={...}>` not `in`).
- **SSR & Mobile (Capacitor) Safety:**
  - Guard all browser globals (`window`, `document`, `localStorage`) with `typeof window !== 'undefined'`.
  - Use `isNativeApp()` / `useIsNativeApp()` from `packages/ui/utils/platform.ts` to gate web-only UI (cookie banners, marketing footers, in-app Stripe checkout) when running inside the Capacitor shell.
  - Respect safe-area CSS tokens (`--gts-safe-top`, `--gts-safe-bottom`, `--gts-safe-left`, `--gts-safe-right`).

---

## 2. Styling & Inline CSS

- **No Static Inline CSS (`style={{...}}`):** Do **not** use `style={{...}}` for layout, colors, spacing, borders, typography, or sticky positioning. Add semantic `.gts-*` classes in `packages/ui/styles/` using design tokens from `packages/ui/styles/variables.css` (`var(--gts-primary)`, `var(--gts-bg-card)`, `var(--gts-text-secondary)`, etc.).
- **Allowed Exception:** Inline `style` is acceptable **only** for genuinely dynamic values computed per render/item (e.g., SVG `animationDelay`, progress percentages, or `--gts-anim-*` CSS custom properties).
- **Theme & White-Label Compliance:** Never hardcode raw hex colors like `#ffffff` or `#000000` for surfaces/text where a `--gts-*` variable exists — doing so breaks light mode and club white-label theming.

---

## 3. Internationalization (i18n) & Hardcoded Strings

- **Zero Hardcoded User-Facing Strings in Frontend:**
  - All visible text, labels, placeholders, tooltips, and error fallbacks in `GTS_app/frontend` and `GTS_landingpage` must use `next-intl` (`useTranslations`).
  - German (`de`) is the ground-truth locale; all 4 locales (`de`, `en`, `fr`, `pl`) must stay in 100% key parity (run `/gts-sync` when adding keys).
  - **Never** write binary `isDe ? '...' : '...'` ternaries for UI copy — they silently break French (`fr`) and Polish (`pl`).
- **Zero Hardcoded User-Facing Strings in Discord Bot (`GTS_discord`):**
  - Every command reply, embed, button label, modal title, and error message must go through `GTS_discord/i18n/translator.py` (`t(guild_id, key, ...)`) with 100% key parity across `de.json`, `en.json`, `fr.json`, and `pl.json`.
  - Per-server language must remain configurable via `/set-language` and `on_guild_join`.

---

## 4. Code Quality, Modularity & Anti-Duplication

- **No Monolithic Files:** Keep modules small and single-responsibility (e.g., `GTS_discord/` stays split into `cogs/`, `ops/`, `ui/`, `i18n/`). Do not dump unrelated routes, UI views, and business logic into one giant file.
- **No Duplicated Helpers:**
  - Frontend auth headers & tokens: **always** import from `GTS_app/frontend/src/lib/apiClient.ts` (`getAuthToken`, `getBearerHeader`, `authHeaders`, `getAuthJsonHeaders`). Never copy-paste `localStorage.getItem('token')` or local `authHeaders` functions.
  - Distance calculations: **always** import `haversineKm` from `GTS_app/frontend/src/lib/geo.ts`.
  - Backend seeding / utility logic: keep one canonical definition and import it everywhere else.
- **Enums Over Raw Strings:**
  - Never compare domain statuses, roles, formats, categories, or sources against raw string literals (`== "Matched"`, `== "active"`, `== "2v2"`).
  - Backend: import `str, Enum` classes from `GTS_app/backend/models/enums.py` (`GameStatus`, `GameFormat`, `GameCategory`, `TournamentStatus`, `MatchStatus`, `CampaignStatus`, `ClubRole`, `CommentSource`, `CommentEntityType`) and existing enums in `models/club.py` & `models/licence.py`.
  - Frontend: import matching enums from `@gts/ui` (`packages/ui/components/types.tsx`).
- **No Dead Code or Stray Files:** Never leave unused API stubs, `*_old.*`, `*.bak`, `* copy.*`, or temporary shims in the repository.

---

## 5. Security, Secrets & Production Stability (Critical)

- **`.env` Is the ONLY Source of Truth for Secrets:**
  - **Never** commit real credentials or hardcode fallback secrets, API keys, S3 keys, passwords, or service tokens in Python, TypeScript, JSON (`s3.json`), or `docker-compose.yaml`.
  - Fail fast with a clear error when required secrets (`S3_ACCESS_KEY`, `S3_SECRET_KEY`, `SECRET_KEY`, `JWT_SECRET_KEY`, `DISCORD_BOT_SERVICE_TOKEN`) are missing.
- **No Hardcoded `localhost` / `127.0.0.1` URLs:**
  - Frontend API requests must use relative `/api/...` paths (routed via Nginx / Next.js rewrites), never `http://127.0.0.1:5000`.
  - Backend links must read `FRONTEND_URL` from `.env` via `get_frontend_url()` in `endpoints/utils.py`.
- **No Mock Endpoints in Production:** Never expose `*-mock` routes or test bypasses in production Flask blueprints.
- **Safe File Uploads, Media & Rate Limiting:**
  - Always stream uploads/downloads through `GTS_app/backend/storage.py` (`upload_stream_to_s3`, `stream_object_from_s3`) — never call unbounded `file.read()` into Gunicorn RAM.
  - Never store raw uploaded file bytes in Redis.
  - Protect upload and auth routes with `@limiter.limit(...)` (`swallow_errors=True` so a Redis outage never causes 500s).
- **Redis & Background Queue Discipline:**
  - Keep `compose.dev.yaml` working without Redis: gate all Redis features on `REDIS_URL` with graceful fallback (`GTS_app/backend/services/queue.py`).
  - Pass only primitive/JSON-safe arguments (UUID strings, dicts, ints) to `enqueue_job()` — never SQLAlchemy model instances or Flask request objects.
- **Discord Bot Stability:**
  - All interactive buttons on public messages/forum posts must use persistent `discord.ui.DynamicItem` (`timeout=None`) so they survive bot restarts.
  - Inbound message listeners (`on_message*`) must **always** ignore `message.author.bot` and `message.webhook_id is not None` to prevent infinite mirroring loops.
- **Monorepo Dependencies & Docker Build Hygiene:**
  - Keep shared package versions (`react`, `next`, `@mantine/*`, `framer-motion`) aligned across `GTS_app/frontend/package.json`, `GTS_landingpage/package.json`, and `packages/ui/package.json` to prevent duplicate dependency / TypeScript type conflicts.
  - Never downgrade or reinstall ad-hoc package versions inside a `Dockerfile`.
  - Keep `docker-compose.yaml` (prod) and `compose.dev.yaml` (dev) cleanly separated.

---

## 6. Mandatory Verification Before Finishing a Task

Before reporting work as complete:
1. **Backend & Bot:** Run `python3 -m py_compile` on all modified `.py` files.
2. **Frontends:** Run `tsc --noEmit` on `GTS_app/frontend` and `GTS_landingpage` — both must exit `0`.
3. **i18n:** Verify key parity across `de`, `en`, `fr`, and `pl` for any modified translation catalogs.
4. **Docker / Config:** Validate modified Compose files (`docker compose config --quiet`) and confirm no secrets or `.env` files are staged.
