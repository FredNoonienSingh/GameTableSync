# GameTableSync Mobile (Capacitor — iOS & Android)

Standalone native shell for the GTS web app. Completely isolated from `GTS_app/` and `compose.dev.yaml`.

## One-Time Setup

```bash
cd GTS_mobile
npm install

# Create native projects (requires Xcode for iOS, Android Studio for Android)
npm run cap:add:ios
npm run cap:add:android

# Generate all iOS & Android app icons + splash screens from assets/icon.png
npm run assets:generate
```

## Live-Previewing Your Local Web App on a Phone / Simulator

1. Start the GTS web frontend as usual (`npm run dev:app` on port `3001`).
2. Sync Capacitor in dev mode:
   ```bash
   cd GTS_mobile
   npm run cap:sync:dev
   ```
   - **iOS Simulator:** connects to `http://localhost:3001` directly (`npm run cap:open:ios`).
   - **Android Emulator:** pass `CAPACITOR_SERVER_URL=http://10.0.2.2:3001 CAP_ENV=dev npx cap sync android`, then `npm run cap:open:android`.
   - **Physical Phone on Wi-Fi:** pass your Mac's LAN IP (`CAPACITOR_SERVER_URL=http://192.168.x.x:3001 CAP_ENV=dev npx cap sync`).

## Production Sync

```bash
cd GTS_mobile
npm run cap:sync
```

By default (without `CAP_ENV=dev`), `capacitor.config.ts` targets `https://app.gametablesync.com`.
When ready for bundled offline mode + OTA updates (Capgo), set `webDir` to the exported frontend bundle and remove `server.url`.
