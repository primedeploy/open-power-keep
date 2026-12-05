import { createId } from '@/shared/id'
import type { DiagramKind } from '@/shared/types'

export type ShapeKind = 'rectangle' | 'ellipse' | 'diamond' | 'text'
export type RelationKind = '1-1' | '1-n' | 'n-1' | 'n-n'

export const SHAPES: { kind: ShapeKind; label: string; icon: string }[] = [
  { kind: 'rectangle', label: 'Rectangle', icon: '▭' },
  { kind: 'ellipse', label: 'Ellipse', icon: '◯' },
  { kind: 'diamond', label: 'Diamond', icon: '◆' },
  { kind: 'text', label: 'Text', icon: 'T' }
]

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

const NEXT_RELATION: Record<RelationKind, RelationKind> = {
  '1-1': '1-n',
  '1-n': 'n-1',
  'n-1': 'n-n',
  'n-n': '1-1'
}

const RELATION_ENDS: Record<RelationKind, [string, string]> = {
  '1-1': ['1', '1'],
  '1-n': ['1', 'N'],
  'n-1': ['N', '1'],
  'n-n': ['N', 'N']
}

export type GraphNode = {
  id: string
  type?: string
  position: { x: number; y: number }
  style?: { width?: number; height?: number }
  data?: Record<string, unknown>
}

export type GraphEdge = {
  id: string
  source: string
  target: string
  sourceHandle?: string
  targetHandle?: string
  type?: string
  data?: { kind?: RelationKind }
  style?: { stroke?: string; strokeWidth?: number }
  markerEnd?: { type: string }
}

export type DiagramGraph = { nodes: GraphNode[]; edges: GraphEdge[] }

export function parseGraph(raw: string): DiagramGraph {
  try {
    const parsed = JSON.parse(raw) as { nodes?: GraphNode[]; edges?: GraphEdge[] }
    return { nodes: parsed.nodes ?? [], edges: parsed.edges ?? [] }
  } catch {
    return { nodes: [], edges: [] }
  }
}

export function serializeGraph(graph: DiagramGraph): string {
  return JSON.stringify(graph)
}

export function nodeSize(node: GraphNode): { width: number; height: number } {
  if (node.type === 'mindmap') return { width: 160, height: 40 }
  if (node.type === 'table') {
    const columns = Array.isArray(node.data?.columns) ? node.data.columns.length : 1
    return { width: node.style?.width ?? 220, height: 44 + columns * 32 }
  }
  const shape = node.data?.shape
  return {
    width: node.style?.width ?? (shape === 'text' ? 100 : 140),
    height: node.style?.height ?? (shape === 'text' ? 32 : 80)
  }
}

export function nodeCenter(node: GraphNode): { x: number; y: number } {
  const size = nodeSize(node)
  return { x: node.position.x + size.width / 2, y: node.position.y + size.height / 2 }
}

/** Line stops at each node edge so it does not run through the label. */
export function edgeEnds(source: GraphNode, target: GraphNode): { x1: number; y1: number; x2: number; y2: number } {
  const from = nodeCenter(source)
  const to = nodeCenter(target)
  const sourceSize = nodeSize(source)
  const targetSize = nodeSize(target)
  const dx = to.x - from.x
  const dy = to.y - from.y
  const length = Math.max(Math.hypot(dx, dy), 1)
  const ux = dx / length
  const uy = dy / length
  return {
    x1: from.x + ux * (sourceSize.width / 2),
    y1: from.y + uy * (sourceSize.height / 2),
    x2: to.x - ux * (targetSize.width / 2),
    y2: to.y - uy * (targetSize.height / 2)
  }
}

export function relationLabel(kind: RelationKind | undefined): string {
  const [from, to] = RELATION_ENDS[kind ?? '1-n']
  return `${from}:${to}`
}

export function ensureMindmapRoot(graph: DiagramGraph): DiagramGraph {
  if (graph.nodes.length > 0) return graph
  return {
    nodes: [
      {
        id: createId(),
        type: 'mindmap',
        position: { x: 24, y: 24 },
        data: { label: 'Central idea', color: '#7c3aed', isRoot: true }
      }
    ],
    edges: []
  }
}

