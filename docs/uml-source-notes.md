# Lumen — UML Source Notes

Facts extracted directly from the code in this repository, for drawing the
Phase 2 UML diagrams. Nothing here is guessed — every item gives the file
path and function/class/route name it came from. Where something asked
for does not exist in the code, this says "Not found in code."

Code reviewed: everything under `server/` and `client/src/`, plus all
files in `server/db/migrations/`. No code was changed to produce this
report.

---

## 1. Class diagram

### 1a. Data model (PostgreSQL tables)

These are not JavaScript classes — they are database tables, defined in
`server/db/migrations/*.sql` and accessed only through parameterized SQL
in the route files (never an ORM). "Methods" is N/A for all four.

| Table | File | Attributes (name: type) | Relationships | FR IDs |
| --- | --- | --- | --- | --- |
| **users** | `server/db/migrations/001_create_users.sql` | id: SERIAL (PK)<br>name: TEXT NOT NULL<br>email: TEXT NOT NULL UNIQUE<br>password_hash: TEXT NOT NULL<br>created_at: TIMESTAMPTZ NOT NULL DEFAULT now() | One `users` row has many `entries` (composition, `ON DELETE CASCADE` — deleting a user deletes all their entries) | FR-01 |
| **entries** | `server/db/migrations/002_create_entries.sql`, extended by `003_add_mood_to_entries.sql`, `004_add_location_to_entries.sql` | id: SERIAL (PK)<br>user_id: INTEGER NOT NULL (FK → users.id)<br>title: TEXT (nullable)<br>body: TEXT NOT NULL<br>mood: TEXT (nullable, CHECK IN 'great','good','okay','low','awful')<br>latitude: NUMERIC(9,6) (nullable)<br>longitude: NUMERIC(9,6) (nullable)<br>location_name: TEXT (nullable)<br>created_at: TIMESTAMPTZ NOT NULL DEFAULT now()<br>updated_at: TIMESTAMPTZ NOT NULL DEFAULT now() | Many `entries` belong to one `users` (association). One `entries` row has many `entry_photos` and 0..1 `share_links` (both composition, `ON DELETE CASCADE`) | FR-04, FR-05, FR-06, FR-07, FR-08, UC-01 |
| **entry_photos** | `server/db/migrations/005_create_entry_photos.sql` | id: SERIAL (PK)<br>entry_id: INTEGER NOT NULL (FK → entries.id, `ON DELETE CASCADE`)<br>filename: TEXT NOT NULL<br>created_at: TIMESTAMPTZ NOT NULL DEFAULT now() | Many `entry_photos` belong to one `entries` row | None (not in given FR list — photo attachment has no assigned FR ID) |
| **share_links** | `server/db/migrations/006_create_share_links.sql` | id: SERIAL (PK)<br>entry_id: INTEGER NOT NULL UNIQUE (FK → entries.id, `ON DELETE CASCADE`)<br>token: TEXT NOT NULL UNIQUE<br>created_at: TIMESTAMPTZ NOT NULL DEFAULT now() | One `entries` row has at most one `share_links` row (one-to-zero-or-one) | None (not in given FR list) |

### 1b. Backend classes/modules

Express routers, middleware, and utility modules are plain JS modules, not
`class` declarations — each is listed as a class-equivalent with its
exported functions as methods.

