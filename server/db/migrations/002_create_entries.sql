-- Entries table: one row per journal entry, owned by a user.
CREATE TABLE entries (
    id         SERIAL PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title      TEXT,
    body       TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Speeds up "this user's entries, newest first" queries (Phase 2).
CREATE INDEX idx_entries_user_id_created_at ON entries (user_id, created_at);
