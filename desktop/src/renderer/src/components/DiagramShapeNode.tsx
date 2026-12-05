import type { JSX } from 'react'
import { useState } from 'react'
import { Handle, NodeResizer, Position, useReactFlow, type NodeProps } from '@xyflow/react'

export type ShapeKind = 'rectangle' | 'ellipse' | 'diamond' | 'text'

export type ShapeNodeData = {
  shape: ShapeKind
  label: string
  color: string
}

const SIDES: { position: Position; id: string }[] = [
  { position: Position.Top, id: 'top' },
  { position: Position.Right, id: 'right' },
  { position: Position.Bottom, id: 'bottom' },
  { position: Position.Left, id: 'left' }
]

function Handles(): JSX.Element {
  return (
    <>
      {SIDES.map((s) => (
        <Handle
          key={`${s.id}-target`}
          type="target"
          position={s.position}
          id={`${s.id}-target`}
          className="!h-2.5 !w-2.5 !border-2 !border-purple-400 !bg-white dark:!bg-neutral-800"
        />
      ))}
      {SIDES.map((s) => (
        <Handle
          key={`${s.id}-source`}
          type="source"
          position={s.position}
          id={`${s.id}-source`}
          className="!h-2.5 !w-2.5 !border-2 !border-purple-400 !bg-white dark:!bg-neutral-800"
        />
      ))}
    </>
  )
}

export default function DiagramShapeNode({
  id,
  data,
  selected
}: NodeProps & { data: ShapeNodeData }): JSX.Element {
  const { updateNodeData } = useReactFlow()
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState(data.label)

  const commit = (): void => {
    setEditing(false)
    updateNodeData(id, { label: text })
  }

  const shapeClass =
    data.shape === 'ellipse'
      ? 'rounded-full'
      : data.shape === 'diamond'
        ? '[clip-path:polygon(50%_0,100%_50%,50%_100%,0_50%)]'
        : data.shape === 'text'
          ? ''
          : 'rounded-md'

  const border = data.shape === 'text' ? 'border-transparent' : 'border-purple-400'
  const background = data.shape === 'text' ? 'bg-transparent' : (data.color ?? '#f6effc')
  const textColor = data.shape === 'text' ? '' : 'text-neutral-800'

  return (
    <div className="h-full w-full">
      <NodeResizer isVisible={selected} minWidth={data.shape === 'text' ? 40 : 60} minHeight={30} />
      <Handles />
      <div
        className={`flex h-full w-full items-center justify-center border-2 px-2 text-center text-sm ${shapeClass} ${border} ${textColor}`}
        style={{ background }}
        onDoubleClick={() => setEditing(true)}
      >
        {editing ? (
          <textarea
            autoFocus
            value={text}
            onChange={(e) => setText(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                commit()
              }
              if (e.key === 'Escape') {
                setText(data.label)
                setEditing(false)
              }
            }}
            className="h-full w-full resize-none bg-transparent text-center text-sm outline-none"
          />
        ) : (
          <span className="pointer-events-none break-words">{data.label}</span>
        )}
      </div>
    </div>
  )
}
