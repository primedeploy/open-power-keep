import type { JSX } from 'react'
import { useState } from 'react'
import type { Diagram, DiagramKind } from '../../../shared/types'
import { useDiagrams } from '../hooks/useDiagrams'
import DiagramCanvas from './DiagramCanvas'
import { IconDatabase, IconDiagram, IconMindmap, IconPlus, IconTrash } from './Icons'

type Props = {
  theme: 'light' | 'dark'
  sidebarWidth: number
}

export default function DiagramsScreen({ theme, sidebarWidth }: Props): JSX.Element {
  const { diagrams, loading, update, remove, create } = useDiagrams()
  const [editing, setEditing] = useState<Diagram | null>(null)

  const openNew = async (kind: DiagramKind): Promise<void> => {
    const diagram = await create(kind)
    setEditing(diagram)
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
          Diagrams
        </h2>
        <div className="flex items-center gap-2">
          <button
            onClick={() => openNew('flow')}
            className="flex items-center gap-1.5 rounded-full bg-yellow-200 px-3 py-1.5 text-sm font-medium text-neutral-900 hover:bg-yellow-300 dark:bg-yellow-400/20 dark:text-yellow-100 dark:hover:bg-yellow-400/30"
          >
            <IconPlus width={16} height={16} /> Diagram
          </button>
          <button
            onClick={() => openNew('er')}
            className="flex items-center gap-1.5 rounded-full bg-sky-100 px-3 py-1.5 text-sm font-medium text-sky-800 hover:bg-sky-200 dark:bg-sky-400/20 dark:text-sky-100 dark:hover:bg-sky-400/30"
          >
            <IconPlus width={16} height={16} /> Database
          </button>
          <button
            onClick={() => openNew('mindmap')}
            className="flex items-center gap-1.5 rounded-full bg-orange-100 px-3 py-1.5 text-sm font-medium text-orange-800 hover:bg-orange-200 dark:bg-orange-400/20 dark:text-orange-100 dark:hover:bg-orange-400/30"
          >
            <IconPlus width={16} height={16} /> Mind map
          </button>
        </div>
      </div>

      {loading ? null : diagrams.length === 0 ? (
        <p className="mt-24 text-center text-sm text-neutral-500">
          No diagrams yet. Create the first one.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
          {diagrams.map((d) => (
            <button
              key={d.id}
              onClick={() => setEditing(d)}
              className="group relative flex h-32 flex-col justify-between rounded-xl border border-black/10 p-3.5 text-left shadow-sm transition-shadow hover:shadow-md dark:border-white/15"
            >
              {d.kind === 'er' ? (
                <IconDatabase className="opacity-40" />
              ) : d.kind === 'mindmap' ? (
                <IconMindmap className="opacity-40" />
              ) : (
                <IconDiagram className="opacity-40" />
              )}
              <div className="truncate text-sm font-medium">{d.title}</div>
              <span
                role="button"
                tabIndex={0}
                onClick={(e) => {
                  e.stopPropagation()
                  remove(d.id)
                }}
                title="Delete diagram"
                className="absolute right-2 top-2 rounded-full p-1.5 opacity-0 hover:bg-black/10 group-hover:opacity-100 dark:hover:bg-white/10"
              >
                <IconTrash width={16} height={16} />
              </span>
            </button>
          ))}
        </div>
      )}

      {editing && (
        <DiagramCanvas
          diagram={editing}
          theme={theme}
          sidebarWidth={sidebarWidth}
          onSave={(id, data) => update(id, { data })}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}
