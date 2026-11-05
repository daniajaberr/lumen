-- Adds an optional mood to each entry. NULL means "no mood recorded."
ALTER TABLE entries
    ADD COLUMN mood TEXT CHECK (mood IN ('great', 'good', 'okay', 'low', 'awful'));
