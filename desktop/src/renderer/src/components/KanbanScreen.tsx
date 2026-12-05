import type { JSX } from 'react'
import { useRef, useState } from 'react'
import type { KanbanCard, KanbanColumn } from '../../../shared/types'
import { useKanban } from '../hooks/useKanban'
import { IconPlus, IconTrash } from './Icons'

const COLUMNS: { id: KanbanColumn; label: string }[] = [
  { id: 'todo', label: 'To Do' },
  { id: 'doing', label: 'Doing' },
  { id: 'freeze', label: 'Frozen' },
  { id: 'done', label: 'Done' }
]

export default function KanbanScreen(): JSX.Element {
  const { cards, loading, create, remove, move } = useKanban()
  const [draft, setDraft] = useState<Record<string, string>>({})
  const dragId = useRef<string | null>(null)
  const [dropTarget, setDropTarget] = useState<KanbanColumn | null>(null)

  const cardsOf = (column: KanbanColumn): KanbanCard[] =>
    cards.filter((c) => c.column === column).sort((a, b) => a.position - b.position)

  const handleDrop = async (column: KanbanColumn, targetId?: string): Promise<void> => {
    const sourceId = dragId.current
    dragId.current = null
    setDropTarget(null)
    if (!sourceId) return
    const list = cardsOf(column).filter((c) => c.id !== sourceId)
    const targetIndex = targetId ? list.findIndex((c) => c.id === targetId) : list.length
    const before = targetIndex > 0 ? list[targetIndex - 1]?.position : undefined
    const after = targetIndex >= 0 && targetIndex < list.length ? list[targetIndex]?.position : undefined
    const position =
      before !== undefined && after !== undefined
        ? (before + after) / 2
        : after !== undefined
          ? after - 1
          : before !== undefined
            ? before + 1
            : 1
    await move(sourceId, column, position)
  }

  return (
    <div>
      <h2 className="mb-4 text-xs font-semibold uppercase tracking-wide text-neutral-500">
        Kanban
      </h2>

      {loading ? null : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {COLUMNS.map((column) => (
            <div
              key={column.id}
              onDragOver={(e) => {
                e.preventDefault()
                setDropTarget(column.id)
              }}
              onDragLeave={() => setDropTarget((t) => (t === column.id ? null : t))}
              onDrop={() => handleDrop(column.id)}
              className={`flex min-h-[200px] flex-col gap-2 rounded-xl border p-3 transition-colors ${
                dropTarget === column.id
                  ? 'border-yellow-400 bg-yellow-50 dark:bg-yellow-400/10'
                  : 'border-black/10 dark:border-white/15'
              }`}
            >
              <div className="mb-1 flex items-center justify-between">
                <h3 className="text-sm font-semibold">{column.label}</h3>
                <span className="text-xs text-neutral-500">{cardsOf(column.id).length}</span>
              </div>

              {cardsOf(column.id).map((card) => (
                <div
                  key={card.id}
                  draggable
                  onDragStart={() => (dragId.current = card.id)}
                  onDragOver={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    setDropTarget(column.id)
                  }}
                  onDrop={(e) => {
                    e.stopPropagation()
                    handleDrop(column.id, card.id)
                  }}
                  className="group relative cursor-grab rounded-lg border border-black/10 bg-white p-2.5 pr-7 text-sm shadow-sm active:cursor-grabbing dark:border-white/15 dark:bg-neutral-800"
                >
                  {card.title}
                  <button
                    onClick={() => remove(card.id)}
                    title="Delete card"
                    className="absolute right-1.5 top-1.5 rounded-full p-1 opacity-0 hover:bg-black/10 group-hover:opacity-100 dark:hover:bg-white/10"
                  >
                    <IconTrash width={14} height={14} />
                  </button>
                </div>
              ))}

              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  const title = (draft[column.id] ?? '').trim()
                  if (!title) return
                  create(column.id, title)
                  setDraft((d) => ({ ...d, [column.id]: '' }))
                }}
                className="mt-1 flex items-center gap-1.5"
              >
                <input
                  value={draft[column.id] ?? ''}
                  onChange={(e) => setDraft((d) => ({ ...d, [column.id]: e.target.value }))}
                  placeholder="New card"
                  className="w-full rounded-md border-b border-black/10 bg-transparent px-1 py-1 text-sm outline-none dark:border-white/15"
                />
                <button type="submit" title="Add card" className="shrink-0 opacity-60 hover:opacity-100">
                  <IconPlus width={16} height={16} />
                </button>
              </form>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
