import type { JSX, MouseEvent } from 'react'
import { useEffect, useRef, useState } from 'react'
import { CLIP_TTL_MS, type Label, type NoteFilter, type SharedClip, type SidebarFeatures } from '../../../shared/types'
import {
  IconArchive,
  IconBulb,
  IconCopy,
  IconDiagram,
  IconKanban,
  IconChevronsLeft,
  IconChevronsRight,
  IconPaste,
  IconPlus,
  IconSettings,
  IconTag,
  IconTrash
} from './Icons'

type Props = {
  screen: 'notes' | 'diagrams' | 'kanban' | 'settings'
  features: SidebarFeatures
  filter: NoteFilter
  labels: Label[]
  collapsed: boolean
  onToggleCollapsed: () => void
  onFilter: (filter: NoteFilter) => void
  onOpenDiagrams: () => void
  onOpenKanban: () => void
  onOpenSettings: () => void
  onCreateLabel: (name: string) => void
  /** Called when a note card is dropped on a label. */
  onDropOnLabel: (name: string) => void
}

export default function Sidebar({
  screen,
  features,
  filter,
  labels,
  collapsed,
  onToggleCollapsed,
  onFilter,
  onOpenDiagrams,
  onOpenKanban,
  onOpenSettings,
  onCreateLabel,
  onDropOnLabel
}: Props): JSX.Element {
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const [dropTarget, setDropTarget] = useState<string | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const field = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null)
  const pendingCopy = useRef('')
  const [clip, setClip] = useState<SharedClip | null>(null)
  const [canCopy, setCanCopy] = useState(false)

  useEffect(() => {
    if (creating) input.current?.focus()
  }, [creating])

  useEffect(() => {
    const onFocus = (event: FocusEvent): void => {
      if (isTextField(event.target)) field.current = event.target
    }
    const syncCopy = (): void => {
      setCanCopy(readLiveSelection(field.current).length > 0)
    }
    document.addEventListener('focusin', onFocus)
    document.addEventListener('selectionchange', syncCopy)
    document.addEventListener('keyup', syncCopy)
    document.addEventListener('mouseup', syncCopy)
    return () => {
      document.removeEventListener('focusin', onFocus)
      document.removeEventListener('selectionchange', syncCopy)
      document.removeEventListener('keyup', syncCopy)
      document.removeEventListener('mouseup', syncCopy)
    }
  }, [])

  useEffect(() => {
    let cancel = false
    const refresh = (): void => {
      void window.openKeep.clip
        .read()
        .then((next) => {
          if (!cancel) setClip(next)
        })
        .catch(() => undefined)
    }
    refresh()
    const id = window.setInterval(refresh, 15_000)
    window.addEventListener('focus', refresh)
    return () => {
      cancel = true
      window.clearInterval(id)
      window.removeEventListener('focus', refresh)
    }
  }, [])

  useEffect(() => {
    if (!clip) return
    const left = clip.copiedAt + CLIP_TTL_MS - Date.now()
    if (left <= 0) {
      setClip(null)
      return
    }
    const id = window.setTimeout(() => setClip(null), left)
    return () => window.clearTimeout(id)
  }, [clip])

  const canPaste = clip !== null && Date.now() - clip.copiedAt < CLIP_TTL_MS

  const armCopy = (event: MouseEvent): void => {
    holdFocus(event)
    pendingCopy.current = readLiveSelection(field.current)
  }

  const copySelection = async (): Promise<void> => {
    const text = pendingCopy.current || readLiveSelection(field.current)
    pendingCopy.current = ''
    if (!text) return
    writeSystemClipboard(text)
    try {
      setClip(await window.openKeep.clip.save(text))
    } catch {
      // Keep the previous clip when R2 rejects the upload.
    }
  }

  const pasteClip = async (): Promise<void> => {
    const target = currentField(field.current)
    if (!target || !canPaste) return
    try {
      const taken = await window.openKeep.clip.take()
      setClip(null)
      if (!taken || Date.now() - taken.copiedAt >= CLIP_TTL_MS) return
      target.focus()
      insertText(target, taken.text)
    } catch {
      const next = await window.openKeep.clip.read().catch(() => null)
      setClip(next)
    }
  }

  const copyRef = useRef(copySelection)
  const pasteRef = useRef(pasteClip)
  copyRef.current = copySelection
  pasteRef.current = pasteClip

  useEffect(() => {
    const offCopy = window.openKeep.clip.onCopy(() => void copyRef.current())
    const offPaste = window.openKeep.clip.onPaste(() => void pasteRef.current())
    return () => {
      offCopy()
      offPaste()
    }
  }, [])

  const holdFocus = (event: MouseEvent): void => {
    event.preventDefault()
    event.stopPropagation()
  }

  const submit = (): void => {
    const clean = name.trim()
    if (clean) onCreateLabel(clean)
    setName('')
    setCreating(false)
  }

  const item = (active: boolean, highlight = false): string =>
    `flex w-full items-center gap-3 rounded-r-full px-5 py-2.5 text-sm transition-colors ${
      active
        ? 'bg-yellow-200/70 font-medium text-neutral-900 dark:bg-yellow-300/20 dark:text-yellow-100'
        : highlight
          ? 'bg-yellow-100 ring-1 ring-yellow-400 dark:bg-yellow-400/20'
          : 'text-neutral-700 hover:bg-black/5 dark:text-neutral-300 dark:hover:bg-white/10'
    }`

  const iconItem = (active: boolean): string =>
    `flex w-full items-center justify-center rounded-lg py-2.5 transition-colors ${
      active
        ? 'bg-yellow-200/70 text-neutral-900 dark:bg-yellow-300/20 dark:text-yellow-100'
        : 'text-neutral-700 hover:bg-black/5 dark:text-neutral-300 dark:hover:bg-white/10'
    }`

  const clipButtons = (
    <div
      onMouseDown={holdFocus}
      className={`flex shrink-0 border-t border-black/10 dark:border-white/10 ${
        collapsed ? 'flex-col items-center gap-1 py-2' : 'items-center justify-center gap-1 py-2'
      }`}
    >
      <button
        type="button"
        title="Copy"
        aria-label="Copy"
        disabled={!canCopy}
        onMouseDown={armCopy}
        onClick={() => void copySelection()}
        className={`flex items-center justify-center rounded-lg p-2 ${
          canCopy
            ? 'text-neutral-700 hover:bg-black/5 dark:text-neutral-300 dark:hover:bg-white/10'
            : 'cursor-not-allowed text-neutral-400 opacity-40 dark:text-neutral-600'
        }`}
      >
        <IconCopy />
      </button>
      <button
        type="button"
        title="Paste"
        aria-label="Paste"
        disabled={!canPaste}
        onClick={() => void pasteClip()}
        className={`flex items-center justify-center rounded-lg p-2 ${
          canPaste
            ? 'text-neutral-700 hover:bg-black/5 dark:text-neutral-300 dark:hover:bg-white/10'
            : 'cursor-not-allowed text-neutral-400 opacity-40 dark:text-neutral-600'
        }`}
      >
        <IconPaste />
      </button>
    </div>
  )

  const toggle = (
    <button
      onClick={onToggleCollapsed}
      title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      className="mt-auto flex w-full shrink-0 items-center justify-center py-3 text-neutral-700 hover:bg-black/5 dark:text-neutral-300 dark:hover:bg-white/10"
    >
      {collapsed ? <IconChevronsRight /> : <IconChevronsLeft />}
    </button>
  )

  if (collapsed) {
    return (
      <aside className="relative z-[60] flex h-full w-14 shrink-0 flex-col py-3">
        <div className="flex min-h-0 flex-1 flex-col items-center gap-1 overflow-y-auto">
        {features.notes && (
          <button
            className={iconItem(screen === 'notes' && filter.view === 'notes')}
            onClick={() => onFilter({ view: 'notes' })}
            title="Notes"
          >
            <IconBulb />
          </button>
        )}
        {features.diagrams && (
          <button
            className={iconItem(screen === 'diagrams')}
            onClick={onOpenDiagrams}
            title="Diagram"
          >
            <IconDiagram />
          </button>
        )}
        {features.kanban && (
          <button className={iconItem(screen === 'kanban')} onClick={onOpenKanban} title="Kanban">
            <IconKanban />
          </button>
        )}
        <div className="my-2 h-px w-8 bg-black/10 dark:bg-white/10" />
        <button
          className={iconItem(screen === 'notes' && filter.view === 'archive')}
          onClick={() => onFilter({ view: 'archive' })}
          title="Archive"
        >
          <IconArchive />
        </button>
        <button
          className={iconItem(screen === 'notes' && filter.view === 'trash')}
          onClick={() => onFilter({ view: 'trash' })}
          title="Trash"
        >
          <IconTrash />
        </button>
        <button
          className={iconItem(screen === 'settings')}
          onClick={onOpenSettings}
          title="Settings"
        >
          <IconSettings />
        </button>
        </div>
        {clipButtons}
        {toggle}
      </aside>
    )
  }

  return (
    <aside className="relative z-[60] flex h-full w-64 shrink-0 flex-col py-3 pr-3">
      <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto">
      {features.notes && (
        <button
          className={item(screen === 'notes' && filter.view === 'notes')}
          onClick={() => onFilter({ view: 'notes' })}
        >
          <IconBulb /> Notes
        </button>
      )}
      {features.diagrams && (
        <button className={item(screen === 'diagrams')} onClick={onOpenDiagrams}>
          <IconDiagram /> Diagram
        </button>
      )}
      {features.kanban && (
        <button className={item(screen === 'kanban')} onClick={onOpenKanban}>
          <IconKanban /> Kanban
        </button>
      )}

      <div className="mt-2 px-5 text-xs font-semibold uppercase tracking-wide text-neutral-500">
        Labels
      </div>
      {labels.map((label) => (
        <button
          key={label.id}
          className={item(
            screen === 'notes' && filter.view === 'label' && filter.label === label.name,
            dropTarget === label.name
          )}
          onClick={() => onFilter({ view: 'label', label: label.name })}
          onDragOver={(e) => {
            e.preventDefault()
            setDropTarget(label.name)
          }}
          onDragLeave={() => setDropTarget((t) => (t === label.name ? null : t))}
          onDrop={(e) => {
            e.preventDefault()
            setDropTarget(null)
            onDropOnLabel(label.name)
          }}
          title="Drag a note here to group it"
        >
          <IconTag /> <span className="truncate">{label.name}</span>
        </button>
      ))}

      {creating ? (
        <div className="flex items-center gap-3 px-5 py-1.5">
          <IconTag className="shrink-0 opacity-60" />
          <input
            ref={input}
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={submit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') submit()
              if (e.key === 'Escape') {
                setName('')
                setCreating(false)
              }
            }}
            placeholder="Label name"
            className="w-full border-b border-black/20 bg-transparent pb-0.5 text-sm outline-none dark:border-white/20"
          />
        </div>
      ) : (
        <button className={item(false)} onClick={() => setCreating(true)}>
          <IconPlus /> New label
        </button>
      )}

      <div className="mt-2 h-px bg-black/10 dark:bg-white/10" />
      <button
        className={item(screen === 'notes' && filter.view === 'archive')}
        onClick={() => onFilter({ view: 'archive' })}
      >
        <IconArchive /> Archive
      </button>
      <button className={item(screen === 'notes' && filter.view === 'trash')} onClick={() => onFilter({ view: 'trash' })}>
        <IconTrash /> Trash
      </button>
      <button className={item(screen === 'settings')} onClick={onOpenSettings}>
        <IconSettings /> Settings
      </button>
      </div>
      {clipButtons}
      {toggle}
    </aside>
  )
}

