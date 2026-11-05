-- Photos attached to an entry. The actual image files live on disk under
-- server/uploads/ — this table just tracks which files belong to which
-- entry. filename is the name on disk (random, not the original upload
-- name, to avoid collisions and path-traversal tricks).
CREATE TABLE entry_photos (
    id         SERIAL PRIMARY KEY,
    entry_id   INTEGER NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
    filename   TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_entry_photos_entry_id ON entry_photos (entry_id);
