import type React from 'react'
import type { JSX } from 'react'
import { useState } from 'react'
import type { Label, Note } from '../../../shared/types'
import { borderValue, colorValue } from '../lib/colors'
import ColorPicker from './ColorPicker'
import LabelPicker from './LabelPicker'
import { IconArchive, IconPalette, IconPin, IconRestore, IconTag, IconTrash } from './Icons'

type Props = {
  note: Note
  theme: 'light' | 'dark'
  labels: Label[]
  onOpen: () => void
  onUpdate: (draft: Partial<Note>) => void
  onDelete: () => void
  draggable?: boolean
  onDragStart?: () => void
  onDragOver?: (e: React.DragEvent) => void
  onDrop?: () => void
}

export default function NoteCard({
  note,
  theme,
  labels,
  onOpen,
  onUpdate,
  onDelete,
  draggable,
  onDragStart,
  onDragOver,
  onDrop
}: Props): JSX.Element {
  const [palette, setPalette] = useState(false)
  const [tagging, setTagging] = useState(false)
  const stop = (fn: () => void) => (e: React.MouseEvent) => {
    e.stopPropagation()
    fn()
  }

  const preview = note.items.slice(0, 8)

  return (
    <div
      draggable={draggable}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onClick={onOpen}
      style={{
        background: colorValue(note.color, theme),
        borderColor: borderValue(note.color, theme)
      }}
      className="group relative cursor-default rounded-xl border p-3.5 shadow-sm transition-shadow hover:shadow-md"
    >
      {note.title && <div className="mb-1 pr-6 font-medium break-words">{note.title}</div>}

      {note.type === 'list' ? (
        <ul className="flex flex-col gap-1 text-sm">
          {preview.map((item) => (
            <li key={item.id} className="flex items-start gap-2">
              <input
                type="checkbox"
                checked={item.checked}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) =>
                  onUpdate({
                    items: note.items.map((i) =>
                      i.id === item.id ? { ...i, checked: e.target.checked } : i
                    )
                  })
                }
                className="mt-0.5 h-3.5 w-3.5 accent-neutral-600"
              />
              <span className={item.checked ? 'text-neutral-500 line-through' : ''}>
                {item.text}
              </span>
            </li>
          ))}
          {note.items.length > preview.length && (
            <li className="text-xs text-neutral-500">+{note.items.length - preview.length} items</li>
          )}
        </ul>
      ) : (
        note.body && (
          <div className="text-sm whitespace-pre-wrap break-words line-clamp-[12]">{note.body}</div>
        )
      )}

      {note.labels.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {note.labels.map((label) => (
            <span
              key={label}
              className="rounded-full bg-black/10 px-2 py-0.5 text-xs dark:bg-white/15"
            >
              {label}
            </span>
          ))}
        </div>
      )}

      {!note.trashed && (
        <button
          onClick={stop(() => onUpdate({ pinned: !note.pinned }))}
          title="Pin"
          className={`absolute right-2 top-2 rounded-full p-1 transition-opacity hover:bg-black/10 dark:hover:bg-white/10 ${
            note.pinned ? 'text-blue-600 dark:text-blue-400' : 'opacity-0 group-hover:opacity-70'
          }`}
        >
          <IconPin width={18} height={18} />
        </button>
      )}

      <div className="mt-2 flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
        {note.trashed ? (
          <>
            <button
              onClick={stop(() => onUpdate({ trashed: false }))}
              title="Restore"
              className="rounded-full p-1.5 hover:bg-black/10 dark:hover:bg-white/10"
            >
              <IconRestore width={18} height={18} />
            </button>
            <button
              onClick={stop(onDelete)}
              title="Delete permanently"
              className="rounded-full p-1.5 hover:bg-black/10 dark:hover:bg-white/10"
            >
              <IconTrash width={18} height={18} />
            </button>
          </>
        ) : (
          <>
            <button
              onClick={stop(() => setPalette((v) => !v))}
              title="Color"
              className="rounded-full p-1.5 hover:bg-black/10 dark:hover:bg-white/10"
            >
              <IconPalette width={18} height={18} />
            </button>
            <button
              onClick={stop(() => setTagging((v) => !v))}
              title="Labels"
              className="rounded-full p-1.5 hover:bg-black/10 dark:hover:bg-white/10"
            >
              <IconTag width={18} height={18} />
            </button>
            <button
              onClick={stop(() => onUpdate({ archived: !note.archived }))}
              title={note.archived ? 'Unarchive' : 'Archive'}
              className="rounded-full p-1.5 hover:bg-black/10 dark:hover:bg-white/10"
            >
              <IconArchive width={18} height={18} />
            </button>
            <button
              onClick={stop(() => onUpdate({ trashed: true }))}
              title="Move to trash"
              className="rounded-full p-1.5 hover:bg-black/10 dark:hover:bg-white/10"
            >
              <IconTrash width={18} height={18} />
            </button>
          </>
        )}
      </div>

      {tagging && (
        <div className="absolute bottom-10 left-2 z-30" onClick={(e) => e.stopPropagation()}>
          <LabelPicker
            labels={labels}
            selected={note.labels}
            onChange={(next) => onUpdate({ labels: next })}
          />
        </div>
      )}

      {palette && (
        <div className="absolute bottom-10 left-2 z-20" onClick={(e) => e.stopPropagation()}>
          <ColorPicker
            value={note.color}
            theme={theme}
            onChange={(id) => {
              onUpdate({ color: id })
              setPalette(false)
            }}
          />
        </div>
      )}
    </div>
  )
}