export function addShape(graph: DiagramGraph, kind: ShapeKind): DiagramGraph {
  const index = graph.nodes.length
  const shape = SHAPES.find((item) => item.kind === kind)
  const node: GraphNode = {
    id: createId(),
    type: 'shape',
    position: { x: 24 + (index % 2) * 180, y: 24 + Math.floor(index / 2) * 120 },
    style: { width: kind === 'text' ? 100 : 140, height: kind === 'text' ? 32 : 80 },
    data: {
      shape: kind,
      label: kind === 'text' ? 'Text' : (shape?.label ?? 'Shape'),
      color: '#f6effc'
    }
  }
  return { ...graph, nodes: graph.nodes.concat(node) }
}

export function addTable(graph: DiagramGraph): DiagramGraph {
  const index = graph.nodes.length
  const node: GraphNode = {
    id: createId(),
    type: 'table',
    position: { x: 24 + (index % 2) * 250, y: 24 + Math.floor(index / 2) * 180 },
    style: { width: 220, height: 110 },
    data: {
      name: 'table',
      columns: [{ id: createId(), name: 'id', type: 'uuid', pk: true }]
    }
  }
  return { ...graph, nodes: graph.nodes.concat(node) }
}

export function addMindmapTopic(graph: DiagramGraph, parentId: string | null): DiagramGraph {
  const parent =
    graph.nodes.find((node) => node.id === parentId) ??
    graph.nodes.find((node) => node.data?.isRoot === true) ??
    graph.nodes[0]
  if (!parent) return graph
  const children = graph.edges.filter((edge) => edge.source === parent.id)
  const color = parent.data?.isRoot
    ? BRANCH_COLORS[children.length % BRANCH_COLORS.length]
    : String(parent.data?.color ?? BRANCH_COLORS[0])
  const child: GraphNode = {
    id: createId(),
    type: 'mindmap',
    position: { x: parent.position.x + 200, y: parent.position.y + children.length * 56 },
    data: { label: 'new topic', color }
  }
  const edge: GraphEdge = {
    id: createId(),
    source: parent.id,
    target: child.id,
    sourceHandle: 'right',
    targetHandle: 'left',
    type: 'default',
    style: { stroke: color, strokeWidth: 2.5 }
  }
  return { nodes: graph.nodes.concat(child), edges: graph.edges.concat(edge) }
}

export function connectNodes(graph: DiagramGraph, kind: DiagramKind, source: string, target: string): DiagramGraph {
  if (source === target) return graph
  if (graph.edges.some((edge) => edge.source === source && edge.target === target)) return graph
  const edge: GraphEdge = {
    id: createId(),
    source,
    target,
    ...(kind === 'er'
      ? { type: 'relation', data: { kind: '1-n' as RelationKind } }
      : kind === 'flow'
        ? { markerEnd: { type: 'arrowclosed' } }
        : { type: 'default' })
  }
  return { ...graph, edges: graph.edges.concat(edge) }
}

export function cycleRelation(graph: DiagramGraph, edgeId: string): DiagramGraph {
  return {
    ...graph,
    edges: graph.edges.map((edge) => {
      if (edge.id !== edgeId) return edge
      const current = edge.data?.kind ?? '1-n'
      return { ...edge, data: { ...edge.data, kind: NEXT_RELATION[current] } }
    })
  }
}

export function patchNode(graph: DiagramGraph, id: string, data: Record<string, unknown>): DiagramGraph {
  return {
    ...graph,
    nodes: graph.nodes.map((node) => (node.id === id ? { ...node, data: { ...node.data, ...data } } : node))
  }
}

export function removeNode(graph: DiagramGraph, id: string): DiagramGraph {
  const node = graph.nodes.find((item) => item.id === id)
  if (node?.data?.isRoot === true) return graph
  return {
    nodes: graph.nodes.filter((item) => item.id !== id),
    edges: graph.edges.filter((edge) => edge.source !== id && edge.target !== id)
  }
}

export function removeEdge(graph: DiagramGraph, id: string): DiagramGraph {
  return { ...graph, edges: graph.edges.filter((edge) => edge.id !== id) }
}

export function canvasSize(graph: DiagramGraph): { width: number; height: number } {
  let width = 360
  let height = 240
  for (const node of graph.nodes) {
    const size = nodeSize(node)
    width = Math.max(width, node.position.x + size.width + 48)
    height = Math.max(height, node.position.y + size.height + 48)
  }
  return { width, height }
}
