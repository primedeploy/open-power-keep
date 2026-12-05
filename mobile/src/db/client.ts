import * as SQLite from 'expo-sqlite'

let db: SQLite.SQLiteDatabase | null = null
let ftsReady = false

export function getDb(): SQLite.SQLiteDatabase {
  if (!db) throw new Error('Database is not open')
  return db
}

export function hasFts(): boolean {
  return ftsReady
}

export function openKeepDatabase(): SQLite.SQLiteDatabase {
  if (db) return db
  db = SQLite.openDatabaseSync('open-keep.db')
  try {
    db.execSync('PRAGMA journal_mode = WAL')
  } catch {
    // WAL is unavailable on some web builds.
  }
  db.execSync('PRAGMA foreign_keys = ON')
  migrate(db)
  return db
}

function migrate(handle: SQLite.SQLiteDatabase): void {
  handle.execSync(`
    CREATE TABLE IF NOT EXISTS notes (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL DEFAULT 'text',
      title TEXT NOT NULL DEFAULT '',
      body TEXT NOT NULL DEFAULT '',
      color TEXT NOT NULL DEFAULT 'default',
      pinned INTEGER NOT NULL DEFAULT 0,
      archived INTEGER NOT NULL DEFAULT 0,
      trashed INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      position REAL NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS note_items (
      id TEXT PRIMARY KEY,
      note_id TEXT NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
      text TEXT NOT NULL DEFAULT '',
      checked INTEGER NOT NULL DEFAULT 0,
      position REAL NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS labels (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE COLLATE NOCASE
    );

    CREATE TABLE IF NOT EXISTS note_labels (
      note_id TEXT NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
      label_id TEXT NOT NULL REFERENCES labels(id) ON DELETE CASCADE,
      PRIMARY KEY (note_id, label_id)
    );

    CREATE TABLE IF NOT EXISTS diagrams (
      id TEXT PRIMARY KEY,
      kind TEXT NOT NULL DEFAULT 'flow',
      title TEXT NOT NULL DEFAULT '',
      data TEXT NOT NULL DEFAULT '{"nodes":[],"edges":[]}',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS kanban_cards (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL DEFAULT '',
      column_id TEXT NOT NULL DEFAULT 'todo',
      position REAL NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_notes_view
      ON notes(trashed, archived, pinned DESC, position DESC);
    CREATE INDEX IF NOT EXISTS idx_note_items_note ON note_items(note_id, position);
    CREATE INDEX IF NOT EXISTS idx_note_labels_label ON note_labels(label_id);
    CREATE INDEX IF NOT EXISTS idx_kanban_cards_column ON kanban_cards(column_id, position);
  `)

  const diagramColumns = handle.getAllSync<{ name: string }>(`PRAGMA table_info(diagrams)`)
  if (!diagramColumns.some((c) => c.name === 'kind')) {
    handle.execSync(`ALTER TABLE diagrams ADD COLUMN kind TEXT NOT NULL DEFAULT 'flow'`)
  }

  try {
    handle.execSync(`
      CREATE VIRTUAL TABLE IF NOT EXISTS notes_fts USING fts5(
        title, body, content='notes', content_rowid='rowid', tokenize='unicode61 remove_diacritics 2'
      );
      CREATE TRIGGER IF NOT EXISTS notes_fts_ai AFTER INSERT ON notes BEGIN
        INSERT INTO notes_fts(rowid, title, body) VALUES (new.rowid, new.title, new.body);
      END;
      CREATE TRIGGER IF NOT EXISTS notes_fts_ad AFTER DELETE ON notes BEGIN
        INSERT INTO notes_fts(notes_fts, rowid, title, body) VALUES ('delete', old.rowid, old.title, old.body);
      END;
      CREATE TRIGGER IF NOT EXISTS notes_fts_au AFTER UPDATE ON notes BEGIN
        INSERT INTO notes_fts(notes_fts, rowid, title, body) VALUES ('delete', old.rowid, old.title, old.body);
        INSERT INTO notes_fts(rowid, title, body) VALUES (new.rowid, new.title, new.body);
      END;
    `)
    ftsReady = true
  } catch {
    ftsReady = false
  }
}
