const express = require("express");
const fs = require("fs/promises");
const path = require("path");
const crypto = require("crypto");
const PDFDocument = require("pdfkit");
const { z } = require("zod");
const pool = require("../db/pool");
const { upload, UPLOADS_DIR } = require("../middleware/upload");
const { MOOD_VALUES } = require("../utils/moods");
const { renderEntry } = require("../utils/pdf");

const router = express.Router();

const idSchema = z.coerce.number().int().positive();
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD");
const monthSchema = z.string().regex(/^\d{4}-\d{2}$/, "Expected YYYY-MM");

const entryInputSchema = z
  .object({
    title: z
      .string()
      .trim()
      .max(200, "Title is too long")
      .optional()
      .transform((value) => (value ? value : null)),
    body: z.string().trim().min(1, "Write something before saving"),
    mood: z
      .union([z.enum(MOOD_VALUES), z.null()])
      .optional()
      .transform((value) => value ?? null),
    latitude: z
      .union([z.number().min(-90).max(90), z.null()])
      .optional()
      .transform((value) => value ?? null),
    longitude: z
      .union([z.number().min(-180).max(180), z.null()])
      .optional()
      .transform((value) => value ?? null),
    location_name: z
      .union([z.string().trim().max(200), z.null()])
      .optional()
      .transform((value) => (value ? value : null)),
  })
  .refine((data) => (data.latitude === null) === (data.longitude === null), {
    message: "Both latitude and longitude are required together",
    path: ["latitude"],
  });

const ENTRY_COLUMNS =
  "id, title, body, mood, latitude, longitude, location_name, created_at, updated_at";

// Looks up an entry by id, scoped to the signed-in user. Returns null if it
// doesn't exist OR belongs to someone else — callers turn that into a 404
// so we never reveal that another user's entry exists.
async function findOwnedEntry(entryId, userId) {
  const { rows } = await pool.query(
    `SELECT ${ENTRY_COLUMNS} FROM entries WHERE id = $1 AND user_id = $2`,
    [entryId, userId]
  );
  return rows[0] || null;
}

async function getEntryPhotos(entryId) {
  const { rows } = await pool.query(
    `SELECT id, filename, created_at FROM entry_photos WHERE entry_id = $1 ORDER BY created_at ASC`,
    [entryId]
  );
  return rows;
}

async function deleteUploadedFiles(files) {
  await Promise.all(
    (files || []).map((file) => fs.unlink(file.path).catch(() => {}))
  );
}

// GET /api/entries
// GET /api/entries?q=word            — case-insensitive search in title/body
// GET /api/entries?date=YYYY-MM-DD   — entries created on that day
router.get("/", async (req, res) => {
  const conditions = ["user_id = $1"];
  const params = [req.user.id];

  if (req.query.q) {
    const q = String(req.query.q).trim();
    if (q) {
      params.push(`%${q}%`);
      conditions.push(`(title ILIKE $${params.length} OR body ILIKE $${params.length})`);
    }
  }

  if (req.query.date) {
    const dateResult = dateSchema.safeParse(req.query.date);
    if (!dateResult.success) {
      return res.status(400).json({ error: "Invalid date — expected YYYY-MM-DD" });
    }
    params.push(dateResult.data);
    conditions.push(`created_at::date = $${params.length}::date`);
  }

  const { rows } = await pool.query(
    `SELECT ${ENTRY_COLUMNS}
     FROM entries
     WHERE ${conditions.join(" AND ")}
     ORDER BY created_at DESC`,
    params
  );

  res.json({ entries: rows });
});

// GET /api/entries/calendar?month=YYYY-MM
// Every day in the month that has at least one entry, with the mood(s)
// present on that day.
router.get("/calendar", async (req, res) => {
  const monthResult = monthSchema.safeParse(req.query.month);
  if (!monthResult.success) {
    return res.status(400).json({ error: "Invalid month — expected YYYY-MM" });
  }

  // Cast the grouped date to text (to_char) instead of returning a SQL
  // DATE value directly — node-postgres turns DATE columns into JS Date
  // objects at local midnight, which then shift to the wrong day once
  // JSON.stringify converts them to UTC. A plain string sidesteps that.
  const { rows } = await pool.query(
    `SELECT
       to_char(created_at::date, 'YYYY-MM-DD') AS date,
       array_remove(array_agg(DISTINCT mood), NULL) AS moods
     FROM entries
     WHERE user_id = $1
       AND to_char(created_at, 'YYYY-MM') = $2
     GROUP BY created_at::date
     ORDER BY created_at::date`,
    [req.user.id, monthResult.data]
  );

  res.json({ days: rows });
});

