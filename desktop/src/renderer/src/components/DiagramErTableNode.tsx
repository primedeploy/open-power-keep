import type { JSX } from 'react'
import { Handle, NodeResizer, Position, useReactFlow, type NodeProps } from '@xyflow/react'

export type ErColumn = { id: string; name: string; type: string; pk: boolean }

export type ErTableData = {
  name: string
  columns: ErColumn[]
}

export default function DiagramErTableNode({
  id,
  data,
  selected
}: NodeProps & { data: ErTableData }): JSX.Element {
  const { updateNodeData } = useReactFlow()

  const setName = (name: string): void => updateNodeData(id, { name })
  const setColumn = (colId: string, patch: Partial<ErColumn>): void =>
    updateNodeData(id, {
      columns: data.columns.map((c) => (c.id === colId ? { ...c, ...patch } : c))
    })
  const addColumn = (): void =>
    updateNodeData(id, {
      columns: data.columns.concat({
        id: crypto.randomUUID(),
        name: 'column',
        type: 'text',
        pk: false
      })
    })
  const removeColumn = (colId: string): void =>
    updateNodeData(id, { columns: data.columns.filter((c) => c.id !== colId) })

  return (
    <div className="flex h-full w-full flex-col rounded-lg border-2 border-sky-400 bg-white text-sm shadow-sm dark:bg-neutral-800">
      <NodeResizer isVisible={selected} minWidth={180} minHeight={90} />
      <input
        value={data.name}
        onChange={(e) => setName(e.target.value)}
        className="w-full shrink-0 rounded-t-md border-b-2 border-sky-400 bg-sky-100 px-2 py-1.5 text-center font-semibold text-neutral-800 outline-none dark:bg-sky-400/20 dark:text-sky-100"
      />
      <div className="min-h-0 flex-1 overflow-y-auto">
        {data.columns.map((c) => (
          <div
            key={c.id}
            className="relative flex items-center gap-1 border-b border-black/5 px-2 py-1 text-neutral-800 last:border-b-0 dark:border-white/10 dark:text-neutral-100"
          >
            <Handle
              type="target"
              position={Position.Left}
              id={`${c.id}-left`}
              className="!h-2.5 !w-2.5 !border-2 !border-sky-400 !bg-white dark:!bg-neutral-800"
            />
            <button
              onClick={() => setColumn(c.id, { pk: !c.pk })}
              title="Primary key"
              className={`shrink-0 rounded px-1 text-[10px] font-bold ${
                c.pk
                  ? 'bg-amber-300 text-amber-900'
                  : 'text-neutral-400 hover:bg-black/10 dark:hover:bg-white/10'
              }`}
            >
              PK
            </button>
            <input
              value={c.name}
              onChange={(e) => setColumn(c.id, { name: e.target.value })}
              className="min-w-0 flex-1 bg-transparent outline-none"
            />
            <input
              value={c.type}
              onChange={(e) => setColumn(c.id, { type: e.target.value })}
              className="w-16 shrink-0 bg-transparent text-right text-xs text-neutral-500 outline-none dark:text-neutral-400"
            />
            <button
              onClick={() => removeColumn(c.id)}
              title="Remove column"
              className="shrink-0 rounded px-1 text-xs text-neutral-400 hover:bg-black/10 dark:hover:bg-white/10"
            >
              ×
            </button>
            <Handle
              type="source"
              position={Position.Right}
              id={`${c.id}-right`}
              className="!h-2.5 !w-2.5 !border-2 !border-sky-400 !bg-white dark:!bg-neutral-800"
            />
          </div>
        ))}
      </div>
      <button
        onClick={addColumn}
        className="w-full shrink-0 rounded-b-md py-1 text-xs text-sky-600 hover:bg-sky-50 dark:text-sky-300 dark:hover:bg-sky-400/10"
      >
        + column
      </button>
    </div>
  )
}