| Name | File | Attributes | Methods (params → return) | Relationships | FR IDs |
| --- | --- | --- | --- | --- | --- |
| **AuthRouter** | `server/routes/auth.js` | `BCRYPT_COST_FACTOR = 12`<br>`COOKIE_MAX_AGE_MS` (7 days)<br>`authLimiter` (rate limiter) | `setAuthCookie(res, user) → void` (private)<br>`POST /register(name, email, password) → 201 {user} \| 400 \| 409`<br>`POST /login(email, password) → 200 {user} \| 400 \| 401`<br>`POST /logout() → 204`<br>`GET /me() → 200 {user} \| 401` | Depends on `db/pool.js` (dependency), `middleware/auth.js` (dependency, for `/me`), uses `bcrypt`, `jsonwebtoken`, `zod` | FR-01, FR-02, FR-03 |
| **EntriesRouter** | `server/routes/entries.js` | `ENTRY_COLUMNS` (shared SELECT column list) | `findOwnedEntry(entryId, userId) → entry \| null` (private)<br>`getEntryPhotos(entryId) → photo[]` (private)<br>`deleteUploadedFiles(files) → void` (private)<br>`GET /(q?, date?) → 200 {entries[]} \| 400`<br>`GET /calendar(month) → 200 {days[]} \| 400`<br>`GET /throwback() → 200 {throwbacks[]}`<br>`GET /export() → 200 (PDF stream)`<br>`POST /(title?, body, mood?, latitude?, longitude?, location_name?) → 201 {entry} \| 400`<br>`GET /:id() → 200 {entry+photos} \| 404`<br>`PUT /:id(same fields as POST) → 200 {entry} \| 400 \| 404`<br>`DELETE /:id() → 204 \| 404`<br>`GET /:id/export() → 200 (PDF stream) \| 404`<br>`POST /:id/photos(files[]) → 201 {photos[]} \| 400 \| 404`<br>`DELETE /:id/photos/:photoId() → 204 \| 404`<br>`GET /:id/photos/:photoId/file() → 200 (image) \| 404`<br>`GET /:id/share() → 200 {token\|null} \| 404`<br>`POST /:id/share() → 201/200 {token} \| 404`<br>`DELETE /:id/share() → 204 \| 404` | Depends on `db/pool.js`, `middleware/upload.js`, `utils/moods.js`, `utils/pdf.js` (all dependency); reads/writes `entries`, `entry_photos`, `share_links` tables (association) | FR-04, FR-05, FR-06, FR-07, FR-08, FR-09, FR-10, FR-11, UC-01, UC-02 |
| **ShareViewRouter** | `server/routes/shareView.js` | `ENTRY_COLUMNS` | `findSharedEntry(token) → entry \| null` (private)<br>`GET /:token() → 200 {entry+photos} \| 404`<br>`GET /:token/photos/:photoId/file() → 200 (image) \| 404` | Depends on `db/pool.js`, `middleware/upload.js`; deliberately mounted without `requireAuth` in `app.js` | None (not in given FR list) |
| **requireAuth** (middleware) | `server/middleware/auth.js` | — | `requireAuth(req, res, next) → void` — reads the `token` cookie, verifies the JWT, attaches `req.user = {id, email, name}`, or responds 401 | Used by `app.js` (mounted in front of `EntriesRouter`) and directly by `AuthRouter`'s `/me` route | FR-02, FR-07 |
| **errorHandler** (middleware) | `server/middleware/errorHandler.js` | `MULTER_ERROR_MESSAGES` (map) | `errorHandler(err, req, res, next) → void` — converts any thrown/forwarded error into `{error: message}` JSON, with special handling for Multer errors | Used by `app.js` (mounted last) | None (cross-cutting, not tied to one FR) |
| **upload** (middleware) | `server/middleware/upload.js` | `UPLOADS_DIR`, `ALLOWED_MIME_TYPES`, `MAX_FILE_SIZE_BYTES = 5MB` | `fileFilter(req, file, cb) → void` (private)<br>exports `upload` (configured Multer instance) | Used by `EntriesRouter`'s photo routes; writes to local disk under `server/uploads/` | None (not in given FR list) |
| **moods** (util) | `server/utils/moods.js` | `MOODS` (array of `{value, label, emoji}`)<br>`MOOD_VALUES` (array of the 5 value strings) | none (data module) | Used by `EntriesRouter` (validation) and `utils/pdf.js` (rendering) | FR-08 |
| **pdf** (util) | `server/utils/pdf.js` | — | `formatDate(isoString) → string` (private)<br>`renderEntry(doc, entry, photos) → void` | Depends on `utils/moods.js`, `middleware/upload.js` (for `UPLOADS_DIR`); used by `EntriesRouter`'s export routes | None (not in given FR list) |
| **pool** (db) | `server/db/pool.js` | — | exports a `pg` `Pool` instance, used directly as `pool.query(...)` everywhere | Used by every route module (dependency) | — |
| **app** | `server/app.js` | — | wires up `helmet`, `cors`, `express.json`, `cookieParser`, mounts `AuthRouter` at `/api/auth`, `EntriesRouter` (behind `requireAuth`) at `/api/entries`, `ShareViewRouter` at `/api/share`, a 404 handler, and `errorHandler` | Depends on every router and middleware above | — |

