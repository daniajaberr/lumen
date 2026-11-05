// Shared PDF-rendering logic used by both the single-entry export and the
// full-journal export, so the two routes don't duplicate formatting code.
const path = require("path");
const { MOODS } = require("./moods");
const { UPLOADS_DIR } = require("../middleware/upload");

function formatDate(isoString) {
  return new Date(isoString).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

// Writes one entry (title, date, mood, location, body, photos) onto the
// current page of a pdfkit document.
function renderEntry(doc, entry, photos) {
  doc.fontSize(18).fillColor("#1F3354").text(entry.title || "Untitled", { continued: false });

  doc.moveDown(0.2);
  doc.fontSize(10).fillColor("#6b7a94").text(formatDate(entry.created_at));

  const mood = MOODS.find((m) => m.value === entry.mood);
  if (mood) {
    doc.fontSize(10).fillColor("#6b7a94").text(`Mood: ${mood.emoji} ${mood.label}`);
  }

  if (entry.location_name) {
    doc.fontSize(10).fillColor("#6b7a94").text(`Location: ${entry.location_name}`);
  }

  doc.moveDown(0.6);
  doc.fontSize(12).fillColor("#1F3354").text(entry.body, { lineGap: 4 });

  if (photos && photos.length > 0) {
    doc.moveDown(0.6);
    for (const photo of photos) {
      // pdfkit can only embed JPEG and PNG — skip anything else (e.g. webp)
      // rather than crashing the whole export.
      const ext = path.extname(photo.filename).toLowerCase();
      if (ext !== ".jpg" && ext !== ".jpeg" && ext !== ".png") continue;

      try {
        const filePath = path.join(UPLOADS_DIR, photo.filename);
        doc.image(filePath, { fit: [240, 240] });
        doc.moveDown(0.3);
      } catch {
        // Skip photos that fail to load rather than failing the export.
      }
    }
  }
}

module.exports = { renderEntry };
