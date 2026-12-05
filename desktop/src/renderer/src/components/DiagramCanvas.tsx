import type { JSX } from 'react'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  addEdge,
  Background,
  Controls,
  MarkerType,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Connection,
  type Edge,
  type Node
} from '@xyflow/react'
import '@xyflow/react/style.css'
import type { Diagram } from '../../../shared/types'
import DiagramErEdge from './DiagramErEdge'
import DiagramErTableNode, { type ErTableData } from './DiagramErTableNode'
import DiagramMindmapNode, { BRANCH_COLORS, type MindmapData } from './DiagramMindmapNode'
import DiagramShapeNode, { type ShapeKind } from './DiagramShapeNode'
import {
  IconClose,
  IconDatabase,
  IconDiagram,
  IconMindmap,
  IconPlus,
  IconTrash
} from './Icons'

type Props = {
  diagram: Diagram
  theme: 'light' | 'dark'
  sidebarWidth: number
  onSave: (id: string, data: string) => void
  onClose: () => void
}

const nodeTypes = { shape: DiagramShapeNode, table: DiagramErTableNode, mindmap: DiagramMindmapNode }
const edgeTypes = { relation: DiagramErEdge }

const SHAPES: { kind: ShapeKind; label: string; icon: string }[] = [
  { kind: 'rectangle', label: 'Rectangle', icon: '▭' },
  { kind: 'ellipse', label: 'Ellipse', icon: '◯' },
  { kind: 'diamond', label: 'Diamond', icon: '◆' },
  { kind: 'text', label: 'Text', icon: 'T' }
]

function parseDiagramData(raw: string): { nodes: Node[]; edges: Edge[] } {
  try {
    const parsed = JSON.parse(raw)
    return { nodes: parsed.nodes ?? [], edges: parsed.edges ?? [] }
  } catch {
    return { nodes: [], edges: [] }
  }
}

