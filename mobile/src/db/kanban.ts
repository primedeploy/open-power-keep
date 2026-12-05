import { getDb } from '@/db/client'
import { createId } from '@/shared/id'
import type { KanbanCard, KanbanCardDraft, KanbanColumn } from '@/shared/types'

const KANBAN_COLUMNS: KanbanColumn[] = ['todo', 'doing', 'freeze', 'done']

type KanbanCardRow = {
  id: string
  title: string
  column_id: string
  position: number
  created_at: number
  updated_at: number
}

const hydrate = (r: KanbanCardRow): KanbanCard => ({
  id: r.id,
  title: r.title,
  column: KANBAN_COLUMNS.includes(r.column_id as KanbanColumn) ? (r.column_id as KanbanColumn) : 'todo',
  position: r.position,
  createdAt: r.created_at,
  updatedAt: r.updated_at
})

export function listKanbanCards(): KanbanCard[] {
  return getDb()
    .getAllSync<KanbanCardRow>(`SELECT * FROM kanban_cards ORDER BY position ASC`)
    .map(hydrate)
}

export function createKanbanCard(draft: KanbanCardDraft): KanbanCard {
  const db = getDb()
  const id = createId()
  const now = Date.now()
  const column: KanbanColumn =
    draft.column && KANBAN_COLUMNS.includes(draft.column) ? draft.column : 'todo'
  const rowPos = db.getFirstSync<{ position: number }>(
    `SELECT COALESCE(MAX(position), 0) + 1 AS position FROM kanban_cards WHERE column_id = ?`,
    column
  )
  db.runSync(
    `INSERT INTO kanban_cards (id, title, column_id, position, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`,
    id,
    draft.title ?? '',
    column,
    draft.position ?? rowPos?.position ?? 1,
    now,
    now
  )
  return hydrate(db.getFirstSync<KanbanCardRow>(`SELECT * FROM kanban_cards WHERE id = ?`, id) as KanbanCardRow)
}

export function updateKanbanCard(id: string, draft: KanbanCardDraft): KanbanCard | null {
  const db = getDb()
  const sets: string[] = []
  const params: (string | number)[] = []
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
  params.push(Date.now(), id)
  db.runSync(`UPDATE kanban_cards SET ${sets.join(', ')} WHERE id = ?`, ...params)
  const row = db.getFirstSync<KanbanCardRow>(`SELECT * FROM kanban_cards WHERE id = ?`, id)
  return row ? hydrate(row) : null
}

export function deleteKanbanCard(id: string): void {
  getDb().runSync(`DELETE FROM kanban_cards WHERE id = ?`, id)
}
