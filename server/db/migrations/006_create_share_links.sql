-- A read-only public link for a single entry. One active link per entry:
-- "revoke" just deletes the row. token is a long random string — anyone
-- who has it can view the entry (read-only) without signing in.
CREATE TABLE share_links (
    id         SERIAL PRIMARY KEY,
    entry_id   INTEGER NOT NULL UNIQUE REFERENCES entries(id) ON DELETE CASCADE,
    token      TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
