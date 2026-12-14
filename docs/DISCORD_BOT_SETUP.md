# GameTableSync — Discord Bot Setup Guide

Step-by-step guide to creating the bot in the Discord Developer Portal, configuring environment variables, inviting it to a server, and verifying everything works.

---

## 1. Create the Application in Discord Developer Portal

1. Go to **https://discord.com/developers/applications** and sign in.
2. Click **New Application** (top right), name it **GameTableSync**, accept the terms, and click **Create**.
3. Under **General Information**:
   - Upload the **App Icon** from `packages/ui/assets/gametablesync-2048.png`.
   - Copy the **Application ID** (you'll need it for the invite URL).

---

## 2. Configure the Bot & Enable Required Intents

1. In the left sidebar, open **Bot**.
2. Click **Reset Token** → confirm → **Copy the Bot Token** and store it safely (you can only view it once).
3. Scroll down to **Privileged Gateway Intents** and toggle **ON**:
   - ✅ **Server Members Intent** *(required for member join/leave sync and role assignment)*
   - ✅ **Message Content Intent** *(required for reading thread/forum replies and bidirectional chat mirroring)*
4. **Public Bot** toggle:
   - Leave **OFF** while testing on your own private server.
   - Turn **ON** when you're ready for other clubs to invite the bot to their servers.
5. Click **Save Changes**.

> **Important:** If you skip enabling **Server Members Intent** or **Message Content Intent**, the bot will fail to start with `PrivilegedIntentsRequired`.

---

## 3. Generate the Bot Invite URL

1. In the left sidebar, open **OAuth2 → URL Generator**.
2. Under **Scopes**, check both:
   - ✅ `bot`
   - ✅ `applications.commands` *(required for `/gts-ping`, `/link-club`, `/setup-gamefinder-panel`, etc.)*
3. Under **Bot Permissions**, check:
   - **General Permissions:**
     - ✅ `Manage Roles`
     - ✅ `Manage Channels`
     - ✅ `View Channels`
     - ✅ `Manage Webhooks` *(required so GTS replies mirror under the GTS user's name & avatar)*
   - **Text Permissions:**
     - ✅ `Send Messages`
     - ✅ `Create Public Threads`
     - ✅ `Send Messages in Threads`
     - ✅ `Manage Messages` *(for pinning/unpinning announcements)*
     - ✅ `Manage Threads` *(for forum tags, archiving, unarchiving)*
     - ✅ `Embed Links`
     - ✅ `Read Message History`
   - **Voice Permissions:**
     - ✅ `Move Members` *(for `/match-room`)*
4. Copy the **Generated URL** at the bottom of the page.

*(Shortcut URL — replace `YOUR_APPLICATION_ID` with your Application ID from Step 1)*:
```text
https://discord.com/oauth2/authorize?client_id=YOUR_APPLICATION_ID&permissions=327239691280&scope=bot%20applications.commands
```

---

## 4. (Optional) Upload Custom GTS Emojis

To show custom GTS icons on buttons, dropdowns, and embeds across **every** server the bot joins:

1. In the Developer Portal left sidebar, open **Emojis**.
2. Upload your icons (e.g. `gts_logo`, `gts_dice`, `gts_40k`, `gts_mtg`) and copy each emoji's markup (`<:gts_logo:123456789012345678>`).
3. Add them to `GTS_discord/.env` (optional — if omitted, clean Unicode fallbacks are used automatically):
   ```env
   GTS_EMOJI_LOGO=<:gts_logo:123456789012345678>
   GTS_EMOJI_GAME=<:gts_game:123456789012345678>
   GTS_EMOJI_EVENT=<:gts_event:123456789012345678>
   GTS_EMOJI_SCORE=<:gts_score:123456789012345678>
   GTS_EMOJI_TABLE=<:gts_table:123456789012345678>
   ```

---

## 5. Configure Environment Variables

### A. Generate a Shared Service Token
Both the Flask backend and the Discord bot authenticate their internal HTTP bridge using `DISCORD_BOT_SERVICE_TOKEN`. Generate a random secret:

```bash
openssl rand -hex 32
```

### B. `GTS_discord/.env`
```env
DISCORD_BOT_TOKEN=paste_your_bot_token_here
DISCORD_BOT_SERVICE_TOKEN=paste_your_generated_secret_here
BACKEND_API_URL=http://app-backend:5000
FRONTEND_URL=https://app.gametablesync.com
DEFAULT_BOT_LOCALE=de
BOT_HTTP_PORT=8080
LOG_LEVEL=INFO
```

### C. Backend / Root `.env` (must use the **exact same** `DISCORD_BOT_SERVICE_TOKEN`)
In your root `.env` (for production `docker-compose.yaml`) or `GTS_app/.env.local` (for local dev):
```env
DISCORD_BOT_SERVICE_TOKEN=paste_the_same_generated_secret_here
```

---

## 6. Start the Bot

### Production (`docker-compose.yaml`)
`discord-bot` is already enabled in `docker-compose.yaml`:
```bash
docker compose -f docker-compose.yaml up -d --build discord-bot app-backend
```

### Local Development (`compose.dev.yaml`)
1. Uncomment the `discord-bot:` block at the bottom of `compose.dev.yaml`.
2. Start it alongside the dev stack:
   ```bash
   docker compose -f compose.dev.yaml up -d --build discord-bot
   ```
3. Check the logs to confirm it connected and synced slash commands:
   ```bash
   docker logs -f gts-discord-dev   # or gts-discord in prod
   ```
   You should see:
   - `Loaded cog extension: cogs.setup_cog` (and `games_cog`, `events_cog`, `mirror_cog`)
   - `Synced X application slash commands.`
   - `GTS Discord Bot online as GameTableSync#... across N guild(s).`

---

## 7. Add the Bot to Your Server & First-Time Server Setup

1. Open the **Invite URL** from Step 3 in your browser, select your Discord server, and click **Authorize**.
2. **Set the Server Language:**
   - When the bot joins, it posts a **Server Setup** card with `🇩🇪 Deutsch | 🇬🇧 English | 🇫🇷 Français | 🇵🇱 Polski` buttons.
   - Click your preferred language (or run `/set-language` anytime as a server admin).
3. **Fix the Role Hierarchy (Important!):**
   - In Discord, open **Server Settings → Roles**.
   - Drag the **GameTableSync** bot role **above** any roles the bot will create, edit, or assign.
   - *(Discord strictly blocks a bot from modifying any role positioned equal to or above its own role.)*
4. **Verify Permissions & Connection:**
   - Run `/gts-status` — confirms all 10 required permissions are ✅ and checks role hierarchy.
   - Run `/gts-ping` — confirms Discord latency, backend health (`200 ok`), linked club, and active language.
5. **Link Your GTS Club:**
   - Make sure your own Discord account is linked under **GameTableSync → Account Settings**.
   - Run `/link-club <your-club-slug>` inside the server (requires Club Owner or Keymaster role in GTS).
6. **Post the Pick-Up Game Finder Panel:**
   - Go to your `#find-a-game` channel and run `/setup-gamefinder-panel` to drop the permanent **Create Pick-Up Game** control panel.

---

## 8. Troubleshooting

| Symptom | Cause & Fix |
| :--- | :--- |
| `PrivilegedIntentsRequired` on startup | Toggle **Server Members Intent** and **Message Content Intent** ON in Developer Portal → **Bot** → **Save Changes**, then restart container. |
| Slash commands don't appear immediately | Global slash commands can take 1–5 minutes to propagate; reload Discord (`Cmd/Ctrl + R`). Also confirm `applications.commands` was checked in the Invite URL. |
| `503 DISCORD_BOT_SERVICE_TOKEN is not configured` | Ensure `DISCORD_BOT_SERVICE_TOKEN` is set to the **exact same non-empty value** in both `GTS_discord/.env` and the backend env. |
| `403 Bot lacks Manage Roles` / cannot assign role | Open **Server Settings → Roles** and drag the **GameTableSync** role **above** the target role. Run `/gts-status` to verify. |
| Bot runs in "standby mode" | `DISCORD_BOT_TOKEN` in `GTS_discord/.env` is empty or still set to the placeholder `your_discord_bot_token`. |