function isTextField(target: EventTarget | null): target is HTMLInputElement | HTMLTextAreaElement {
  if (target instanceof HTMLTextAreaElement) return true
  if (!(target instanceof HTMLInputElement)) return false
  return target.type === 'text' || target.type === 'search'
}

function currentField(
  remembered: HTMLInputElement | HTMLTextAreaElement | null
): HTMLInputElement | HTMLTextAreaElement | null {
  const active = document.activeElement
  if (isTextField(active)) return active
  if (remembered && remembered.isConnected) return remembered
  return null
}

function selectedText(field: HTMLInputElement | HTMLTextAreaElement): string {
  const start = field.selectionStart
  const end = field.selectionEnd
  if (start == null || end == null || start === end) return ''
  return field.value.slice(start, end)
}

/** Read before the click clears the highlight. Inputs keep the range on the element; other text lives in the window selection. */
function readLiveSelection(remembered: HTMLInputElement | HTMLTextAreaElement | null): string {
  const active = document.activeElement
  if (isTextField(active)) {
    const text = selectedText(active)
    if (text) return text
  }
  if (remembered?.isConnected) {
    const text = selectedText(remembered)
    if (text) return text
  }
  return document.getSelection()?.toString() ?? ''
}

function writeSystemClipboard(text: string): void {
  const area = document.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  area.style.position = 'fixed'
  area.style.top = '0'
  area.style.left = '0'
  area.style.opacity = '0'
  document.body.appendChild(area)
  const previous = document.activeElement
  area.focus()
  area.select()
  document.execCommand('copy')
  area.remove()
  if (previous instanceof HTMLElement) previous.focus()
  void navigator.clipboard.writeText(text).catch(() => undefined)
  void window.openKeep.clip.writeClipboard(text).catch(() => undefined)
}

function insertText(field: HTMLInputElement | HTMLTextAreaElement, text: string): void {
  const start = field.selectionStart ?? field.value.length
  const end = field.selectionEnd ?? start
  const next = field.value.slice(0, start) + text + field.value.slice(end)
  const proto = field instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(field, next)
  field.dispatchEvent(new Event('input', { bubbles: true }))
  const caret = start + text.length
  field.setSelectionRange(caret, caret)
}
