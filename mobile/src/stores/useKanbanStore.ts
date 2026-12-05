import { create } from 'zustand'
import {
  createKanbanCard,
  deleteKanbanCard,
  listKanbanCards,
  updateKanbanCard
} from '@/db/kanban'
import type { KanbanCard, KanbanColumn } from '@/shared/types'

type KanbanState = {
  cards: KanbanCard[]
  loading: boolean
  refresh: () => void
  create: (column: KanbanColumn, title: string) => void
  remove: (id: string) => void
  move: (id: string, column: KanbanColumn) => void
}

export const useKanbanStore = create<KanbanState>((set, get) => ({
  cards: [],
  loading: true,

  refresh: () => set({ cards: listKanbanCards(), loading: false }),

  create: (column, title) => {
    createKanbanCard({ column, title })
    get().refresh()
  },

  remove: (id) => {
    deleteKanbanCard(id)
    get().refresh()
  },

  move: (id, column) => {
    const list = get().cards.filter((c) => c.column === column && c.id !== id)
    const position = (list[list.length - 1]?.position ?? 0) + 1
    updateKanbanCard(id, { column, position })
    get().refresh()
  }
}))
