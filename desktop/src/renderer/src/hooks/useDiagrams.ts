import { useCallback, useEffect, useState } from 'react'
import type { Diagram, DiagramDraft, DiagramKind } from '../../../shared/types'

export function useDiagrams(): {
  diagrams: Diagram[]
  loading: boolean
  refresh: () => Promise<void>
  create: (kind: DiagramKind) => Promise<Diagram>
  update: (id: string, draft: DiagramDraft) => Promise<void>
  remove: (id: string) => Promise<void>
} {
  const [diagrams, setDiagrams] = useState<Diagram[]>([])
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    setDiagrams(await window.openKeep.diagrams.list())
    setLoading(false)
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  useEffect(() => window.openKeep.app.onDataImported(() => void refresh()), [refresh])

  const create = useCallback(
    async (kind: DiagramKind): Promise<Diagram> => {
      const diagram = await window.openKeep.diagrams.create({ kind })
      await refresh()
      return diagram
    },
    [refresh]
  )

  const update = useCallback(async (id: string, draft: DiagramDraft): Promise<void> => {
    setDiagrams((prev) => prev.map((d) => (d.id === id ? { ...d, ...draft } : d)))
    await window.openKeep.diagrams.update(id, draft)
  }, [])

  const remove = useCallback(
    async (id: string): Promise<void> => {
      setDiagrams((prev) => prev.filter((d) => d.id !== id))
      await window.openKeep.diagrams.remove(id)
    },
    []
  )

  return { diagrams, loading, refresh, create, update, remove }
}
