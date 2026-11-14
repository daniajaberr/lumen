# Lumen

A private journaling web app. See [docs/PRD.md](docs/PRD.md) for the full
product spec and [CLAUDE.md](CLAUDE.md) for the project's working
conventions.

## Current status (read this first if picking the project back up)

- ✅ **Phases 1–4 are done, tested, and pushed to GitHub**
  (`github.com/daniajaberr/lumen`). Nothing below is built yet.
- 🔜 **Next up: deploy Lumen for real**, before adding any new features.
  Decisions made so far:
  - Database and photo storage are currently **local-only** — this is the
    main blocker to deploying, since hosting platforms wipe local disk on
    every redeploy. Photos need to move to cloud object storage
    (leaning **Cloudflare R2** — not yet set up).
  - Hosting platform for the backend/database: **undecided** between
    **Render** (free tier, has a cold-start delay) and **Railway** (no
    cold starts, no permanent free tier). Still deciding.
- 🔜 **After deployment: AI journal companion** (a chat feature, references
  your entries). Decisions already made for this:
  - Provider: **OpenRouter** (not direct Anthropic) — Dani's choice, to
    learn OpenRouter since they'll likely use it more in future projects.
    Model to start with: Claude Haiku 4.5, via OpenRouter's model string
    for it (not yet confirmed — look up OpenRouter's current docs when
    building this, don't guess the model ID).
  - It should see your entries as context (not a disconnected chat).
  - Chat history should be **saved** (new `conversations`/`messages`
    tables), not ephemeral.
  - Needs: an OpenRouter API key (openrouter.ai). Likely **no new npm
    package** — OpenRouter is a plain HTTP API, Node 24 has `fetch`
    built in, so raw `fetch` calls are probably enough (confirm this
    holds once we're actually building it).
  - `CLAUDE.md` currently lists "AI companion" as **out of scope** — update
    that doc as part of this phase, don't just build around it.

## Features

- Accounts, journaling (write/edit/delete entries), moods, a monthly
  calendar, throwbacks, and search (Phases 1–3)
- Photos on entries, location tagging + an atlas map view, revocable
  read-only share links, and PDF export (Phase 4)

## Stack

- **Frontend:** React + Vite + React Router (`client/`); `leaflet` /
  `react-leaflet` for maps
- **Backend:** Node.js + Express (`server/`); `multer` for photo uploads,
  `pdfkit` for PDF export
- **Database:** PostgreSQL, accessed via `pg` with parameterized queries
- **Auth:** bcrypt password hashing + JWT in an httpOnly cookie
- Map tiles come from OpenStreetMap, so the Calendar/Atlas/location-picker
  maps need an internet connection to load (no API key required, though).

## Prerequisites

- Node.js v24+
- PostgreSQL running locally on port 5432

## 1. Create the database

PostgreSQL's command-line tools aren't on PATH by default on Windows. Use
the full path to `psql`, adjusting the version folder (`18` below) if
yours differs:

```powershell
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -h localhost -c "CREATE DATABASE lumen;"
```

You'll be prompted for the `postgres` superuser password you set during
installation.

## 2. Configure the server

```powershell
cd server
Copy-Item .env.example .env
```

Edit `server/.env` and set `DATABASE_URL` to match your PostgreSQL user
and password, e.g.:

```
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/lumen
```

A random `JWT_SECRET` is already filled in for local development. Generate
your own anytime with:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## 3. Install dependencies and run migrations

```powershell
cd server
npm install
npm run migrate
```

You should see `apply 001_create_users.sql`, `apply 002_create_entries.sql`,
then `Migrations up to date.`

## 4. Start the backend

```powershell
cd server
npm run dev
```

The API listens on `http://localhost:4000`.

## 5. Start the frontend

In a second terminal:

```powershell
cd client
npm install
npm run dev
```

The app opens at `http://localhost:5173`.

## 6. Try it out

1. Visit `http://localhost:5173` → Landing page.
2. Click **Register — it's free**, create an account.
3. Write your first entry — add a title (optional), a mood, a location
   (click the map or use "Use my current location"), and a couple of
   photos.
4. Open the entry: you'll see the mood badge, the mini-map, and your
   photos. Try **Share** (copy the link, then revoke it), and
   **Export PDF**.
5. Check **Calendar** (colored dots per day), **Atlas** (all your located
   entries on one map), and **Search**.
6. From the user menu (bottom-left), try **Export my journal** (all
   entries as one PDF) and **Log out**.

## Project structure

```
journal-app/
├── client/        React app (Vite)
├── server/        Express API
│   ├── db/migrations/   SQL migration files, applied in order
│   └── uploads/          Uploaded photos live here (git-ignored)
├── docs/          PRD.md and mockups/
└── CLAUDE.md      Working conventions for this project
```