// GET /api/entries/throwback
// Entries from the same calendar date 1 week, 1 month, and 1 year ago.
// Only groups that actually have entries are included.
router.get("/throwback", async (req, res) => {
  const targets = [
    { label: "1 week ago", interval: "7 days" },
    { label: "1 month ago", interval: "1 month" },
    { label: "1 year ago", interval: "1 year" },
  ];

  const throwbacks = [];

  for (const target of targets) {
    const { rows } = await pool.query(
      `SELECT ${ENTRY_COLUMNS}
       FROM entries
       WHERE user_id = $1
         AND created_at::date = (CURRENT_DATE - $2::interval)::date
       ORDER BY created_at DESC`,
      [req.user.id, target.interval]
    );

    if (rows.length > 0) {
      throwbacks.push({ label: target.label, entries: rows });
    }
  }

  res.json({ throwbacks });
});

// GET /api/entries/export — every entry, bundled into one PDF.
router.get("/export", async (req, res) => {
  const { rows: entries } = await pool.query(
    `SELECT ${ENTRY_COLUMNS} FROM entries WHERE user_id = $1 ORDER BY created_at DESC`,
    [req.user.id]
  );

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", 'attachment; filename="lumen-journal.pdf"');

  const doc = new PDFDocument({ margin: 50 });
  doc.pipe(res);

  if (entries.length === 0) {
    doc.fontSize(14).fillColor("#1F3354").text("No entries yet.");
  }

  for (let i = 0; i < entries.length; i++) {
    const photos = await getEntryPhotos(entries[i].id);
    renderEntry(doc, entries[i], photos);
    if (i < entries.length - 1) doc.addPage();
  }

  doc.end();
});

// POST /api/entries — create a new entry.
router.post("/", async (req, res) => {
  const parsed = entryInputSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }

  const { title, body, mood, latitude, longitude, location_name } = parsed.data;

  const { rows } = await pool.query(
    `INSERT INTO entries (user_id, title, body, mood, latitude, longitude, location_name)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING ${ENTRY_COLUMNS}`,
    [req.user.id, title, body, mood, latitude, longitude, location_name]
  );

  res.status(201).json({ entry: rows[0] });
});

// GET /api/entries/:id — a single entry, with its photos.
router.get("/:id", async (req, res) => {
  const idResult = idSchema.safeParse(req.params.id);
  if (!idResult.success) {
    return res.status(404).json({ error: "Entry not found" });
  }

  const entry = await findOwnedEntry(idResult.data, req.user.id);
  if (!entry) {
    return res.status(404).json({ error: "Entry not found" });
  }

  const photos = await getEntryPhotos(entry.id);
  res.json({ entry: { ...entry, photos } });
});

// PUT /api/entries/:id — update title/body/mood/location, bumps updated_at.
router.put("/:id", async (req, res) => {
  const idResult = idSchema.safeParse(req.params.id);
  if (!idResult.success) {
    return res.status(404).json({ error: "Entry not found" });
  }

  const parsed = entryInputSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }

  const { title, body, mood, latitude, longitude, location_name } = parsed.data;

  const { rows } = await pool.query(
    `UPDATE entries
     SET title = $1, body = $2, mood = $3, latitude = $4, longitude = $5,
         location_name = $6, updated_at = now()
     WHERE id = $7 AND user_id = $8
     RETURNING ${ENTRY_COLUMNS}`,
    [title, body, mood, latitude, longitude, location_name, idResult.data, req.user.id]
  );

  if (rows.length === 0) {
    return res.status(404).json({ error: "Entry not found" });
  }

  res.json({ entry: rows[0] });
});

// DELETE /api/entries/:id
router.delete("/:id", async (req, res) => {
  const idResult = idSchema.safeParse(req.params.id);
  if (!idResult.success) {
    return res.status(404).json({ error: "Entry not found" });
  }

  // Delete photo files from disk too — ON DELETE CASCADE only cleans up
  // the database rows, not the files sitting in uploads/.
  const photos = await getEntryPhotos(idResult.data);

  const { rows } = await pool.query(
    `DELETE FROM entries WHERE id = $1 AND user_id = $2 RETURNING id`,
    [idResult.data, req.user.id]
  );

  if (rows.length === 0) {
    return res.status(404).json({ error: "Entry not found" });
  }

  await Promise.all(
    photos.map((photo) =>
      fs.unlink(path.join(UPLOADS_DIR, photo.filename)).catch(() => {})
    )
  );

  res.status(204).end();
});

