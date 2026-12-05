import { getDb } from '@/db/client'
import { createId } from '@/shared/id'
import type { Diagram, DiagramDraft, DiagramKind } from '@/shared/types'

type DiagramRow = {
  id: string
  kind: string
  title: string
  data: string
  created_at: number
  updated_at: number
}

const hydrate = (r: DiagramRow): Diagram => ({
  id: r.id,
  kind: r.kind === 'er' || r.kind === 'mindmap' ? r.kind : 'flow',
  title: r.title,
  data: r.data,
  createdAt: r.created_at,
  updatedAt: r.updated_at
})

export function listDiagrams(): Diagram[] {
  return getDb()
    .getAllSync<DiagramRow>(`SELECT * FROM diagrams ORDER BY updated_at DESC`)
    .map(hydrate)
}

export function getDiagram(id: string): Diagram | null {
  const row = getDb().getFirstSync<DiagramRow>(`SELECT * FROM diagrams WHERE id = ?`, id)
  return row ? hydrate(row) : null
}

const DEFAULT_TITLE: Record<DiagramKind, string> = {
  flow: 'Untitled diagram',
  er: 'Untitled database',
  mindmap: 'Untitled mind map'
}

export function createDiagram(draft: DiagramDraft): Diagram {
  const id = createId()
  const now = Date.now()
  const kind: DiagramKind = draft.kind === 'er' || draft.kind === 'mindmap' ? draft.kind : 'flow'
  getDb().runSync(
    `INSERT INTO diagrams (id, kind, title, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`,
    id,
    kind,
    draft.title ?? DEFAULT_TITLE[kind],
    draft.data ?? '{"nodes":[],"edges":[]}',
    now,
    now
  )
  return getDiagram(id) as Diagram
}

export function updateDiagram(id: string, draft: DiagramDraft): Diagram | null {
  const sets: string[] = []
  const params: (string | number)[] = []
  if (draft.title !== undefined) {
    sets.push('title = ?')
    params.push(draft.title)
  }
  if (draft.data !== undefined) {
    sets.push('data = ?')
    params.push(draft.data)
  }
  sets.push('updated_at = ?')
  params.push(Date.now(), id)
  getDb().runSync(`UPDATE diagrams SET ${sets.join(', ')} WHERE id = ?`, ...params)
  return getDiagram(id)
}

export function deleteDiagram(id: string): void {
  getDb().runSync(`DELETE FROM diagrams WHERE id = ?`, id)
}
