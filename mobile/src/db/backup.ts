import { getDb } from '@/db/client'
import { listDiagrams } from '@/db/diagrams'
import { listKanbanCards } from '@/db/kanban'
import { getNote, listLabels, syncItems, syncLabels } from '@/db/notes'
import type { BackupSnapshot, Diagram, KanbanCard, Label, Note } from '@/shared/types'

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

export function exportAll(): BackupSnapshot {
  const rows = getDb().getAllSync<NoteRow>(`SELECT * FROM notes ORDER BY created_at ASC`)
  return {
    notes: rows.map((r) => getNote(r.id)).filter((n): n is Note => n !== null),
    labels: listLabels(),
    diagrams: listDiagrams(),
    kanbanCards: listKanbanCards(),
    exportedAt: Date.now()
  }
}

export function importAll(data: {
  notes?: Note[]
  labels?: Label[]
  diagrams?: Diagram[]
  kanbanCards?: KanbanCard[]
}): void {
  const db = getDb()
  db.withTransactionSync(() => {
    for (const label of data.labels ?? []) {
      db.runSync(`INSERT OR IGNORE INTO labels (id, name) VALUES (?, ?)`, label.id, label.name.trim())
    }

    for (const note of data.notes ?? []) {
      db.runSync(
        `INSERT INTO notes (id, type, title, body, color, pinned, archived, trashed, created_at, updated_at, position)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           type = excluded.type, title = excluded.title, body = excluded.body, color = excluded.color,
           pinned = excluded.pinned, archived = excluded.archived, trashed = excluded.trashed,
           created_at = excluded.created_at, updated_at = excluded.updated_at, position = excluded.position`,
        note.id,
        note.type,
        note.title,
        note.body,
        note.color,
        note.pinned ? 1 : 0,
        note.archived ? 1 : 0,
        note.trashed ? 1 : 0,
        note.createdAt,
        note.updatedAt,
        note.position
      )
      syncItems(
        note.id,
        note.items.map((item) => ({
          id: item.id,
          text: item.text,
          checked: item.checked,
          position: item.position
        }))
      )
      syncLabels(note.id, note.labels)
    }

    for (const diagram of data.diagrams ?? []) {
      db.runSync(
        `INSERT INTO diagrams (id, kind, title, data, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           kind = excluded.kind, title = excluded.title, data = excluded.data,
           created_at = excluded.created_at, updated_at = excluded.updated_at`,
        diagram.id,
        diagram.kind,
        diagram.title,
        diagram.data,
        diagram.createdAt,
        diagram.updatedAt
      )
    }

    for (const card of data.kanbanCards ?? []) {
      db.runSync(
        `INSERT INTO kanban_cards (id, title, column_id, position, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           title = excluded.title, column_id = excluded.column_id, position = excluded.position,
           created_at = excluded.created_at, updated_at = excluded.updated_at`,
        card.id,
        card.title,
        card.column,
        card.position,
        card.createdAt,
        card.updatedAt
      )
    }
  })
}
