-- Adds an optional location tag to each entry.
ALTER TABLE entries
    ADD COLUMN latitude NUMERIC(9, 6),
    ADD COLUMN longitude NUMERIC(9, 6),
    ADD COLUMN location_name TEXT;
