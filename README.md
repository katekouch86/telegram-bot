# Y&P Telegram Rating Bot

Telegram bot for rating models by criteria: cleanliness (Pulizia), service (Servizio), photo match (Foto).
User-facing interface is in Italian.

## Requirements

- Node.js 18+
- MongoDB (Atlas or local)

## Setup

```bash
npm install
cp .env.example .env
```

Fill in `.env` with your values:

| Variable     | Description                                                       |
| ------------ | ----------------------------------------------------------------- |
| BOT_TOKEN    | Telegram bot token from @BotFather                                |
| MONGODB_URI  | MongoDB connection URI — must include `/tg-bot` database name     |
| ADMIN_IDS    | Comma-separated Telegram user IDs for admin access (see below)    |
| NODE_ENV     | `development` or `production`                                     |

### ADMIN_IDS format

Set one or more Telegram user IDs, separated by commas:

```
ADMIN_IDS=907741677
ADMIN_IDS=907741677,7273958700
ADMIN_IDS=907741677, 7273958700, 123456789
```

Spaces around commas are ignored. To find a Telegram user ID, message [@userinfobot](https://t.me/userinfobot) on Telegram.

### MONGODB_URI format

The URI **must** include the database name `/tg-bot` before the query parameters:

```
mongodb+srv://USER:PASS@host/tg-bot?retryWrites=true&w=majority&appName=y-and-p
```

If `/tg-bot` is missing, Mongoose will use the default `test` database and voting data will end up in the wrong place.

## Running

### Development

```bash
npm run dev
```

### Production

```bash
npm run build
npm start
```

## Database

The bot uses MongoDB database `tg-bot`.

Voting data is stored in dedicated collections:

| Collection     | Purpose              |
| -------------- | -------------------- |
| voting_users   | Telegram users       |
| voting_polls   | Rating polls         |
| voting_votes   | User votes           |

No other collections are created or modified by the bot.

## Bot permissions in group

The bot must be added as a **group administrator** with:
- **Send messages**
- **Delete messages** (needed to auto-delete `/rate`, `/results`, `/result`, `/help` commands from the group)

Without delete permission the bot still works, but command messages will remain visible in the group.

## Commands

| Command                  | Where          | Access | Description                                |
| ------------------------ | -------------- | ------ | ------------------------------------------ |
| /start                   | Private        | All    | Check if the bot is running                |
| /help                    | Private/Group  | All    | List available commands (sent via DM)      |
| /rate Model Name         | Group          | Admin  | Create a text rating poll                  |
| Photo + `/rate Name`     | Group          | Admin  | Create a photo rating poll                 |
| Video + `/rate Name`     | Group          | Admin  | Create a video rating poll                 |
| /results                 | Private        | Admin  | Open results menu (all polls)              |
| /results Model Name      | Private        | Admin  | Open results menu (filtered by model)      |
| /result Model Name       | Private        | Admin  | Open results menu (filtered by model)      |

### Group behavior

- All command messages are deleted from the group when possible
- Validation errors are sent to the admin via private message, not in the group
- Results are never posted in the group
- Only the voting poll message remains visible

## Deploy on Railway

1. Create a new project on Railway.
2. Connect your GitHub repository.
3. Set Build Command: `npm run build`
4. Set Start Command: `npm start`
5. Add environment variables:
   - `BOT_TOKEN` — your Telegram bot token
   - `MONGODB_URI` — full MongoDB Atlas connection string (must include `/tg-bot`)
   - `ADMIN_IDS` — comma-separated admin Telegram user IDs (e.g. `907741677,7273958700`)
   - `NODE_ENV` — `production`
6. Railway will build and start the bot automatically.

### Updating admin list on Railway

To add or remove admins, update the `ADMIN_IDS` variable in Railway **Variables** tab and redeploy the service. Changes to environment variables require a restart to take effect.

### MongoDB Atlas Network Access

For Railway deployment, you may need to allow connections from any IP in MongoDB Atlas:
**Network Access → Add IP Address → Allow Access from Anywhere (0.0.0.0/0)**

Use a strong database password and never expose the URI publicly.

## Known limitations

- Only 1 photo or 1 video per poll (no albums/media groups)
- Telegram inline keyboard buttons have limited width
- Bot cannot delete messages without group admin permission
- The in-memory query store for `/result` model filters resets on bot restart
- Polling mode only — do not run two instances simultaneously

## Polling warning

This bot uses long polling. **Never run two instances at the same time** (e.g., local `npm run dev` and Railway deployment). Stop the local process before deploying, or the two instances will conflict and miss updates.
