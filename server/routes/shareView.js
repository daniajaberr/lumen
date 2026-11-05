// Public, read-only routes for viewing a shared entry via its token.
// Deliberately NOT behind requireAuth — anyone with a valid, unrevoked
// token can view (but never edit or delete) that one entry.
const express = require("express");
const path = require("path");
const { z } = require("zod");
const pool = require("../db/pool");
const { UPLOADS_DIR } = require("../middleware/upload");

const router = express.Router();

const idSchema = z.coerce.number().int().positive();

const ENTRY_COLUMNS =
  "e.id, e.title, e.body, e.mood, e.latitude, e.longitude, e.location_name, e.created_at";

// Looks up the entry behind a share token. Returns null if the token is
// unknown/invalid/revoked — callers turn that into a 404.
async function findSharedEntry(token) {
  const { rows } = await pool.query(
    `SELECT ${ENTRY_COLUMNS}
     FROM share_links sl
     JOIN entries e ON e.id = sl.entry_id
     WHERE sl.token = $1`,
    [token]
  );
  return rows[0] || null;
}

// GET /api/share/:token
router.get("/:token", async (req, res) => {
  const entry = await findSharedEntry(req.params.token);
  if (!entry) {
    return res.status(404).json({ error: "This link is invalid or has been revoked." });
  }

  const { rows: photos } = await pool.query(
    `SELECT id, filename FROM entry_photos WHERE entry_id = $1 ORDER BY created_at ASC`,
    [entry.id]
  );

  res.json({ entry: { ...entry, photos } });
});

// GET /api/share/:token/photos/:photoId/file
router.get("/:token/photos/:photoId/file", async (req, res) => {
  const photoIdResult = idSchema.safeParse(req.params.photoId);
  if (!photoIdResult.success) {
    return res.status(404).json({ error: "Photo not found" });
  }

  const entry = await findSharedEntry(req.params.token);
  if (!entry) {
    return res.status(404).json({ error: "This link is invalid or has been revoked." });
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

module.exports = router;
