import type { JSX } from 'react'
import { useEffect, useRef, useState } from 'react'
import type { NoteDraft, NoteType } from '../../../shared/types'
import { colorValue } from '../lib/colors'
import ChecklistEditor, { type DraftItem } from './ChecklistEditor'
import ColorPicker from './ColorPicker'
import { IconList, IconPalette, IconPin } from './Icons'

type Props = {
  theme: 'light' | 'dark'
  onCreate: (draft: NoteDraft) => Promise<unknown>
}

export default function Composer({ theme, onCreate }: Props): JSX.Element {
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [items, setItems] = useState<DraftItem[]>([{ text: '', checked: false, position: 0 }])
  const [type, setType] = useState<NoteType>('text')
  const [color, setColor] = useState('default')
  const [pinned, setPinned] = useState(false)
  const [palette, setPalette] = useState(false)
  const boxRef = useRef<HTMLDivElement>(null)

  const reset = (): void => {
    setTitle('')
    setBody('')
    setItems([{ text: '', checked: false, position: 0 }])
    setType('text')
    setColor('default')
    setPinned(false)
    setPalette(false)
    setOpen(false)
  }

  const submit = async (): Promise<void> => {
    const cleanItems = items.filter((i) => i.text.trim())
    const hasContent = title.trim() || body.trim() || cleanItems.length > 0
    if (hasContent) {
      await onCreate({
        type,
        title: title.trim(),
        body: type === 'list' ? '' : body,
        color,
        pinned,
        items: type === 'list' ? cleanItems.map((i, p) => ({ ...i, position: p })) : []
      })
    }
    reset()
  }

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent): void => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) void submit()
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  })

  return (
    <div
      ref={boxRef}
      style={{ background: colorValue(color, theme) }}
      className="mx-auto mb-8 w-full max-w-2xl rounded-xl border border-black/10 shadow-sm transition-shadow focus-within:shadow-md dark:border-white/15"
    >
      {!open ? (
        <button
          className="w-full px-4 py-3 text-left text-sm text-neutral-500 dark:text-neutral-400"
          onClick={() => setOpen(true)}
        >
          Take a note…
        </button>
      ) : (
        <div className="flex flex-col gap-2 p-3">
          <div className="flex items-start gap-2">
            <input
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title"
              className="flex-1 bg-transparent text-base font-medium outline-none"
            />
            <button
              onClick={() => setPinned((v) => !v)}
              className={`rounded-full p-1.5 hover:bg-black/10 dark:hover:bg-white/10 ${
                pinned ? 'text-blue-600 dark:text-blue-400' : ''
              }`}
              title="Pin"
            >
              <IconPin />
            </button>
          </div>

          {type === 'list' ? (
            <ChecklistEditor items={items} onChange={setItems} />
          ) : (
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Take a note…"
              rows={3}
              className="resize-none bg-transparent text-sm outline-none"
            />
          )}

          <div className="relative flex items-center gap-1 pt-1">
            <button
              onClick={() => setType((t) => (t === 'list' ? 'text' : 'list'))}
              className={`rounded-full p-1.5 hover:bg-black/10 dark:hover:bg-white/10 ${
                type === 'list' ? 'text-purple-600 dark:text-purple-300' : ''
              }`}
              title="Toggle list"
            >
              <IconList />
            </button>
            <button
              onClick={() => setPalette((v) => !v)}
              className="rounded-full p-1.5 hover:bg-black/10 dark:hover:bg-white/10"
              title="Color"
            >
              <IconPalette />
            </button>
            {palette && (
              <div className="absolute bottom-10 left-8 z-20">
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
            <div className="flex-1" />
            <button
              onClick={submit}
              className="rounded px-4 py-1.5 text-sm font-medium hover:bg-black/10 dark:hover:bg-white/10"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
