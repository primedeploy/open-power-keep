import { join, dirname } from 'node:path'
import { copyFileSync, existsSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { app } from 'electron'
import Database from 'better-sqlite3'
import type {
  BackupSnapshot,
  Diagram,
  DiagramDraft,
  DiagramKind,
  KanbanCard,
  KanbanCardDraft,
  KanbanColumn,
  Label,
  Note,
  NoteDraft,
  NoteFilter,
  NoteItem
} from '../shared/types'

let db: Database.Database

/** Apple Silicon: unified memory makes a large mmap window cheap and fast. */
function tune(handle: Database.Database): void {
  handle.pragma('journal_mode = WAL')
  handle.pragma('synchronous = NORMAL')
  handle.pragma('temp_store = MEMORY')
  handle.pragma('mmap_size = 268435456')
  handle.pragma('cache_size = -32000')
  handle.pragma('foreign_keys = ON')
}

function migrate(handle: Database.Database): void {
  handle.exec(`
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

  const diagramColumns = handle.prepare(`PRAGMA table_info(diagrams)`).all() as Array<{
    name: string
  }>
  if (!diagramColumns.some((c) => c.name === 'kind')) {
    handle.exec(`ALTER TABLE diagrams ADD COLUMN kind TEXT NOT NULL DEFAULT 'flow'`)
  }
}

/** Carries the database over from the pre-rename "Open Keep" userData folder. */
function adoptLegacyDatabase(file: string): void {
  if (existsSync(file)) return
  const legacy = join(dirname(dirname(file)), 'Open Keep', 'open-keep.db')
  if (!existsSync(legacy)) return
  for (const suffix of ['', '-wal', '-shm']) {
    if (existsSync(legacy + suffix)) copyFileSync(legacy + suffix, file + suffix)
  }
}

export function openDatabase(): Database.Database {
  if (db) return db
  const file = join(app.getPath('userData'), 'open-keep.db')
  adoptLegacyDatabase(file)
  db = new Database(file)
  tune(db)
  migrate(db)
  return db
}

export function closeDatabase(): void {
  if (!db) return
  db.pragma('wal_checkpoint(TRUNCATE)')
  db.close()
}

type NoteRow = {
  id: string
  type: string
  title: string
  body: string
  color: string
  pinned: number
  archived: number
  trashed: number
  created_at: number
  updated_at: number
  position: number
}

function hydrate(rows: NoteRow[]): Note[] {
  if (rows.length === 0) return []
  const ids = rows.map((r) => r.id)
  const placeholders = ids.map(() => '?').join(',')

  const itemRows = db
    .prepare(
      `SELECT id, note_id, text, checked, position FROM note_items
       WHERE note_id IN (${placeholders}) ORDER BY position ASC`
    )
    .all(...ids) as Array<{
    id: string
    note_id: string
    text: string
    checked: number
    position: number
  }>

  const labelRows = db
    .prepare(
      `SELECT nl.note_id, l.name FROM note_labels nl
       JOIN labels l ON l.id = nl.label_id
       WHERE nl.note_id IN (${placeholders}) ORDER BY l.name ASC`
    )
    .all(...ids) as Array<{ note_id: string; name: string }>

  const itemsBy = new Map<string, NoteItem[]>()
  for (const r of itemRows) {
    const list = itemsBy.get(r.note_id) ?? []
    list.push({
      id: r.id,
      noteId: r.note_id,
      text: r.text,
      checked: r.checked === 1,
      position: r.position
    })
    itemsBy.set(r.note_id, list)
  }

  const labelsBy = new Map<string, string[]>()
  for (const r of labelRows) {
    const list = labelsBy.get(r.note_id) ?? []
    list.push(r.name)
    labelsBy.set(r.note_id, list)
  }

  return rows.map((r) => ({
    id: r.id,
    type: r.type === 'list' ? r.type : 'text',
    title: r.title,
    body: r.body,
    color: r.color,
    pinned: r.pinned === 1,
    archived: r.archived === 1,
    trashed: r.trashed === 1,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    position: r.position,
    labels: labelsBy.get(r.id) ?? [],
    items: itemsBy.get(r.id) ?? []
  }))
}

/** FTS5 needs a sanitized prefix query; free text with punctuation breaks the parser. */
function ftsQuery(raw: string): string {
  const terms = raw
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
  if (terms.length === 0) return ''
  return terms.map((t) => `"${t}"*`).join(' AND ')
}

export function listNotes(filter: NoteFilter): Note[] {
  const where: string[] = []
  const params: unknown[] = []

  if (filter.view === 'trash') {
    where.push('n.trashed = 1')
  } else {
    where.push('n.trashed = 0')
    where.push(filter.view === 'archive' ? 'n.archived = 1' : 'n.archived = 0')
  }

  if (filter.view === 'label' && filter.label) {
    where.push(
      `EXISTS (SELECT 1 FROM note_labels nl JOIN labels l ON l.id = nl.label_id
               WHERE nl.note_id = n.id AND l.name = ? COLLATE NOCASE)`
    )
    params.push(filter.label)
  }

  const match = filter.query ? ftsQuery(filter.query) : ''
  if (match) {
    where.push('n.rowid IN (SELECT rowid FROM notes_fts WHERE notes_fts MATCH ?)')
    params.push(match)
  }

  const rows = db
    .prepare(
      `SELECT n.id, n.type, n.title, n.body, n.color, n.pinned, n.archived, n.trashed,
              n.created_at, n.updated_at, n.position
       FROM notes n
       WHERE ${where.join(' AND ')}
       ORDER BY n.pinned DESC, n.position DESC, n.updated_at DESC`
    )
    .all(...params) as NoteRow[]

  return hydrate(rows)
}

export function getNote(id: string): Note | null {
  const row = db.prepare(`SELECT * FROM notes WHERE id = ?`).get(id) as NoteRow | undefined
  return row ? (hydrate([row])[0] ?? null) : null
}

const syncLabels = (noteId: string, names: string[]): void => {
  db.prepare(`DELETE FROM note_labels WHERE note_id = ?`).run(noteId)
  const insertLabel = db.prepare(`INSERT OR IGNORE INTO labels (id, name) VALUES (?, ?)`)
  const findLabel = db.prepare(`SELECT id FROM labels WHERE name = ? COLLATE NOCASE`)
  const link = db.prepare(`INSERT OR IGNORE INTO note_labels (note_id, label_id) VALUES (?, ?)`)
  for (const raw of names) {
    const name = raw.trim()
    if (!name) continue
    insertLabel.run(randomUUID(), name)
    const found = findLabel.get(name) as { id: string } | undefined
    if (found) link.run(noteId, found.id)
  }
}

const syncItems = (noteId: string, items: NonNullable<NoteDraft['items']>): void => {
  db.prepare(`DELETE FROM note_items WHERE note_id = ?`).run(noteId)
  const insert = db.prepare(
    `INSERT INTO note_items (id, note_id, text, checked, position) VALUES (?, ?, ?, ?, ?)`
  )
  items.forEach((item, index) => {
    insert.run(item.id ?? randomUUID(), noteId, item.text, item.checked ? 1 : 0, item.position ?? index)
  })
}

export function createNote(draft: NoteDraft): Note {
  const id = randomUUID()
  const now = Date.now()
  const run = db.transaction(() => {
    const maxPosition =
      (db.prepare(`SELECT MAX(position) AS p FROM notes`).get() as { p: number | null }).p ?? 0
    db.prepare(
      `INSERT INTO notes (id, type, title, body, color, pinned, archived, trashed, created_at, updated_at, position)
       VALUES (?, ?, ?, ?, ?, ?, 0, 0, ?, ?, ?)`
    ).run(
      id,
      draft.type ?? 'text',
      draft.title ?? '',
      draft.body ?? '',
      draft.color ?? 'default',
      draft.pinned ? 1 : 0,
      now,
      now,
      maxPosition + 1
    )
    if (draft.labels) syncLabels(id, draft.labels)
    if (draft.items) syncItems(id, draft.items)
  })
  run()
  return getNote(id) as Note
}

const COLUMN_BY_FIELD: Record<string, string> = {
  type: 'type',
  title: 'title',
  body: 'body',
  color: 'color',
  pinned: 'pinned',
  archived: 'archived',
  trashed: 'trashed',
  position: 'position'
}

export function updateNote(id: string, draft: NoteDraft): Note | null {
  const run = db.transaction(() => {
    const sets: string[] = []
    const params: unknown[] = []
    for (const [field, column] of Object.entries(COLUMN_BY_FIELD)) {
      const value = (draft as Record<string, unknown>)[field]
      if (value === undefined) continue
      sets.push(`${column} = ?`)
      params.push(typeof value === 'boolean' ? (value ? 1 : 0) : value)
    }
    sets.push('updated_at = ?')
    params.push(Date.now())
    params.push(id)
    db.prepare(`UPDATE notes SET ${sets.join(', ')} WHERE id = ?`).run(...params)
    if (draft.labels) syncLabels(id, draft.labels)
    if (draft.items) syncItems(id, draft.items)
  })
  run()
  return getNote(id)
}

export function deleteNote(id: string): void {
  db.prepare(`DELETE FROM notes WHERE id = ?`).run(id)
}

export function emptyTrash(): void {
  db.prepare(`DELETE FROM notes WHERE trashed = 1`).run()
}

export function reorderNotes(ids: string[]): void {
  const update = db.prepare(`UPDATE notes SET position = ? WHERE id = ?`)
  db.transaction(() => {
    const total = ids.length
    ids.forEach((id, index) => update.run(total - index, id))
  })()
}

export function listLabels(): Label[] {
  return db.prepare(`SELECT id, name FROM labels ORDER BY name COLLATE NOCASE ASC`).all() as Label[]
}

export function createLabel(name: string): Label[] {
  const clean = name.trim()
  if (clean) db.prepare(`INSERT OR IGNORE INTO labels (id, name) VALUES (?, ?)`).run(randomUUID(), clean)
  return listLabels()
}

export function renameLabel(id: string, name: string): Label[] {
  const clean = name.trim()
  if (clean) db.prepare(`UPDATE labels SET name = ? WHERE id = ?`).run(clean, id)
  return listLabels()
}

export function deleteLabel(id: string): Label[] {
  db.prepare(`DELETE FROM labels WHERE id = ?`).run(id)
  return listLabels()
}

export function getSetting(key: string): string | null {
  const row = db.prepare(`SELECT value FROM settings WHERE key = ?`).get(key) as
    | { value: string }
    | undefined
  return row?.value ?? null
}

export function deleteSetting(key: string): void {
  db.prepare(`DELETE FROM settings WHERE key = ?`).run(key)
}

export function setSetting(key: string, value: string): void {
  db.prepare(
    `INSERT INTO settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`
  ).run(key, value)
}

export function exportAll(): BackupSnapshot {
  const rows = db.prepare(`SELECT * FROM notes ORDER BY created_at ASC`).all() as NoteRow[]
  return {
    notes: hydrate(rows),
    labels: listLabels(),
    diagrams: listDiagrams(),
    kanbanCards: listKanbanCards(),
    exportedAt: Date.now()
  }
}

/**
 * Merges a backup into the current database: notes, diagrams, and kanban cards are upserted
 * by id (so re-importing the same backup is a no-op), labels are matched/created by name.
 * Existing local data not present in the backup is left untouched.
 */
export function importAll(data: {
  notes?: Note[]
  labels?: Label[]
  diagrams?: Diagram[]
  kanbanCards?: KanbanCard[]
}): void {
  const run = db.transaction(() => {
    for (const label of data.labels ?? []) {
      db.prepare(`INSERT OR IGNORE INTO labels (id, name) VALUES (?, ?)`).run(
        label.id,
        label.name.trim()
      )
    }

    const upsertNote = db.prepare(
      `INSERT INTO notes (id, type, title, body, color, pinned, archived, trashed, created_at, updated_at, position)
       VALUES (@id, @type, @title, @body, @color, @pinned, @archived, @trashed, @created_at, @updated_at, @position)
       ON CONFLICT(id) DO UPDATE SET
         type = excluded.type, title = excluded.title, body = excluded.body, color = excluded.color,
         pinned = excluded.pinned, archived = excluded.archived, trashed = excluded.trashed,
         created_at = excluded.created_at, updated_at = excluded.updated_at, position = excluded.position`
    )
    for (const note of data.notes ?? []) {
      upsertNote.run({
        id: note.id,
        type: note.type,
        title: note.title,
        body: note.body,
        color: note.color,
        pinned: note.pinned ? 1 : 0,
        archived: note.archived ? 1 : 0,
        trashed: note.trashed ? 1 : 0,
        created_at: note.createdAt,
        updated_at: note.updatedAt,
        position: note.position
      })
      syncItems(
        note.id,
        note.items.map((item) => ({ id: item.id, text: item.text, checked: item.checked, position: item.position }))
      )
      syncLabels(note.id, note.labels)
    }

    const upsertDiagram = db.prepare(
      `INSERT INTO diagrams (id, kind, title, data, created_at, updated_at)
       VALUES (@id, @kind, @title, @data, @created_at, @updated_at)
       ON CONFLICT(id) DO UPDATE SET
         kind = excluded.kind, title = excluded.title, data = excluded.data,
         created_at = excluded.created_at, updated_at = excluded.updated_at`
    )
    for (const diagram of data.diagrams ?? []) {
      upsertDiagram.run({
        id: diagram.id,
        kind: diagram.kind,
        title: diagram.title,
        data: diagram.data,
        created_at: diagram.createdAt,
        updated_at: diagram.updatedAt
      })
    }

    const upsertKanbanCard = db.prepare(
      `INSERT INTO kanban_cards (id, title, column_id, position, created_at, updated_at)
       VALUES (@id, @title, @column_id, @position, @created_at, @updated_at)
       ON CONFLICT(id) DO UPDATE SET
         title = excluded.title, column_id = excluded.column_id, position = excluded.position,
         created_at = excluded.created_at, updated_at = excluded.updated_at`
    )
    for (const card of data.kanbanCards ?? []) {
      upsertKanbanCard.run({
        id: card.id,
        title: card.title,
        column_id: card.column,
        position: card.position,
        created_at: card.createdAt,
        updated_at: card.updatedAt
      })
    }
  })
  run()
}

/** Makes the database match a snapshot. Records missing from it are deleted. */
export function replaceAll(data: BackupSnapshot): void {
  const run = db.transaction(() => {
    importAll(data)
    deleteMissing('notes', data.notes.map((note) => note.id))
    deleteMissing('diagrams', data.diagrams.map((diagram) => diagram.id))
    deleteMissing('kanban_cards', data.kanbanCards.map((card) => card.id))
    const keep = new Set(data.labels.map((label) => label.name.trim().toLowerCase()))
    const existing = db.prepare(`SELECT id, name FROM labels`).all() as Label[]
    const removeLabel = db.prepare(`DELETE FROM labels WHERE id = ?`)
    for (const label of existing) {
      if (!keep.has(label.name.trim().toLowerCase())) removeLabel.run(label.id)
    }
  })
  run()
}

function deleteMissing(table: 'notes' | 'diagrams' | 'kanban_cards', ids: string[]): void {
  if (ids.length === 0) {
    db.prepare(`DELETE FROM ${table}`).run()
    return
  }
  db.prepare(`DELETE FROM ${table} WHERE id NOT IN (${ids.map(() => '?').join(',')})`).run(...ids)
}

type DiagramRow = {
  id: string
  kind: string
  title: string
  data: string
  created_at: number
  updated_at: number
}

const hydrateDiagram = (r: DiagramRow): Diagram => ({
  id: r.id,
  kind: r.kind === 'er' || r.kind === 'mindmap' ? r.kind : 'flow',
  title: r.title,
  data: r.data,
  createdAt: r.created_at,
  updatedAt: r.updated_at
})

export function listDiagrams(): Diagram[] {
  const rows = db
    .prepare(`SELECT * FROM diagrams ORDER BY updated_at DESC`)
    .all() as DiagramRow[]
  return rows.map(hydrateDiagram)
}

export function getDiagram(id: string): Diagram | null {
  const row = db.prepare(`SELECT * FROM diagrams WHERE id = ?`).get(id) as DiagramRow | undefined
  return row ? hydrateDiagram(row) : null
}

const DEFAULT_DIAGRAM_TITLE: Record<DiagramKind, string> = {
  flow: 'Untitled diagram',
  er: 'Untitled database',
  mindmap: 'Untitled mind map'
}

export function createDiagram(draft: DiagramDraft): Diagram {
  const id = randomUUID()
  const now = Date.now()
  const kind: DiagramKind = draft.kind === 'er' || draft.kind === 'mindmap' ? draft.kind : 'flow'
  db.prepare(
    `INSERT INTO diagrams (id, kind, title, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`
  ).run(id, kind, draft.title ?? DEFAULT_DIAGRAM_TITLE[kind], draft.data ?? '{"nodes":[],"edges":[]}', now, now)
  return getDiagram(id) as Diagram
}

export function updateDiagram(id: string, draft: DiagramDraft): Diagram | null {
  const sets: string[] = []
  const params: unknown[] = []
  if (draft.title !== undefined) {
    sets.push('title = ?')
    params.push(draft.title)
  }
  if (draft.data !== undefined) {
    sets.push('data = ?')
    params.push(draft.data)
  }
  sets.push('updated_at = ?')
  params.push(Date.now())
  params.push(id)
  db.prepare(`UPDATE diagrams SET ${sets.join(', ')} WHERE id = ?`).run(...params)
  return getDiagram(id)
}

export function deleteDiagram(id: string): void {
  db.prepare(`DELETE FROM diagrams WHERE id = ?`).run(id)
}

const KANBAN_COLUMNS: KanbanColumn[] = ['todo', 'doing', 'freeze', 'done']

type KanbanCardRow = {
  id: string
  title: string
  column_id: string
  position: number
  created_at: number
  updated_at: number
}

const hydrateKanbanCard = (r: KanbanCardRow): KanbanCard => ({
  id: r.id,
  title: r.title,
  column: KANBAN_COLUMNS.includes(r.column_id as KanbanColumn) ? (r.column_id as KanbanColumn) : 'todo',
  position: r.position,
  createdAt: r.created_at,
  updatedAt: r.updated_at
})

export function listKanbanCards(): KanbanCard[] {
  const rows = db
    .prepare(`SELECT * FROM kanban_cards ORDER BY position ASC`)
    .all() as KanbanCardRow[]
  return rows.map(hydrateKanbanCard)
}

export function createKanbanCard(draft: KanbanCardDraft): KanbanCard {
  const id = randomUUID()
  const now = Date.now()
  const column: KanbanColumn = draft.column && KANBAN_COLUMNS.includes(draft.column) ? draft.column : 'todo'
  const { position } = db
    .prepare(`SELECT COALESCE(MAX(position), 0) + 1 AS position FROM kanban_cards WHERE column_id = ?`)
    .get(column) as { position: number }
  db.prepare(
    `INSERT INTO kanban_cards (id, title, column_id, position, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`
  ).run(id, draft.title ?? '', column, draft.position ?? position, now, now)
  const row = db.prepare(`SELECT * FROM kanban_cards WHERE id = ?`).get(id) as KanbanCardRow
  return hydrateKanbanCard(row)
}

export function updateKanbanCard(id: string, draft: KanbanCardDraft): KanbanCard | null {
  const sets: string[] = []
  const params: unknown[] = []
  if (draft.title !== undefined) {
    sets.push('title = ?')
    params.push(draft.title)
  }
  if (draft.column !== undefined) {
    sets.push('column_id = ?')
    params.push(draft.column)
  }
  if (draft.position !== undefined) {
    sets.push('position = ?')
    params.push(draft.position)
  }
  sets.push('updated_at = ?')
  params.push(Date.now())
  params.push(id)
  db.prepare(`UPDATE kanban_cards SET ${sets.join(', ')} WHERE id = ?`).run(...params)
  const row = db.prepare(`SELECT * FROM kanban_cards WHERE id = ?`).get(id) as KanbanCardRow | undefined
  return row ? hydrateKanbanCard(row) : null
}

export function deleteKanbanCard(id: string): void {
  db.prepare(`DELETE FROM kanban_cards WHERE id = ?`).run(id)
}
