import type { JSX } from 'react'
import { useEffect, useState } from 'react'
import type { Note, NoteDraft } from '../../../shared/types'
import { borderValue, colorValue } from '../lib/colors'
import ChecklistEditor, { type DraftItem } from './ChecklistEditor'
import ColorPicker from './ColorPicker'
import {
  IconArchive,
  IconClose,
  IconList,
  IconPalette,
  IconPin,
  IconTrash
} from './Icons'

type Props = {
  note: Note
  theme: 'light' | 'dark'
  onSave: (draft: NoteDraft) => void
  onClose: () => void
}

export default function NoteEditor({ note, theme, onSave, onClose }: Props): JSX.Element {
  const [title, setTitle] = useState(note.title)
  const [body, setBody] = useState(note.body)
  const [type, setType] = useState(note.type)
  const [color, setColor] = useState(note.color)
  const [pinned, setPinned] = useState(note.pinned)
  const [labels, setLabels] = useState<string[]>(note.labels)
  const [labelInput, setLabelInput] = useState('')
  const [palette, setPalette] = useState(false)
  const [items, setItems] = useState<DraftItem[]>(
    note.items.length > 0
      ? note.items.map((i) => ({ id: i.id, text: i.text, checked: i.checked, position: i.position }))
      : [{ text: '', checked: false, position: 0 }]
  )

  const commit = (): void => {
    onSave({
      title: title.trim(),
      body: type === 'list' ? '' : body,
      type,
      color,
      pinned,
      labels,
      items:
        type === 'list'
          ? items.filter((i) => i.text.trim()).map((i, p) => ({ ...i, position: p }))
          : []
    })
    onClose()
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') commit()
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) commit()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-10 backdrop-blur-sm"
      onMouseDown={commit}
    >
      <div
        onMouseDown={(e) => e.stopPropagation()}
        style={{ background: colorValue(color, theme), borderColor: borderValue(color, theme) }}
        className="mt-16 flex w-full flex-col rounded-xl border shadow-2xl max-h-[75vh] max-w-2xl"
      >
        <div className="flex items-start gap-2 p-4 pb-2">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title"
            className="flex-1 bg-transparent text-lg font-medium outline-none"
          />
          <button
            onClick={() => setPinned((v) => !v)}
            className={`rounded-full p-1.5 hover:bg-black/10 dark:hover:bg-white/10 ${
              pinned ? 'text-blue-600 dark:text-blue-400' : ''
            }`}
          >
            <IconPin />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4">
          {type === 'list' ? (
            <ChecklistEditor items={items} onChange={setItems} />
          ) : (
            <textarea
              autoFocus
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Note…"
              className="min-h-40 w-full resize-none bg-transparent text-sm outline-none"
            />
          )}

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {labels.map((label) => (
              <span
                key={label}
                className="flex items-center gap-1 rounded-full bg-black/10 px-2 py-0.5 text-xs dark:bg-white/15"
              >
                {label}
                <button onClick={() => setLabels(labels.filter((l) => l !== label))}>
                  <IconClose width={12} height={12} />
                </button>
              </span>
            ))}
            <input
              value={labelInput}
              onChange={(e) => setLabelInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter') return
                const clean = labelInput.trim()
                if (clean && !labels.includes(clean)) setLabels([...labels, clean])
                setLabelInput('')
              }}
              placeholder="+ label"
              className="w-28 bg-transparent text-xs outline-none"
            />
          </div>
        </div>

        <div className="relative flex items-center gap-1 p-3">
          <button
            onClick={() => setType(type === 'list' ? 'text' : 'list')}
            title="Toggle list"
            className={`rounded-full p-1.5 hover:bg-black/10 dark:hover:bg-white/10 ${
              type === 'list' ? 'text-purple-600 dark:text-purple-300' : ''
            }`}
          >
            <IconList />
          </button>
          <button
            onClick={() => setPalette((v) => !v)}
            title="Color"
            className="rounded-full p-1.5 hover:bg-black/10 dark:hover:bg-white/10"
          >
            <IconPalette />
          </button>
          {palette && (
            <div className="absolute bottom-12 left-8 z-20">
              <ColorPicker
                value={color}
                theme={theme}
                onChange={(id) => {
                  setColor(id)
                  setPalette(false)
                }}
              />
            </div>
          )}
          <button
            onClick={() => {
              onSave({ archived: !note.archived })
              onClose()
            }}
            title={note.archived ? 'Unarchive' : 'Archive'}
            className="rounded-full p-1.5 hover:bg-black/10 dark:hover:bg-white/10"
          >
            <IconArchive />
          </button>
          <button
            onClick={() => {
              onSave({ trashed: true })
              onClose()
            }}
            title="Move to trash"
            className="rounded-full p-1.5 hover:bg-black/10 dark:hover:bg-white/10"
          >
            <IconTrash />
          </button>
          <div className="flex-1" />
          <span className="mr-2 text-xs text-neutral-500">
            Edited {new Date(note.updatedAt).toLocaleString('en-US')}
          </span>
          <button
            onClick={commit}
            className="rounded px-4 py-1.5 text-sm font-medium hover:bg-black/10 dark:hover:bg-white/10"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
