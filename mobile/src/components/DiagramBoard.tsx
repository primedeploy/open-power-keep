import { useEffect, useRef, useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import Svg, { Circle, Defs, Line, Pattern, Polygon, Rect } from 'react-native-svg'
import { KeepInput } from '@/components/KeepInput'
import { IconTrash } from '@/components/Icons'
import { createId } from '@/shared/id'
import type { DiagramKind } from '@/shared/types'
import { useAppStore } from '@/stores/useAppStore'
import {
  SHAPES,
  addMindmapTopic,
  addShape,
  addTable,
  canvasSize,
  connectNodes,
  cycleRelation,
  edgeEnds,
  ensureMindmapRoot,
  nodeCenter,
  nodeSize,
  parseGraph,
  patchNode,
  relationLabel,
  removeEdge,
  removeNode,
  serializeGraph,
  type GraphNode,
  type RelationKind,
  type ShapeKind
} from '@/diagram/graph'

type Props = {
  kind: DiagramKind
  data: string
  onChange: (data: string) => void
}

type ErColumn = { id: string; name: string; type: string; pk: boolean }

function columnsOf(node: GraphNode): ErColumn[] {
  const columns = node.data?.columns
  if (!Array.isArray(columns)) return []
  return columns.filter((column): column is ErColumn => {
    if (!column || typeof column !== 'object') return false
    const row = column as Partial<ErColumn>
    return typeof row.id === 'string' && typeof row.name === 'string'
  })
}

export function DiagramBoard({ kind, data, onChange }: Props) {
  const chrome = useAppStore((s) => s.chrome)
  const [graph, setGraph] = useState(() => {
    const parsed = parseGraph(data)
    return kind === 'mindmap' ? ensureMindmapRoot(parsed) : parsed
  })
  const [selected, setSelected] = useState<string | null>(null)
  const [linkFrom, setLinkFrom] = useState<string | null>(null)
  const skipSave = useRef(serializeGraph(graph) === data)
  const onChangeRef = useRef(onChange)

  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  useEffect(() => {
    if (skipSave.current) {
      skipSave.current = false
      return
    }
    const timer = setTimeout(() => onChangeRef.current(serializeGraph(graph)), 400)
    return () => clearTimeout(timer)
  }, [graph])

  const apply = (next: typeof graph): void => setGraph(next)
  const size = canvasSize(graph)

  const pick = (id: string): void => {
    if (linkFrom && linkFrom !== id && kind !== 'mindmap') {
      apply(connectNodes(graph, kind, linkFrom, id))
      setLinkFrom(null)
      setSelected(id)
      return
    }
    setSelected(id)
  }

  return (
    <View style={{ flex: 1, backgroundColor: chrome.window }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          margin: 12,
          marginBottom: 0,
          borderRadius: 12,
          backgroundColor: chrome.hover,
          padding: 6
        }}
      >
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, alignItems: 'center' }}>
          {kind === 'flow'
            ? SHAPES.map((shape) => (
                <Tool
                  key={shape.kind}
                  label={shape.icon}
                  onPress={() => apply(addShape(graph, shape.kind as ShapeKind))}
                />
              ))
            : null}
          {kind === 'er' ? <Tool label="Table" onPress={() => apply(addTable(graph))} /> : null}
          {kind === 'mindmap' ? <Tool label="Topic" onPress={() => apply(addMindmapTopic(graph, selected))} /> : null}
          {kind !== 'mindmap' ? (
            <Tool
              label={linkFrom ? 'Target' : 'Link'}
              active={linkFrom !== null}
              onPress={() => {
                if (!selected) return
                setLinkFrom(linkFrom ? null : selected)
              }}
            />
          ) : null}
          <Pressable
            onPress={() => {
              if (!selected) return
              apply(removeNode(graph, selected))
              setSelected(null)
              setLinkFrom(null)
            }}
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: selected ? 1 : 0.35
            }}
          >
            <IconTrash size={18} color={chrome.fg} />
          </Pressable>
        </ScrollView>
      </View>
      {linkFrom ? (
        <Text style={{ marginHorizontal: 16, marginTop: 8, fontSize: 12, color: chrome.muted }}>
          Tap another shape to connect it.
        </Text>
      ) : null}

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ minHeight: size.height }}>
        <ScrollView horizontal contentContainerStyle={{ minWidth: size.width, minHeight: size.height }}>
          <View style={{ width: size.width, height: size.height }}>
            <Svg width={size.width} height={size.height} style={{ position: 'absolute', left: 0, top: 0 }}>
              <Defs>
                <Pattern id="dots" width="20" height="20" patternUnits="userSpaceOnUse">
                  <Circle cx="1" cy="1" r="1" fill={chrome.border} />
                </Pattern>
              </Defs>
              <Rect width={size.width} height={size.height} fill="url(#dots)" />
              {graph.edges.map((edge) => {
                const source = graph.nodes.find((node) => node.id === edge.source)
                const target = graph.nodes.find((node) => node.id === edge.target)
                if (!source || !target) return null
                const ends = edgeEnds(source, target)
                const stroke = edge.style?.stroke ?? (kind === 'er' ? '#0284c7' : '#a78bfa')
                return (
                  <Line
                    key={edge.id}
                    x1={ends.x1}
                    y1={ends.y1}
                    x2={ends.x2}
                    y2={ends.y2}
                    stroke={stroke}
                    strokeWidth={edge.style?.strokeWidth ?? 2}
                  />
                )
              })}
              {kind === 'flow'
                ? graph.edges.map((edge) => {
                    const source = graph.nodes.find((node) => node.id === edge.source)
                    const target = graph.nodes.find((node) => node.id === edge.target)
                    if (!source || !target) return null
                    return <Arrow key={`${edge.id}-arrow`} {...edgeEnds(source, target)} />
                  })
                : null}
            </Svg>
            {graph.edges.map((edge) => {
              if (kind !== 'er') return null
              const source = graph.nodes.find((node) => node.id === edge.source)
              const target = graph.nodes.find((node) => node.id === edge.target)
              if (!source || !target) return null
              const from = nodeCenter(source)
              const to = nodeCenter(target)
              return (
                <Pressable
                  key={`${edge.id}-label`}
                  onPress={() => apply(cycleRelation(graph, edge.id))}
                  onLongPress={() => apply(removeEdge(graph, edge.id))}
                  style={{
                    position: 'absolute',
                    left: (from.x + to.x) / 2 - 22,
                    top: (from.y + to.y) / 2 - 12,
                    borderRadius: 999,
                    borderWidth: 1,
                    borderColor: '#7dd3fc',
                    backgroundColor: chrome.card,
                    paddingHorizontal: 8,
                    paddingVertical: 2
                  }}
                >
                  <Text style={{ fontSize: 11, fontWeight: '700', color: '#0284c7' }}>
                    {relationLabel(edge.data?.kind as RelationKind | undefined)}
                  </Text>
                </Pressable>
              )
            })}
            {graph.nodes.map((node) => (
              <NodeView
                key={node.id}
                node={node}
                selected={selected === node.id}
                linking={linkFrom === node.id}
                onPress={() => pick(node.id)}
                onPatch={(patch) => apply(patchNode(graph, node.id, patch))}
              />
            ))}
          </View>
        </ScrollView>
      </ScrollView>
    </View>
  )
}

