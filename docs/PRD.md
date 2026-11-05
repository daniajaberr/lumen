# Lumen — Product Requirements Document

> Lumen — "a unit of light." A private journal for the small moments: write a
> line or a page, note how you felt, and look back whenever you like. Only
> the signed-in user can read their own entries.

## Visual language (from mockups, see `docs/mockups/`)

- Palette: cream page background (`#FFF706`-family cream), card background
  `#FFF282`, highlight yellow `#FFE08A`, navy ink `#1F3354` (text, the
  wordmark tile, "ink" labels), avatar lilac `#ABC6E7`, primary button blue
  `#7FAB06`-ish sky blue. Treat the exact hex values in the style-guide
  mockup as source of truth; approximate with Tailwind/CSS variables.
- Font: "Nunito" (900 weight for the wordmark/headings), rounded and warm.
  Body copy may use a serif-ish literata-style font for written entry text
  per the style guide note ("Nunito for UI, Literata for what you write").
- Primary buttons are pill-shaped, blue, with navy text. Secondary buttons
  are cream/outline pill-shaped.
- Moods: Great 😄, Good 🙂, Okay 😐, Low 😔, Awful 😣 — each with its own
  pastel color, always paired with emoji + label, never color alone.
- Desktop layout: left sidebar nav (New entry button, Entries, Calendar,
  Search, user avatar/menu at bottom). Content area on the right.

## Users & auth

- A user has a name, a unique email (stored lowercase), and a password
  (hashed with bcrypt, never stored or logged in plain text).
- Sessions are JWTs stored in an httpOnly cookie.
- A signed-out visitor sees the landing page; trying to reach any journal
  page redirects to Login.

## Phase 1 — Authentication

**Pages:** Landing, Register, Login.

- Landing: headline "A little light on your every day.", subcopy, two CTAs
  — "Register — it's free" (primary) and "Log in" (secondary) — plus
  top-right Log in / Register links.
- Register: name, email, password (min 8 characters) fields. Inline errors:
  - Email already has an account → "This email already has a Lumen
    account." with a link to Log in instead.
  - Password too short → "Use at least 8 characters — you have N."
    (live character count)
  - Empty required field → inline required-field error.
  - Invalid email format → inline error.
- Login: email + password. On failure, one general banner: "That email and
  password don't match. Please try again." (never reveal which field was
  wrong, never reveal whether the email exists).
- After register or login, redirect into the app (Entries list, built in
  Phase 2 — for Phase 1 this can be a placeholder authenticated page / `/me`
  check).

**API**

- `POST /api/auth/register` — `{ name, email, password }` → 201 + user (no
  password hash); 409 if email taken; 400 on validation failure.
- `POST /api/auth/login` — `{ email, password }` → sets JWT cookie, 200 +
  user; 401 with generic message on failure.
- `POST /api/auth/logout` — clears the cookie.
- `GET /api/auth/me` — 200 + current user if signed in, 401 otherwise.

## Phase 2 — Entries

**Pages:** Entries list (+ empty state), Write/Edit entry, Single entry,
delete confirmation dialog, user menu with Log out.

- Entries list: greeting header ("Good morning, {name}"), entries newest
  first, each card shows title (or "Untitled" fallback), a body preview,
  and the date/time.
- Empty state (new user, zero entries): friendly illustration, "Your first
  page is waiting", a "Write your first entry" CTA, and prompt chips.
- Write/Edit entry (shared page): date header, optional title field, body
  textarea (required — inline error if empty on save), Cancel / Save entry
  buttons.
- Single entry: shows created + last-updated timestamps, Edit and Delete
  actions.
- Delete confirmation: "Delete this entry?" dialog with Keep it / Delete
  forever.
- Users may write multiple entries per day (no uniqueness constraint on
  date).

**API**

- `GET /api/entries` — signed-in user's entries, newest first.
- `POST /api/entries` — `{ title?, body }`.
- `GET /api/entries/:id`
- `PUT /api/entries/:id` — updates `updated_at`.
- `DELETE /api/entries/:id`
- All entry routes require a valid JWT and verify entry ownership; an entry
  belonging to another user returns 404 (never 403 — don't reveal
  existence).

## Phase 3 — Moods, calendar, throwback, search

**Pages:** Mood picker on write/edit + shown on list/single entry,
Calendar (month grid colored by mood, day detail panel), Throwback card on
the home screen, Search page.

- Mood picker: five moods (Great/Good/Okay/Low/Awful), optional.
- Calendar: month view, each day with entries shown as a colored dot/badge
  per mood (multiple moods on one day shown as a count badge per the
  mockup), month navigation, click a day to see that day's entries in a
  side panel.
- Throwback: shown on the home/entries screen only when there's at least
  one match, listing entries from the same calendar date 1 week, 1 month,
  and 1 year ago.
- Search: search box, results list (title + highlighted snippet), "no
  results" state.

**API**

- `GET /api/entries?q=word` — case-insensitive search across title + body.
- `GET /api/entries?date=YYYY-MM-DD` — entries for one specific day.
- `GET /api/entries/calendar?month=YYYY-MM` — days in the month that have
  entries, with the mood(s) present on each day.
- `GET /api/entries/throwback` — entries from -1 week / -1 month / -1 year.

## Phase 4 — Media, atlas, share links, export (plan first, then build)

- Photos on entries.
- Tag a location on an entry; view entries on a map ("atlas").
- Revocable read-only share link for a single entry.
- Export entries as PDF.

Before starting, propose: libraries, storage approach (local disk vs.
object storage), and any new tables — wait for approval before coding.

## Out of scope

Social features, public profiles, shared journals, offline mode, admin
tools, AI companion, premium plans, third-party login, native mobile apps.

## Non-functional requirements (every phase)

- bcrypt cost factor 12; JWT in httpOnly cookie, `SameSite=Lax`, `Secure`
  in production, 7-day expiry.
- Every entry route: valid JWT + ownership check; non-owned entry → 404.
- All input validated server-side with zod, even where the frontend also
  validates.
- Login errors are a single generic message.
- Rate limiting on `/api/auth/login` and `/api/auth/register`.
- Only parameterized SQL — no string-built queries.
- Consistent JSON error shape: `{ "error": "message" }`.
