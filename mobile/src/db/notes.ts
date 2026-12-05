import { getDb, hasFts } from '@/db/client'
import { createId } from '@/shared/id'
import type { Label, Note, NoteDraft, NoteFilter, NoteItem } from '@/shared/types'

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
  const db = getDb()
  const ids = rows.map((r) => r.id)
  const placeholders = ids.map(() => '?').join(',')

  const itemRows = db.getAllSync<{
    id: string
    note_id: string
    text: string
    checked: number
    position: number
  }>(
    `SELECT id, note_id, text, checked, position FROM note_items
     WHERE note_id IN (${placeholders}) ORDER BY position ASC`,
    ...ids
  )

  const labelRows = db.getAllSync<{ note_id: string; name: string }>(
    `SELECT nl.note_id, l.name FROM note_labels nl
     JOIN labels l ON l.id = nl.label_id
     WHERE nl.note_id IN (${placeholders}) ORDER BY l.name ASC`,
    ...ids
  )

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
    type: r.type === 'list' ? 'list' : 'text',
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

function ftsQuery(raw: string): string {
  const terms = raw
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
  if (terms.length === 0) return ''
  return terms.map((t) => `"${t}"*`).join(' AND ')
}

export function listNotes(filter: NoteFilter): Note[] {
  const db = getDb()
  const where: string[] = []
  const params: (string | number)[] = []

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

  const query = filter.query?.trim() ?? ''
  if (query) {
    const match = ftsQuery(query)
    if (hasFts() && match) {
      where.push('n.rowid IN (SELECT rowid FROM notes_fts WHERE notes_fts MATCH ?)')
      params.push(match)
    } else {
      where.push('(n.title LIKE ? OR n.body LIKE ?)')
      const like = `%${query}%`
      params.push(like, like)
    }
  }

  const rows = db.getAllSync<NoteRow>(
    `SELECT n.id, n.type, n.title, n.body, n.color, n.pinned, n.archived, n.trashed,
            n.created_at, n.updated_at, n.position
     FROM notes n
     WHERE ${where.join(' AND ')}
     ORDER BY n.pinned DESC, n.position DESC, n.updated_at DESC`,
    ...params
  )
  return hydrate(rows)
}

export function getNote(id: string): Note | null {
  const row = getDb().getFirstSync<NoteRow>(`SELECT * FROM notes WHERE id = ?`, id)
  return row ? (hydrate([row])[0] ?? null) : null
}

function syncLabels(noteId: string, names: string[]): void {
  const db = getDb()
  db.runSync(`DELETE FROM note_labels WHERE note_id = ?`, noteId)
  for (const raw of names) {
    const name = raw.trim()
    if (!name) continue
    db.runSync(`INSERT OR IGNORE INTO labels (id, name) VALUES (?, ?)`, createId(), name)
    const found = db.getFirstSync<{ id: string }>(`SELECT id FROM labels WHERE name = ? COLLATE NOCASE`, name)
    if (found) db.runSync(`INSERT OR IGNORE INTO note_labels (note_id, label_id) VALUES (?, ?)`, noteId, found.id)
  }
}

function syncItems(noteId: string, items: NonNullable<NoteDraft['items']>): void {
  const db = getDb()
  db.runSync(`DELETE FROM note_items WHERE note_id = ?`, noteId)
  items.forEach((item, index) => {
    db.runSync(
      `INSERT INTO note_items (id, note_id, text, checked, position) VALUES (?, ?, ?, ?, ?)`,
      item.id ?? createId(),
      noteId,
      item.text,
      item.checked ? 1 : 0,
      item.position ?? index
    )
  })
}

export function createNote(draft: NoteDraft): Note {
  const db = getDb()
  const id = createId()
  const now = Date.now()
  db.withTransactionSync(() => {
    const max = db.getFirstSync<{ p: number | null }>(`SELECT MAX(position) AS p FROM notes`)
    db.runSync(
      `INSERT INTO notes (id, type, title, body, color, pinned, archived, trashed, created_at, updated_at, position)
       VALUES (?, ?, ?, ?, ?, ?, 0, 0, ?, ?, ?)`,
      id,
      draft.type ?? 'text',
      draft.title ?? '',
      draft.body ?? '',
      draft.color ?? 'default',
      draft.pinned ? 1 : 0,
      now,
      now,
      (max?.p ?? 0) + 1
    )
    if (draft.labels) syncLabels(id, draft.labels)
    if (draft.items) syncItems(id, draft.items)
  })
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
  const db = getDb()
  db.withTransactionSync(() => {
    const sets: string[] = []
    const params: (string | number)[] = []
    for (const [field, column] of Object.entries(COLUMN_BY_FIELD)) {
      const value = (draft as Record<string, unknown>)[field]
      if (value === undefined) continue
      sets.push(`${column} = ?`)
      params.push(typeof value === 'boolean' ? (value ? 1 : 0) : (value as string | number))
    }
    sets.push('updated_at = ?')
    params.push(Date.now(), id)
    db.runSync(`UPDATE notes SET ${sets.join(', ')} WHERE id = ?`, ...params)
    if (draft.labels) syncLabels(id, draft.labels)
    if (draft.items) syncItems(id, draft.items)
  })
  return getNote(id)
}

export function deleteNote(id: string): void {
  getDb().runSync(`DELETE FROM notes WHERE id = ?`, id)
}

export function emptyTrash(): void {
  getDb().runSync(`DELETE FROM notes WHERE trashed = 1`)
}

export function listLabels(): Label[] {
  return getDb().getAllSync<Label>(`SELECT id, name FROM labels ORDER BY name COLLATE NOCASE ASC`)
}

export function createLabel(name: string): Label[] {
  const clean = name.trim()
  if (clean) getDb().runSync(`INSERT OR IGNORE INTO labels (id, name) VALUES (?, ?)`, createId(), clean)
  return listLabels()
}

export function deleteLabel(id: string): Label[] {
  getDb().runSync(`DELETE FROM labels WHERE id = ?`, id)
  return listLabels()
}

export { syncItems, syncLabels }