### 1c. Frontend classes (React components, context, and the API client)

| Name | File | Attributes (props/state) | Methods/functions | Relationships | FR IDs |
| --- | --- | --- | --- | --- | --- |
| **App** | `client/src/App.jsx` | — | `App() → JSX` — declares all routes | Depends on every page component below and `ProtectedRoute` | — |
| **AuthProvider / useAuth** | `client/src/context/AuthContext.jsx` | state: `user`, `loading` | `register(name, email, password) → user`<br>`login(email, password) → user`<br>`logout() → void`<br>`useAuth() → {user, loading, register, login, logout}` | Depends on `api/client.js` (`get`, `post`); consumed by every protected page via `useAuth()` | FR-01, FR-02, FR-03 |
| **ProtectedRoute** | `client/src/components/ProtectedRoute.jsx` | prop: `children` | `ProtectedRoute({children}) → JSX` — redirects to `/login` if `!user` | Depends on `AuthContext` | FR-02, FR-07 |
| **ApiClient** (module, not a class) | `client/src/api/client.js` | `API_URL` | `request(path, options) → data` (private)<br>`get(path)`, `post(path, body)`, `put(path, body)`, `del(path)`<br>`postFormData(path, formData) → data`<br>`photoUrl(entryId, photoId) → string`<br>`downloadFile(path, filename) → void` | Used by every page/component that talks to the backend | — |
| **AppLayout** | `client/src/components/AppLayout.jsx` | prop: `children`; state: `menuOpen`, `exporting` | `handleLogout() → void`<br>`handleExportJournal() → void` | Depends on `AuthContext`, `Logo`, `api/client.js`; wraps every signed-in page | FR-03 |
| **Logo** | `client/src/components/Logo.jsx` | prop: `to` | `Logo({to}) → JSX` | — | — |
| **AuthLayout** | `client/src/components/AuthLayout.jsx` | prop: `children` | `AuthLayout({children}) → JSX` | Depends on `Logo`; wraps `Register`/`Login` | — |
| **MoodPicker** | `client/src/components/MoodPicker.jsx` | props: `value`, `onChange` | `MoodPicker({value, onChange}) → JSX` | Depends on `client/src/moods.js`; used by `WriteEntry` | FR-08 |
| **MoodBadge** | `client/src/components/MoodBadge.jsx` | prop: `mood` | `MoodBadge({mood}) → JSX \| null` | Depends on `client/src/moods.js`; used by `EntriesList`, `SingleEntry`, `Calendar`, `Search`, `SharePage` | FR-08 |
| **LocationPicker** | `client/src/components/LocationPicker.jsx` | props: `latitude`, `longitude`, `locationName`, `onChange`; state: `open` | `handlePick(lat, lng) → void`<br>`handleUseCurrentLocation() → void`<br>`handleRemove() → void` | Depends on `react-leaflet`; used by `WriteEntry` | None (not in given FR list) |
| **MiniMap** | `client/src/components/MiniMap.jsx` | props: `latitude`, `longitude`, `height` | `MiniMap(props) → JSX` | Depends on `react-leaflet`; used by `SingleEntry`, `SharePage` | None (not in given FR list) |
| **PhotoPicker** | `client/src/components/PhotoPicker.jsx` | props: `entryId`, `existingPhotos`, `pendingFiles`, `onPendingFilesChange`, `onDeleteExisting` | `handleFilesSelected(e) → void`<br>`removePendingFile(index) → void` | Depends on `api/client.js` (`photoUrl`); used by `WriteEntry` | None (not in given FR list) |
| **ConfirmDialog** | `client/src/components/ConfirmDialog.jsx` | props: `title`, `description`, `confirmLabel`, `cancelLabel`, `onConfirm`, `onCancel`, `danger` | `ConfirmDialog(props) → JSX` | Used by `SingleEntry` (delete confirmation) | FR-06 |
| **ShareDialog** | `client/src/components/ShareDialog.jsx` | prop: `entryId`, `onClose`; state: `token`, `loading`, `busy`, `copied`, `error` | `handleCreate() → void`<br>`handleRevoke() → void`<br>`handleCopy() → void` | Depends on `api/client.js`; used by `SingleEntry` | None (not in given FR list) |
| **Throwback** | `client/src/components/Throwback.jsx` | state: `throwbacks` | `Throwback() → JSX` | Depends on `api/client.js`, `client/src/moods.js`; used by `EntriesList` | FR-10 |
| **Landing** (page) | `client/src/pages/Landing.jsx` | — | `Landing() → JSX` | Depends on `Logo` | — |
| **Register** (page) | `client/src/pages/Register.jsx` | state: `name`, `email`, `password`, `showPassword`, `touched`, `submitted`, `emailTakenError`, `submitting` | `fieldError(field) → string \| null`<br>`shouldShow(field) → boolean`<br>`handleSubmit(e) → void` | Depends on `AuthLayout`, `AuthContext` | FR-01 |
| **Login** (page) | `client/src/pages/Login.jsx` | state: `email`, `password`, `showPassword`, `touched`, `submitted`, `formError`, `submitting` | `fieldError(field) → string \| null`<br>`shouldShow(field) → boolean`<br>`handleSubmit(e) → void` | Depends on `AuthLayout`, `AuthContext` | FR-02 |
| **EntriesList** (page) | `client/src/pages/EntriesList.jsx` | state: `entries`, `error` | `bodyPreview(body) → string` (private) | Depends on `AppLayout`, `MoodBadge`, `Throwback`, `AuthContext`, `api/client.js` | FR-05, FR-08, FR-10 |
| **WriteEntry** (page) | `client/src/pages/WriteEntry.jsx` | state: `title`, `body`, `mood`, `location`, `existingPhotos`, `pendingFiles`, `createdAt`, `loading`, `bodyError`, `loadError`, `saving` | `handleDeleteExistingPhoto(photoId) → void`<br>`uploadPendingPhotos(entryId) → void`<br>`handleSave() → void`<br>`handleCancel() → void` | Depends on `AppLayout`, `MoodPicker`, `LocationPicker`, `PhotoPicker`, `api/client.js` | FR-04, FR-06, FR-08, UC-01 |
| **SingleEntry** (page) | `client/src/pages/SingleEntry.jsx` | state: `entry`, `error`, `confirmingDelete`, `deleting`, `sharing`, `exporting` | `handleDelete() → void`<br>`handleExport() → void` | Depends on `AppLayout`, `ConfirmDialog`, `ShareDialog`, `MoodBadge`, `MiniMap`, `api/client.js` | FR-06, FR-07, FR-08 |
| **Calendar** (page) | `client/src/pages/Calendar.jsx` | state: `cursor`, `moodsByDate`, `selectedDate`, `selectedEntries`, `error` | `toMonthKey(date) → string` (private)<br>`toDateKey(date) → string` (private)<br>`buildGrid(year, month) → (Date\|null)[]` (private)<br>`goToMonth(offset) → void`<br>`selectDay(date) → void` | Depends on `AppLayout`, `MoodBadge`, `api/client.js` | FR-09, UC-02 |
| **Search** (page) | `client/src/pages/Search.jsx` | state: `query`, `results`, `error`; URL state: `searchParams` | `highlight(text, query) → JSX[]` (private)<br>`snippetAround(body, query) → string` (private)<br>`handleSubmit(e) → void` | Depends on `AppLayout`, `MoodBadge`, `api/client.js` | FR-11 |
| **Atlas** (page) | `client/src/pages/Atlas.jsx` | state: `entries`, `error` | `Atlas() → JSX` | Depends on `AppLayout`, `react-leaflet`, `api/client.js` | None (not in given FR list) |
| **SharePage** (page) | `client/src/pages/SharePage.jsx` | state: `entry`, `error` | `SharePage() → JSX` | Depends on `Logo`, `MoodBadge`, `MiniMap`, `api/client.js` (public endpoint, no `AuthContext`) | None (not in given FR list) |

