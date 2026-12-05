import type { JSX } from 'react'
import { useEffect, useState } from 'react'
import { Handle, Position, useReactFlow, type Edge, type Node, type NodeProps } from '@xyflow/react'

export type MindmapData = {
  label: string
  color: string
  isRoot?: boolean
  autoEdit?: boolean
}

export const BRANCH_COLORS = [
  '#f97316',
  '#eab308',
  '#22c55e',
  '#06b6d4',
  '#3b82f6',
  '#8b5cf6',
  '#ec4899',
  '#ef4444'
]

export default function DiagramMindmapNode({
  id,
  data,
  selected
}: NodeProps & { data: MindmapData }): JSX.Element {
  const { updateNodeData, getNode, getEdges, getNodes, setNodes, setEdges, fitView } =
    useReactFlow()
  const [editing, setEditing] = useState(data.autoEdit ?? false)
  const [text, setText] = useState(data.label)

  useEffect(() => {
    if (data.autoEdit) updateNodeData(id, { autoEdit: false })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const selectOnly = (targetId: string): void => {
    setNodes((nds) => nds.map((n) => ({ ...n, selected: n.id === targetId })))
  }

  const commit = (): void => {
    setEditing(false)
    updateNodeData(id, { label: text })
  }

  const addChild = (): void => {
    const parent = getNode(id)
    if (!parent) return
    const edges = getEdges()
    const childEdges = edges.filter((e) => e.source === id)
    const color = data.isRoot ? BRANCH_COLORS[childEdges.length % BRANCH_COLORS.length] : data.color

    const childId = crypto.randomUUID()
    const childNode: Node = {
      id: childId,
      type: 'mindmap',
      position: {
        x: parent.position.x + 220,
        y: parent.position.y + (childEdges.length - childEdges.length / 2) * 70
      },
      data: { label: 'new topic', color, autoEdit: true } as MindmapData
    }
    const edge: Edge = {
      id: crypto.randomUUID(),
      source: id,
      target: childId,
      sourceHandle: 'right',
      targetHandle: 'left',
      type: 'default',
      style: { stroke: color, strokeWidth: 2.5 }
    }

    setNodes((nds) => nds.concat(childNode))
    setEdges((eds) => eds.concat(edge))
    selectOnly(childId)
    window.setTimeout(() => fitView({ padding: 0.3, duration: 200 }), 0)
  }

  const addSibling = (): void => {
    const parentEdge = getEdges().find((e) => e.target === id)
    if (!parentEdge) {
      addChild()
      return
    }
    const parent = getNode(parentEdge.source)
    if (!parent) return
    const parentData = parent.data as MindmapData
    const siblingEdges = getEdges().filter((e) => e.source === parentEdge.source)
    const color = parentData.isRoot
      ? BRANCH_COLORS[siblingEdges.length % BRANCH_COLORS.length]
      : parentData.color

    const siblingId = crypto.randomUUID()
    const siblingNode: Node = {
      id: siblingId,
      type: 'mindmap',
      position: {
        x: parent.position.x + 220,
        y: parent.position.y + (siblingEdges.length - siblingEdges.length / 2) * 70
      },
      data: { label: 'new topic', color, autoEdit: true } as MindmapData
    }
    const edge: Edge = {
      id: crypto.randomUUID(),
      source: parent.id,
      target: siblingId,
      sourceHandle: 'right',
      targetHandle: 'left',
      type: 'default',
      style: { stroke: color, strokeWidth: 2.5 }
    }

    setNodes((nds) => nds.concat(siblingNode))
    setEdges((eds) => eds.concat(edge))
    selectOnly(siblingId)
    window.setTimeout(() => fitView({ padding: 0.3, duration: 200 }), 0)
  }

  const deleteBranch = (): void => {
    if (data.isRoot) return
    const edges = getEdges()
    const toRemove = new Set([id])
    let changed = true
    while (changed) {
      changed = false
      edges.forEach((e) => {
        if (toRemove.has(e.source) && !toRemove.has(e.target)) {
          toRemove.add(e.target)
          changed = true
        }
      })
    }
    setNodes(getNodes().filter((n) => !toRemove.has(n.id)))
    setEdges(edges.filter((e) => !toRemove.has(e.source) && !toRemove.has(e.target)))
  }

  return (
    <div className="group relative">
      <Handle type="target" position={Position.Left} id="left" className="!opacity-0" />
      <div
        tabIndex={0}
        onClick={() => setEditing(true)}
        onDoubleClick={() => setEditing(true)}
        onKeyDown={(e) => {
          if (editing) return
          if (e.key === 'Tab') {
            e.preventDefault()
            addChild()
          } else if (e.key === 'Enter') {
            e.preventDefault()
            addSibling()
          } else if (e.key === 'Backspace' || e.key === 'Delete') {
            e.preventDefault()
            deleteBranch()
          }
        }}
        style={{ background: data.color, borderColor: data.color }}
        className={`flex items-center justify-center rounded-full border-2 px-4 py-2 text-center text-sm font-medium text-white shadow-md outline-none ${
          data.isRoot ? 'min-w-[140px] text-base font-semibold' : 'min-w-[100px]'
        } ${selected ? 'ring-2 ring-offset-2 ring-offset-transparent' : ''}`}
      >
        {editing ? (
          <input
            autoFocus
            value={text}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setText(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                commit()
                addSibling()
              } else if (e.key === 'Tab') {
                e.preventDefault()
                commit()
                addChild()
              } else if (e.key === 'Escape') {
                setText(data.label)
                setEditing(false)
              }
            }}
            className="w-full bg-transparent text-center outline-none placeholder:text-white/70"
          />
        ) : (
          <span className="pointer-events-none break-words">{data.label}</span>
        )}
      </div>

      <button
        onClick={addChild}
        title="Add child topic (Tab)"
        className="absolute -right-3.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-neutral-700 text-sm font-bold text-white opacity-0 shadow transition-opacity group-hover:opacity-100 hover:!opacity-100 dark:border-neutral-900"
      >
        +
      </button>
      {!data.isRoot && (
        <button
          onClick={deleteBranch}
          title="Delete branch"
          className="absolute -left-3 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-neutral-500 text-xs font-bold text-white opacity-0 shadow group-hover:opacity-100 dark:border-neutral-900"
        >
          ×
        </button>
      )}

      <Handle type="source" position={Position.Right} id="right" className="!opacity-0" />
    </div>
  )
}