function Board({ diagram, theme, sidebarWidth, onSave, onClose }: Props): JSX.Element {
  const initial = parseDiagramData(diagram.data)
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>(initial.nodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(initial.edges)
  const [title, setTitle] = useState(diagram.title)
  const { fitView } = useReactFlow()
  const saveTimer = useRef<number | undefined>(undefined)

  const scheduleSave = useCallback(
    (nextNodes: Node[], nextEdges: Edge[]) => {
      window.clearTimeout(saveTimer.current)
      saveTimer.current = window.setTimeout(() => {
        onSave(diagram.id, JSON.stringify({ nodes: nextNodes, edges: nextEdges }))
      }, 400)
    },
    [diagram.id, onSave]
  )

  useEffect(() => {
    scheduleSave(nodes, edges)
    return () => window.clearTimeout(saveTimer.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodes, edges])

  useEffect(() => {
    if (diagram.kind === 'mindmap' && nodes.length === 0) {
      const root: Node = {
        id: crypto.randomUUID(),
        type: 'mindmap',
        position: { x: 0, y: 0 },
        data: { label: 'Central idea', color: '#7c3aed', isRoot: true } as MindmapData
      }
      setNodes([root])
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const onConnect = useCallback(
    (connection: Connection) =>
      setEdges((eds) =>
        addEdge(
          diagram.kind === 'mindmap'
            ? connection
            : diagram.kind === 'er'
              ? { ...connection, type: 'relation', data: { kind: '1-n' } }
              : { ...connection, markerEnd: { type: MarkerType.ArrowClosed } },
          eds
        )
      ),
    [setEdges, diagram.kind]
  )

  const addShape = (kind: ShapeKind): void => {
    setNodes((nds) => {
      const col = nds.length % 4
      const row = Math.floor(nds.length / 4)
      const node: Node = {
        id: crypto.randomUUID(),
        type: 'shape',
        position: { x: 60 + col * 220, y: 60 + row * 160 },
        style: { width: kind === 'text' ? 100 : 140, height: kind === 'text' ? 32 : 80 },
        data: {
          shape: kind,
          label: kind === 'text' ? 'Text' : SHAPES.find((s) => s.kind === kind)!.label,
          color: '#f6effc'
        }
      }
      const next = nds.concat(node)
      window.setTimeout(() => fitView({ padding: 0.3, duration: 200 }), 0)
      return next
    })
  }

  const addTable = (): void => {
    setNodes((nds) => {
      const col = nds.length % 3
      const row = Math.floor(nds.length / 3)
      const data: ErTableData = {
        name: 'table',
        columns: [{ id: crypto.randomUUID(), name: 'id', type: 'uuid', pk: true }]
      }
      const node: Node = {
        id: crypto.randomUUID(),
        type: 'table',
        position: { x: 80 + col * 300, y: 80 + row * 240 },
        style: { width: 220, height: 110 },
        data
      }
      const next = nds.concat(node)
      window.setTimeout(() => fitView({ padding: 0.3, duration: 200 }), 0)
      return next
    })
  }

  const addMindmapTopic = (): void => {
    const parent = nodes.find((n) => n.selected) ?? nodes.find((n) => (n.data as MindmapData).isRoot)
    if (!parent) return
    const parentData = parent.data as MindmapData
    const childEdges = edges.filter((e) => e.source === parent.id)
    const color = parentData.isRoot
      ? BRANCH_COLORS[childEdges.length % BRANCH_COLORS.length]
      : parentData.color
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
      source: parent.id,
      target: childId,
      sourceHandle: 'right',
      targetHandle: 'left',
      type: 'default',
      style: { stroke: color, strokeWidth: 2.5 }
    }
    setNodes((nds) => nds.map((n) => ({ ...n, selected: false })).concat({ ...childNode, selected: true }))
    setEdges((eds) => eds.concat(edge))
    window.setTimeout(() => fitView({ padding: 0.3, duration: 200 }), 0)
  }

  const deleteSelected = (): void => {
    setNodes((nds) => nds.filter((n) => !n.selected || (n.data as MindmapData).isRoot))
    setEdges((eds) => eds.filter((e) => !e.selected))
  }

  const commitTitle = (): void => {
    const clean = title.trim() || 'Untitled diagram'
    onSave(diagram.id, JSON.stringify({ nodes, edges }))
    window.openKeep.diagrams.update(diagram.id, { title: clean })
  }

  return (
    <div
      style={{ left: sidebarWidth }}
      className="fixed bottom-0 right-0 top-14 z-40 flex flex-col bg-white dark:bg-neutral-900"
    >
      <div className="flex h-14 shrink-0 items-center gap-3 border-b border-black/10 px-4 dark:border-white/10">
        {diagram.kind === 'er' ? (
          <IconDatabase className="opacity-60" />
        ) : diagram.kind === 'mindmap' ? (
          <IconMindmap className="opacity-60" />
        ) : (
          <IconDiagram className="opacity-60" />
        )}
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={commitTitle}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
          className="flex-1 max-w-md bg-transparent text-base font-medium outline-none"
          placeholder="Diagram title"
        />

        {diagram.kind === 'mindmap' ? (
          <div className="flex items-center gap-2">
            <button
              onClick={addMindmapTopic}
              title="Add topic (or press Tab/Enter on a selected topic)"
              className="flex items-center gap-1 rounded-md bg-black/5 px-2.5 py-1.5 text-sm hover:bg-black/10 dark:bg-white/10 dark:hover:bg-white/20"
            >
              <IconPlus width={14} height={14} /> Topic
            </button>
            <span className="hidden text-xs text-neutral-500 sm:inline">
              Tab = child · Enter = sibling · click to edit
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-1 rounded-lg bg-black/5 p-1 dark:bg-white/10">
            {diagram.kind === 'er' ? (
              <button
                onClick={addTable}
                title="Add table"
                className="flex items-center gap-1 rounded-md px-2.5 py-1.5 text-sm hover:bg-black/10 dark:hover:bg-white/10"
              >
                <IconDatabase width={16} height={16} />
                <IconPlus width={12} height={12} className="opacity-60" />
              </button>
            ) : (
              SHAPES.map((s) => (
                <button
                  key={s.kind}
                  onClick={() => addShape(s.kind)}
                  title={`Add ${s.label}`}
                  className="flex items-center gap-1 rounded-md px-2.5 py-1.5 text-sm hover:bg-black/10 dark:hover:bg-white/10"
                >
                  <span className="text-base leading-none">{s.icon}</span>
                  <IconPlus width={12} height={12} className="opacity-60" />
                </button>
              ))
            )}
          </div>
        )}

        {diagram.kind === 'er' && (
          <span className="hidden text-xs text-neutral-500 md:inline">
            Click a connection to change its type (1:1, 1:N, N:1, N:N)
          </span>
        )}

        <button
          onClick={deleteSelected}
          title="Delete selection"
          className="rounded-full p-2 hover:bg-black/10 dark:hover:bg-white/10"
        >
          <IconTrash width={18} height={18} />
        </button>

        <div className="flex-1" />
        <button
          onClick={() => {
            commitTitle()
            onClose()
          }}
          title="Close"
          className="rounded-full p-2 hover:bg-black/10 dark:hover:bg-white/10"
        >
          <IconClose width={18} height={18} />
        </button>
      </div>

      <div className="min-h-0 flex-1">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          forceColorMode={theme}
          deleteKeyCode={['Backspace', 'Delete']}
          defaultEdgeOptions={
            diagram.kind === 'flow' ? { markerEnd: { type: MarkerType.ArrowClosed } } : {}
          }
          fitView
        >
          <Background gap={16} />
          <Controls />
          <MiniMap pannable zoomable />
        </ReactFlow>
      </div>
    </div>
  )
}

export default function DiagramCanvas(props: Props): JSX.Element {
  return (
    <ReactFlowProvider>
      <Board {...props} />
    </ReactFlowProvider>
  )
}
