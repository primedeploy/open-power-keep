import { create } from 'zustand'
import { createDiagram, deleteDiagram, listDiagrams, updateDiagram } from '@/db/diagrams'
import type { Diagram, DiagramDraft, DiagramKind } from '@/shared/types'

type DiagramsState = {
  diagrams: Diagram[]
  loading: boolean
  refresh: () => void
  create: (kind: DiagramKind) => Diagram
  update: (id: string, draft: DiagramDraft) => void
  remove: (id: string) => void
}

export const useDiagramsStore = create<DiagramsState>((set, get) => ({
  diagrams: [],
  loading: true,

  refresh: () => set({ diagrams: listDiagrams(), loading: false }),

  create: (kind) => {
    const diagram = createDiagram({ kind })
    get().refresh()
    return diagram
  },

  update: (id, draft) => {
    updateDiagram(id, draft)
    get().refresh()
  },

  remove: (id) => {
    deleteDiagram(id)
    get().refresh()
  }
}))