function Arrow({ x1, y1, x2, y2 }: { x1: number; y1: number; x2: number; y2: number }) {
  const angle = Math.atan2(y2 - y1, x2 - x1)
  const size = 9
  const left = `${x2 - size * Math.cos(angle - 0.45)},${y2 - size * Math.sin(angle - 0.45)}`
  const right = `${x2 - size * Math.cos(angle + 0.45)},${y2 - size * Math.sin(angle + 0.45)}`
  return <Polygon points={`${x2},${y2} ${left} ${right}`} fill="#a78bfa" />
}

function Tool({ label, active = false, onPress }: { label: string; active?: boolean; onPress: () => void }) {
  const chrome = useAppStore((s) => s.chrome)
  return (
    <Pressable
      onPress={onPress}
      style={{
        minWidth: 36,
        height: 36,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 10,
        backgroundColor: active ? chrome.yellow : chrome.card
      }}
    >
      <Text style={{ fontSize: 13, fontWeight: '600', color: active ? '#171717' : chrome.fg }}>{label}</Text>
    </Pressable>
  )
}

function NodeView({
  node,
  selected,
  linking,
  onPress,
  onPatch
}: {
  node: GraphNode
  selected: boolean
  linking: boolean
  onPress: () => void
  onPatch: (data: Record<string, unknown>) => void
}) {
  const chrome = useAppStore((s) => s.chrome)
  const size = nodeSize(node)
  const border = linking ? chrome.pin : selected ? chrome.yellow : chrome.border

  if (node.type === 'table') {
    const columns = columnsOf(node)
    return (
      <View
        style={{
          position: 'absolute',
          left: node.position.x,
          top: node.position.y,
          width: size.width,
          borderRadius: 10,
          borderWidth: 2,
          borderColor: border,
          backgroundColor: chrome.card,
          overflow: 'hidden'
        }}
      >
        <Pressable onPress={onPress} style={{ backgroundColor: '#e0f2fe', paddingHorizontal: 10, paddingVertical: 8 }}>
          <KeepInput
            value={String(node.data?.name ?? 'table')}
            onChangeText={(name) => onPatch({ name })}
            style={{ textAlign: 'center', fontSize: 14, fontWeight: '700', color: '#075985' }}
          />
        </Pressable>
        {columns.map((column) => (
          <View
            key={column.id}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              paddingHorizontal: 8,
              paddingVertical: 6,
              borderTopWidth: 1,
              borderTopColor: chrome.border
            }}
          >
            <Pressable
              onPress={() => onPatch({ columns: columns.map((item) => (item.id === column.id ? { ...item, pk: !item.pk } : item)) })}
              style={{
                borderRadius: 4,
                backgroundColor: column.pk ? '#fcd34d' : 'transparent',
                paddingHorizontal: 4,
                paddingVertical: 2
              }}
            >
              <Text style={{ fontSize: 10, fontWeight: '700', color: column.pk ? '#78350f' : chrome.muted }}>PK</Text>
            </Pressable>
            <KeepInput
              value={column.name}
              onChangeText={(name) =>
                onPatch({ columns: columns.map((item) => (item.id === column.id ? { ...item, name } : item)) })
              }
              style={{ flex: 1, fontSize: 13, color: chrome.fg }}
            />
            <KeepInput
              value={column.type}
              onChangeText={(type) =>
                onPatch({ columns: columns.map((item) => (item.id === column.id ? { ...item, type } : item)) })
              }
              style={{ width: 56, fontSize: 12, color: chrome.muted, textAlign: 'right' }}
            />
          </View>
        ))}
        <Pressable
          onPress={() =>
            onPatch({
              columns: columns.concat({ id: createId(), name: 'column', type: 'text', pk: false })
            })
          }
          style={{ padding: 8 }}
        >
          <Text style={{ fontSize: 12, color: '#0284c7' }}>+ column</Text>
        </Pressable>
      </View>
    )
  }

  const shape = node.data?.shape
  const mindmap = node.type === 'mindmap'
  const textOnly = shape === 'text'
  const background = mindmap ? String(node.data?.color ?? '#7c3aed') : textOnly ? 'transparent' : String(node.data?.color ?? '#f6effc')
  const radius = shape === 'ellipse' || mindmap ? 999 : 12
  const root = node.data?.isRoot === true

  if (shape === 'diamond') {
    return (
      <View style={{ position: 'absolute', left: node.position.x, top: node.position.y, width: size.width, height: size.height }}>
        <Svg width={size.width} height={size.height}>
          <Polygon
            points={`${size.width / 2},2 ${size.width - 2},${size.height / 2} ${size.width / 2},${size.height - 2} 2,${size.height / 2}`}
            fill="#f6effc"
            stroke={border}
            strokeWidth={2}
          />
        </Svg>
        <KeepInput
          value={String(node.data?.label ?? '')}
          onChangeText={(label) => onPatch({ label })}
          onFocus={onPress}
          style={{
            position: 'absolute',
            left: 16,
            right: 16,
            top: size.height / 2 - 12,
            textAlign: 'center',
            fontSize: 13,
            fontWeight: '600',
            color: '#171717'
          }}
        />
      </View>
    )
  }

  return (
    <Pressable
      onPress={onPress}
      style={{
        position: 'absolute',
        left: node.position.x,
        top: node.position.y,
        width: size.width,
        minHeight: size.height,
        borderRadius: radius,
        borderWidth: textOnly ? 0 : 2,
        borderColor: border,
        backgroundColor: background,
        justifyContent: 'center',
        paddingHorizontal: mindmap ? 14 : 8,
        shadowColor: '#000',
        shadowOpacity: mindmap ? 0.12 : 0.06,
        shadowRadius: 6,
        elevation: 2
      }}
    >
      <KeepInput
        value={String(node.data?.label ?? '')}
        onChangeText={(label) => onPatch({ label })}
        style={{
          textAlign: 'center',
          fontSize: root ? 15 : 13,
          fontWeight: '600',
          color: mindmap ? '#ffffff' : '#171717'
        }}
      />
    </Pressable>
  )
}
