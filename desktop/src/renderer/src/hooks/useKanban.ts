import { useCallback, useEffect, useState } from 'react'
import type { KanbanCard, KanbanCardDraft, KanbanColumn } from '../../../shared/types'

export function useKanban(): {
  cards: KanbanCard[]
  loading: boolean
  refresh: () => Promise<void>
  create: (column: KanbanColumn, title: string) => Promise<void>
  update: (id: string, draft: KanbanCardDraft) => Promise<void>
  remove: (id: string) => Promise<void>
  move: (id: string, column: KanbanColumn, position: number) => Promise<void>
} {
  const [cards, setCards] = useState<KanbanCard[]>([])
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    setCards(await window.openKeep.kanban.list())
    setLoading(false)
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  useEffect(() => window.openKeep.app.onDataImported(() => void refresh()), [refresh])

  const create = useCallback(
    async (column: KanbanColumn, title: string): Promise<void> => {
      await window.openKeep.kanban.create({ column, title })
      await refresh()
    },
    [refresh]
  )

  const update = useCallback(async (id: string, draft: KanbanCardDraft): Promise<void> => {
    setCards((prev) => prev.map((c) => (c.id === id ? { ...c, ...draft } : c)))
    await window.openKeep.kanban.update(id, draft)
  }, [])

  const remove = useCallback(async (id: string): Promise<void> => {
    setCards((prev) => prev.filter((c) => c.id !== id))
    await window.openKeep.kanban.remove(id)
  }, [])

  const move = useCallback(
    async (id: string, column: KanbanColumn, position: number): Promise<void> => {
      setCards((prev) => prev.map((c) => (c.id === id ? { ...c, column, position } : c)))
      await window.openKeep.kanban.update(id, { column, position })
    },
    []
  )

  return { cards, loading, refresh, create, update, remove, move }
}