---

## 2. Sequence diagrams

### UC-01 — Write an Entry

Traced from `client/src/pages/WriteEntry.jsx` (create mode, `isEditing = false`) through to the database.

| # | From → To | Call | Data sent | Response |
| --- | --- | --- | --- | --- |
| 1 | User → `WriteEntry` | clicks "Save entry" | — | `handleSave()` runs |
| 2 | `WriteEntry` (client-side check) | `body.trim() === ""` ? | — | **If empty:** sets `bodyError`, stops here — no network call. **If not empty:** continue |
| 3 | `WriteEntry` → `api/client.js` | `post("/entries", payload)` | `{title, body, mood, latitude, longitude, location_name}` (JSON) | — |
| 4 | `api/client.js` → Express `app.js` | `fetch(POST /api/entries)` | same JSON, `credentials: include` (sends JWT cookie) | — |
| 5 | `app.js` → `requireAuth` | middleware check | the `token` cookie | **If missing/invalid:** `401 {error:"Not signed in"}`, flow stops. **If valid:** `req.user` set, continue |
| 6 | `app.js` → `EntriesRouter` | `POST /` handler | `req.body`, `req.user.id` | — |
| 7 | `EntriesRouter` (validation) | `entryInputSchema.safeParse(req.body)` | — | **If invalid** (e.g. empty body, bad mood value, lat without lng): `400 {error: <first issue>}`, flow stops. **If valid:** continue |
| 8 | `EntriesRouter` → PostgreSQL | `INSERT INTO entries (...) VALUES (...) RETURNING ...` via `pool.query` | user_id, title, body, mood, latitude, longitude, location_name | new entry row |
| 9 | `EntriesRouter` → `api/client.js` | response | `201 {entry}` | — |
| 10 | `WriteEntry` (conditional) | `pendingFiles.length > 0`? | — | **If no photos:** skip to step 15. **If photos:** continue |
| 11 | `WriteEntry` → `api/client.js` | `postFormData("/entries/:id/photos", formData)` | multipart form, up to 5 image files | — |
| 12 | `api/client.js` → `EntriesRouter` | `fetch(POST /api/entries/:id/photos)` (through `requireAuth` again, then Multer's `upload.array`) | files written to `server/uploads/` by Multer before the handler runs | — |
| 13 | `EntriesRouter` (ownership check) | `findOwnedEntry(id, userId)` | — | **If not found/not owned:** deletes the just-uploaded files, `404 {error:"Entry not found"}`, flow stops. **If owned:** continue |
| 14 | `EntriesRouter` → PostgreSQL | `INSERT INTO entry_photos (...)` per file | entry_id, filename | photo rows; response `201 {photos}` |
| 15 | `WriteEntry` → React Router | `navigate("/entries/:id")` | — | `SingleEntry` page mounts and separately fetches the saved entry (`GET /entries/:id`) |

### UC-02 — View the Calendar

Traced from `client/src/pages/Calendar.jsx` through to the database, including the "click a day" interaction.

| # | From → To | Call | Data sent | Response |
| --- | --- | --- | --- | --- |
| 1 | User → sidebar | clicks "Calendar" (`AppLayout` nav link) | — | React Router mounts `Calendar` |
| 2 | `Calendar` (on mount / month change) → `api/client.js` | `get("/entries/calendar?month=YYYY-MM")` | — | — |
| 3 | `api/client.js` → `app.js` → `requireAuth` | `fetch(GET /api/entries/calendar)` | JWT cookie | **If missing/invalid:** `401`, flow stops. **If valid:** continue |
| 4 | `app.js` → `EntriesRouter` | `GET /calendar` handler | `req.query.month` | — |
| 5 | `EntriesRouter` (validation) | `monthSchema.safeParse(req.query.month)` | — | **If invalid format:** `400 {error:"Invalid month — expected YYYY-MM"}`, flow stops. **If valid:** continue |
| 6 | `EntriesRouter` → PostgreSQL | grouped `SELECT ... GROUP BY created_at::date` | user_id, month | one row per day-with-entries, each with its mood list |
| 7 | `EntriesRouter` → `Calendar` | response | `200 {days: [{date, moods}]}` | `Calendar` builds `moodsByDate` and renders the colored grid |
| 8 | User → `Calendar` | clicks a day | — | `selectDay(date)` runs |
| 9 | `Calendar` → `api/client.js` | `get("/entries?date=YYYY-MM-DD")` | — | — |
| 10 | `api/client.js` → `requireAuth` → `EntriesRouter` `GET /` | `fetch(GET /api/entries?date=...)` | JWT cookie, `req.query.date` | **If not signed in:** `401`, flow stops |
| 11 | `EntriesRouter` (validation) | `dateSchema.safeParse(req.query.date)` | — | **If invalid format:** `400 {error:"Invalid date — expected YYYY-MM-DD"}`, flow stops. **If valid:** continue |
| 12 | `EntriesRouter` → PostgreSQL | `SELECT ... WHERE user_id=$1 AND created_at::date=$2::date` | user_id, date | matching entries (can be zero) |
| 13 | `EntriesRouter` → `Calendar` | response | `200 {entries}` | `Calendar` renders the day panel (list, or "No entries on this day" if empty) |

### Log in (FR-02)

Traced from `client/src/pages/Login.jsx` through to the database.

| # | From → To | Call | Data sent | Response |
| --- | --- | --- | --- | --- |
| 1 | User → `Login` | submits the form | — | `handleSubmit()` runs |
| 2 | `Login` (client-side check) | `fieldError("email")`, `fieldError("password")` | — | **If either is empty:** inline error shown, stops here — no network call. **If both present:** continue |
| 3 | `Login` → `AuthContext` | `login(email, password)` | — | — |
| 4 | `AuthContext` → `api/client.js` | `post("/auth/login", {email, password})` | JSON `{email, password}` | — |
| 5 | `api/client.js` → `app.js` | `fetch(POST /api/auth/login)` | same JSON | — |
| 6 | `app.js` → `authLimiter` (rate limit) | request count check | — | **If too many attempts in 15 min:** `429 {error:"Too many attempts. Please try again later."}`, flow stops. **If within limit:** continue |
| 7 | `app.js` → `AuthRouter` | `POST /login` handler | `req.body` | — |
| 8 | `AuthRouter` (validation) | `loginSchema.safeParse(req.body)` | — | **If invalid** (e.g. empty email/password): `400 {error:"Invalid email or password"}`, flow stops. **If valid:** continue |
| 9 | `AuthRouter` → PostgreSQL | `SELECT id, name, email, password_hash FROM users WHERE email=$1` | email | user row, or none |
| 10 | `AuthRouter` (check) | row found? | — | **If no user with that email:** `401 {error:"Invalid email or password"}` (same generic message — never reveals whether the email exists), flow stops |
| 11 | `AuthRouter` → `bcrypt` | `bcrypt.compare(password, password_hash)` | — | **If password doesn't match:** `401` with the same generic message, flow stops. **If it matches:** continue |
| 12 | `AuthRouter` → `jsonwebtoken` | `setAuthCookie(res, user)` → `jwt.sign(...)` | user id/email/name | signed JWT set as an httpOnly cookie on the response |
| 13 | `AuthRouter` → `AuthContext` | response | `200 {user}` | `AuthContext` calls `setUser(user)` |
| 14 | `Login` → React Router | `navigate("/entries")` | — | `EntriesList` page mounts |

---

## 3. Activity diagrams

### UC-01 — Write an Entry

- **Start:** User is on the Entries list, clicks "+ New entry"
1. `WriteEntry` page opens in create mode (title/body empty, no mood/location/photos)
2. User optionally: types a title, picks a mood, adds a location (map click or "Use my current location"), selects photo files (staged locally, not yet uploaded)
3. User types the body text
4. User clicks "Save entry"
5. **Decision — is the body empty (after trimming whitespace)?**
   - **Yes:** show inline error "Write something before saving" → back to step 3 (stay on the form)
   - **No:** continue
6. Send `POST /api/entries` with the entered data
7. **Decision — did the server return an error?** (validation failure or not signed in)
   - **Yes:** show the error banner → back to step 3 (stay on the form)
   - **No:** entry is created, continue
8. **Decision — were any photos staged?**
   - **No:** skip to step 10
   - **Yes:** upload them via `POST /api/entries/:id/photos`
     9. **Decision — did the upload fail?**
        - **Yes:** show the error banner (entry itself is still saved)
        - **No:** continue
10. Navigate to the new entry's page
- **End:** `SingleEntry` page is shown with the saved entry

### UC-02 — View the Calendar

- **Start:** User clicks "Calendar" in the sidebar
1. `Calendar` page loads, defaulting to the current month
2. Fetch `GET /api/entries/calendar` for that month
3. **Decision — did the request fail?** (e.g. not signed in)
   - **Yes:** show the error banner, grid stays empty
   - **No:** continue
4. Render the month grid, each day with its mood-colored dots
5. **Loop — user may repeat either of these any number of times:**
   - **a.** Click `‹` or `›` → go back to step 2 for the new month
   - **b.** Click a day →
     6. Fetch `GET /api/entries?date=` that day
     7. **Decision — did the request fail?**
        - **Yes:** show the error banner
        - **No:** show that day's entries in the side panel, or "No entries on this day" if there are none
- **End:** User navigates away from the Calendar page

---

## 4. Component diagram

### Main components

| Component | What it is | Key modules inside it |
| --- | --- | --- |
| Frontend (SPA) | React app, `client/` | Auth (`AuthContext`, `ProtectedRoute`, `Login`, `Register`), Entries (`EntriesList`, `WriteEntry`, `SingleEntry`, mood/location/photo components), Calendar, Search, Atlas, Public Share (`SharePage`), shared `api/client.js` |
| Backend API | Express app, `server/` | Auth (`routes/auth.js`, `middleware/auth.js`), Entries (`routes/entries.js`, `middleware/upload.js`, `utils/pdf.js`, `utils/moods.js`), Public Share (`routes/shareView.js`), shared `app.js` / `server.js` / `db/pool.js` / `middleware/errorHandler.js` |
| Database | PostgreSQL | Tables: `users`, `entries`, `entry_photos`, `share_links` |
| File storage | Local disk, `server/uploads/` | Written/read by `middleware/upload.js`, `routes/entries.js`, `routes/shareView.js`, `utils/pdf.js` |

### Dependencies and interfaces

| From | To | Interface |
| --- | --- | --- |
| Frontend | Backend API | REST over HTTP, JSON bodies (`multipart/form-data` for photo upload), via `fetch` in `client/src/api/client.js`; session carried in an httpOnly JWT cookie |
| Backend API | Database | SQL over a pooled connection (`server/db/pool.js`), parameterized queries only |
| Backend API | File storage | Node `fs`/`fs/promises` and Multer's disk storage engine, local filesystem paths under `server/uploads/` |
| Frontend | OpenStreetMap (external) | Leaflet map tile requests — not part of this app's own backend; used by `LocationPicker`, `MiniMap`, `Atlas` |

### External libraries and which component uses each

| Library | Used in | Purpose |
| --- | --- | --- |
| Express | `server/app.js`, all route files | Web framework / routing |
| pg | `server/db/pool.js` | PostgreSQL client |
| bcrypt | `server/routes/auth.js` | Password hashing |
| jsonwebtoken | `server/routes/auth.js`, `server/middleware/auth.js` | Session tokens |
| zod | `server/routes/auth.js`, `server/routes/entries.js` | Input validation |
| cookie-parser | `server/app.js` | Reads the JWT cookie |
| helmet | `server/app.js` | Security headers |
| cors | `server/app.js` | Cross-origin request control |
| express-rate-limit | `server/routes/auth.js` | Rate-limits `/register` and `/login` |
| multer | `server/middleware/upload.js`, `server/routes/entries.js` | Photo upload handling |
| pdfkit | `server/utils/pdf.js`, `server/routes/entries.js` | PDF generation |
| dotenv | `server/server.js`, `server/db/migrate.js` | Loads `.env` config |
| React + React Router | `client/src/App.jsx` and all pages | SPA framework and routing |
| Leaflet / React-Leaflet | `LocationPicker.jsx`, `MiniMap.jsx`, `Atlas.jsx` | Interactive maps |

---

## 5. Gaps

All eleven functional requirements and both use cases from Phase 1 are
implemented in the current code:

| ID | Status |
| --- | --- |
| FR-01 | Implemented — `server/routes/auth.js` `POST /register` |
| FR-02 | Implemented — `server/routes/auth.js` `POST /login` |
| FR-03 | Implemented — `server/routes/auth.js` `POST /logout` |
| FR-04 | Implemented — `server/routes/entries.js` `POST /` |
| FR-05 | Implemented — `server/routes/entries.js` `GET /` |
| FR-06 | Implemented — `server/routes/entries.js` `PUT /:id`, `DELETE /:id`; confirmation UI in `client/src/components/ConfirmDialog.jsx` |
| FR-07 | Implemented — `findOwnedEntry()` in `server/routes/entries.js`, used by every entry route |
| FR-08 | Implemented — `server/utils/moods.js`, `client/src/moods.js`, `MoodPicker.jsx` |
| FR-09 | Implemented — `server/routes/entries.js` `GET /calendar`, `client/src/pages/Calendar.jsx` |
| FR-10 | Implemented — `server/routes/entries.js` `GET /throwback`, `client/src/components/Throwback.jsx` |
| FR-11 | Implemented — `server/routes/entries.js` `GET /?q=`, `client/src/pages/Search.jsx` |
| UC-01 | Implemented — see Section 2 |
| UC-02 | Implemented — see Section 2 |

**Note on unmapped code:** the codebase also contains working features that
have no FR/UC ID in the Phase 1 list provided — photo attachments
(`entry_photos` table, `PhotoPicker.jsx`), location tagging and the Atlas
map view (`latitude`/`longitude`/`location_name` columns, `LocationPicker.jsx`,
`Atlas.jsx`), revocable share links (`share_links` table, `ShareDialog.jsx`,
`SharePage.jsx`), and PDF export (`utils/pdf.js`). These are real,
implemented, and traceable, but per the instruction not to invent new IDs,
they are listed here rather than assigned an FR number.

**Not yet started (confirmed against project status, not just the code):**
deployment (the app currently only runs locally) and an AI chat companion
feature — neither has any FR/UC ID in the given list either, and neither
has any code in this repository yet.
