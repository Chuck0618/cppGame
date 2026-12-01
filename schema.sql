PRAGMA journal_mode=WAL;
PRAGMA synchronous=NORMAL;

CREATE TABLE IF NOT EXISTS completion_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    level INTEGER NOT NULL CHECK(level BETWEEN 1 AND 4),
    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_completion_records_created
    ON completion_records(created_at DESC, id DESC);
