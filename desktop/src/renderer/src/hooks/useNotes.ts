import { useCallback, useEffect, useRef, useState } from 'react'
import type { Label, Note, NoteDraft, NoteFilter } from '../../../shared/types'

export function useNotes(filter: NoteFilter): {
  notes: Note[]
  labels: Label[]
  loading: boolean
  refresh: () => Promise<void>
  refreshLabels: () => Promise<void>
  create: (draft: NoteDraft) => Promise<Note>
  update: (id: string, draft: NoteDraft) => Promise<void>
  remove: (id: string) => Promise<void>
  emptyTrash: () => Promise<void>
} {
  const [notes, setNotes] = useState<Note[]>([])
  const [labels, setLabels] = useState<Label[]>([])
  const [loading, setLoading] = useState(true)
  const filterRef = useRef(filter)
  filterRef.current = filter

  const refresh = useCallback(async () => {
    const rows = await window.openKeep.notes.list(filterRef.current)
    setNotes(rows)
    setLoading(false)
  }, [])

  const refreshLabels = useCallback(async () => {
    setLabels(await window.openKeep.labels.list())
  }, [])

  useEffect(() => {
    setLoading(true)
    const timer = window.setTimeout(refresh, filter.query ? 120 : 0)
    return () => window.clearTimeout(timer)
  }, [filter.view, filter.label, filter.query, refresh])

  useEffect(() => {
    refreshLabels()
  }, [refreshLabels])

  const create = useCallback(
    async (draft: NoteDraft) => {
      const note = await window.openKeep.notes.create(draft)
      await Promise.all([refresh(), refreshLabels()])
      return note
    },
    [refresh, refreshLabels]
  )

  const update = useCallback(
    async (id: string, draft: NoteDraft) => {
      setNotes((prev) =>
        prev.map((n) => (n.id === id ? { ...n, ...(draft as Partial<Note>) } : n))
      )
      await window.openKeep.notes.update(id, draft)
      await Promise.all([refresh(), refreshLabels()])
    },
    [refresh, refreshLabels]
  )

  const remove = useCallback(
    async (id: string) => {
      setNotes((prev) => prev.filter((n) => n.id !== id))
      await window.openKeep.notes.remove(id)
      await refresh()
    },
    [refresh]
  )

  const emptyTrash = useCallback(async () => {
    await window.openKeep.notes.emptyTrash()
    await refresh()
  }, [refresh])

  return { notes, labels, loading, refresh, refreshLabels, create, update, remove, emptyTrash }
}
