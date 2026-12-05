import { create } from 'zustand'
import {
  createLabel as insertLabel,
  createNote,
  deleteLabel,
  deleteNote,
  emptyTrash as clearTrash,
  listLabels,
  listNotes,
  updateNote
} from '@/db/notes'
import type { Label, Note, NoteDraft, NoteFilter } from '@/shared/types'

type NotesState = {
  notes: Note[]
  labels: Label[]
  loading: boolean
  filter: NoteFilter
  setFilter: (filter: NoteFilter) => void
  setQuery: (query: string) => void
  refresh: () => void
  create: (draft: NoteDraft) => Note
  update: (id: string, draft: NoteDraft) => void
  remove: (id: string) => void
  emptyTrash: () => void
  createLabel: (name: string) => void
  removeLabel: (id: string) => void
}

export const useNotesStore = create<NotesState>((set, get) => ({
  notes: [],
  labels: [],
  loading: true,
  filter: { view: 'notes' },

  setFilter: (filter) => {
    set((state) => ({
      filter: { ...filter, query: filter.query ?? state.filter.query },
      loading: true
    }))
    get().refresh()
  },

  setQuery: (query) => {
    set((state) => ({ filter: { ...state.filter, query }, loading: true }))
    get().refresh()
  },

  refresh: () => {
    set({
      notes: listNotes(get().filter),
      labels: listLabels(),
      loading: false
    })
  },

  create: (draft) => {
    const note = createNote(draft)
    get().refresh()
    return note
  },

  update: (id, draft) => {
    set((state) => ({
      notes: state.notes.map((n) => (n.id === id ? { ...n, ...(draft as Partial<Note>) } : n))
    }))
    updateNote(id, draft)
    get().refresh()
  },

  remove: (id) => {
    set((state) => ({ notes: state.notes.filter((n) => n.id !== id) }))
    deleteNote(id)
    get().refresh()
  },

  emptyTrash: () => {
    clearTrash()
    get().refresh()
  },

  createLabel: (name) => {
    set({ labels: insertLabel(name) })
  },

  removeLabel: (id) => {
    set({ labels: deleteLabel(id) })
    get().refresh()
  }
}))
