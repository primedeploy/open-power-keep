import type { JSX } from 'react'
import { BaseEdge, EdgeLabelRenderer, getSmoothStepPath, useReactFlow, type EdgeProps } from '@xyflow/react'

export type RelationKind = '1-1' | '1-n' | 'n-1' | 'n-n'

export type ErEdgeData = { kind?: RelationKind }

const NEXT: Record<RelationKind, RelationKind> = {
  '1-1': '1-n',
  '1-n': 'n-1',
  'n-1': 'n-n',
  'n-n': '1-1'
}

const ENDS: Record<RelationKind, [string, string]> = {
  '1-1': ['1', '1'],
  '1-n': ['1', 'N'],
  'n-1': ['N', '1'],
  'n-n': ['N', 'N']
}

export default function DiagramErEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  style,
  selected
}: EdgeProps & { data?: ErEdgeData }): JSX.Element {
  const { setEdges } = useReactFlow()
  const [path, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    borderRadius: 8
  })
  const kind = data?.kind ?? '1-n'
  const [fromLabel, toLabel] = ENDS[kind]

  const cycle = (): void => {
    setEdges((eds) =>
      eds.map((e) => (e.id === id ? { ...e, data: { ...e.data, kind: NEXT[kind] } } : e))
    )
  }

  const dx = targetX - sourceX
  const dy = targetY - sourceY
  const len = Math.max(Math.hypot(dx, dy), 1)
  const ux = dx / len
  const uy = dy / len
  const fromX = sourceX + ux * 22
  const fromY = sourceY + uy * 22
  const toX = targetX - ux * 22
  const toY = targetY - uy * 22

  return (
    <>
      <BaseEdge id={id} path={path} style={{ strokeWidth: 1.75, ...style }} />
      <EdgeLabelRenderer>
        <div
          style={{ position: 'absolute', transform: `translate(-50%, -50%) translate(${fromX}px, ${fromY}px)` }}
          className="pointer-events-none rounded bg-white px-1 text-[11px] font-bold text-sky-600 dark:bg-neutral-800 dark:text-sky-300"
        >
          {fromLabel}
        </div>
        <div
          style={{ position: 'absolute', transform: `translate(-50%, -50%) translate(${toX}px, ${toY}px)` }}
          className="pointer-events-none rounded bg-white px-1 text-[11px] font-bold text-sky-600 dark:bg-neutral-800 dark:text-sky-300"
        >
          {toLabel}
        </div>
        <button
          onClick={cycle}
          title="Click to change the relationship type"
          style={{ position: 'absolute', transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)` }}
          className={`pointer-events-auto rounded-full border px-1.5 py-0.5 text-[10px] font-semibold uppercase shadow-sm ${
            selected
              ? 'border-sky-500 bg-sky-500 text-white'
              : 'border-sky-300 bg-white text-sky-600 hover:bg-sky-50 dark:border-sky-400/40 dark:bg-neutral-800 dark:text-sky-300 dark:hover:bg-sky-400/10'
          }`}
        >
          {fromLabel}:{toLabel}
        </button>
      </EdgeLabelRenderer>
    </>
  )
}