// GET /api/entries/:id/export — a single entry as a PDF.
router.get("/:id/export", async (req, res) => {
  const idResult = idSchema.safeParse(req.params.id);
  if (!idResult.success) {
    return res.status(404).json({ error: "Entry not found" });
  }

  const entry = await findOwnedEntry(idResult.data, req.user.id);
  if (!entry) {
    return res.status(404).json({ error: "Entry not found" });
  }

  const photos = await getEntryPhotos(entry.id);

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="entry-${entry.id}.pdf"`);

  const doc = new PDFDocument({ margin: 50 });
  doc.pipe(res);
  renderEntry(doc, entry, photos);
  doc.end();
});

// POST /api/entries/:id/photos — upload up to 5 photos at once.
router.post("/:id/photos", upload.array("photos", 5), async (req, res) => {
  const idResult = idSchema.safeParse(req.params.id);
  if (!idResult.success) {
    await deleteUploadedFiles(req.files);
    return res.status(404).json({ error: "Entry not found" });
  }

  const entry = await findOwnedEntry(idResult.data, req.user.id);
  if (!entry) {
    await deleteUploadedFiles(req.files);
    return res.status(404).json({ error: "Entry not found" });
  }

  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ error: "No photos were uploaded" });
  }

  const inserted = [];
  for (const file of req.files) {
    const { rows } = await pool.query(
      `INSERT INTO entry_photos (entry_id, filename) VALUES ($1, $2)
       RETURNING id, filename, created_at`,
      [entry.id, file.filename]
    );
    inserted.push(rows[0]);
  }

  res.status(201).json({ photos: inserted });
});

// DELETE /api/entries/:id/photos/:photoId
router.delete("/:id/photos/:photoId", async (req, res) => {
  const idResult = idSchema.safeParse(req.params.id);
  const photoIdResult = idSchema.safeParse(req.params.photoId);
  if (!idResult.success || !photoIdResult.success) {
    return res.status(404).json({ error: "Photo not found" });
  }

  const entry = await findOwnedEntry(idResult.data, req.user.id);
  if (!entry) {
    return res.status(404).json({ error: "Photo not found" });
  }

  const { rows } = await pool.query(
    `DELETE FROM entry_photos WHERE id = $1 AND entry_id = $2 RETURNING filename`,
    [photoIdResult.data, entry.id]
  );

  if (rows.length === 0) {
    return res.status(404).json({ error: "Photo not found" });
  }

  await fs.unlink(path.join(UPLOADS_DIR, rows[0].filename)).catch(() => {});

  res.status(204).end();
});

// GET /api/entries/:id/photos/:photoId/file — serve the actual image.
router.get("/:id/photos/:photoId/file", async (req, res) => {
  const idResult = idSchema.safeParse(req.params.id);
  const photoIdResult = idSchema.safeParse(req.params.photoId);
  if (!idResult.success || !photoIdResult.success) {
    return res.status(404).json({ error: "Photo not found" });
  }

  const entry = await findOwnedEntry(idResult.data, req.user.id);
  if (!entry) {
    return res.status(404).json({ error: "Photo not found" });
  }

  const { rows } = await pool.query(
    `SELECT filename FROM entry_photos WHERE id = $1 AND entry_id = $2`,
    [photoIdResult.data, entry.id]
  );

  if (rows.length === 0) {
    return res.status(404).json({ error: "Photo not found" });
  }

  res.sendFile(path.join(UPLOADS_DIR, rows[0].filename));
});

// GET /api/entries/:id/share — current share link for this entry, if any.
router.get("/:id/share", async (req, res) => {
  const idResult = idSchema.safeParse(req.params.id);
  if (!idResult.success) {
    return res.status(404).json({ error: "Entry not found" });
  }

  const entry = await findOwnedEntry(idResult.data, req.user.id);
  if (!entry) {
    return res.status(404).json({ error: "Entry not found" });
  }

  const { rows } = await pool.query(
    `SELECT token FROM share_links WHERE entry_id = $1`,
    [entry.id]
  );

  res.json({ token: rows[0]?.token || null });
});

// POST /api/entries/:id/share — create (or return the existing) share link.
router.post("/:id/share", async (req, res) => {
  const idResult = idSchema.safeParse(req.params.id);
  if (!idResult.success) {
    return res.status(404).json({ error: "Entry not found" });
  }

  const entry = await findOwnedEntry(idResult.data, req.user.id);
  if (!entry) {
    return res.status(404).json({ error: "Entry not found" });
  }

  const existing = await pool.query(
    `SELECT token FROM share_links WHERE entry_id = $1`,
    [entry.id]
  );
  if (existing.rows.length > 0) {
    return res.json({ token: existing.rows[0].token });
  }

  const token = crypto.randomBytes(24).toString("hex");
  await pool.query(
    `INSERT INTO share_links (entry_id, token) VALUES ($1, $2)`,
    [entry.id, token]
  );

  res.status(201).json({ token });
});

// DELETE /api/entries/:id/share — revoke the share link, if any.
router.delete("/:id/share", async (req, res) => {
  const idResult = idSchema.safeParse(req.params.id);
  if (!idResult.success) {
    return res.status(404).json({ error: "Entry not found" });
  }

  const entry = await findOwnedEntry(idResult.data, req.user.id);
  if (!entry) {
    return res.status(404).json({ error: "Entry not found" });
  }

  await pool.query(`DELETE FROM share_links WHERE entry_id = $1`, [entry.id]);

  res.status(204).end();
});

module.exports = router;
