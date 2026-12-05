import type { JSX } from 'react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Note, NoteFilter, SidebarFeatures } from '../../shared/types'
import CloudSyncModal from './components/CloudSyncModal'
import Composer from './components/Composer'
import DiagramsScreen from './components/DiagramsScreen'
import KanbanScreen from './components/KanbanScreen'
import NoteCard from './components/NoteCard'
import NoteEditor from './components/NoteEditor'
import SettingsScreen from './components/SettingsScreen'
import Sidebar from './components/Sidebar'
import { IconSearch } from './components/Icons'
import { useNotes } from './hooks/useNotes'
import { useTheme } from './hooks/useTheme'

const TITLES: Record<NoteFilter['view'], string> = {
  notes: 'Notes',
  archive: 'Archive',
  trash: 'Trash',
  label: 'Label'
}

export default function App(): JSX.Element {
  const theme = useTheme()
  const [screen, setScreen] = useState<'notes' | 'diagrams' | 'kanban' | 'settings'>('notes')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [filter, setFilter] = useState<NoteFilter>({ view: 'notes' })
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<Note | null>(null)
  const [cloudSyncOpen, setCloudSyncOpen] = useState(false)
  const [features, setFeatures] = useState<SidebarFeatures>({
    notes: true,
    diagrams: true,
    kanban: true
  })
  const dragId = useRef<string | null>(null)

  const activeFilter = useMemo<NoteFilter>(() => ({ ...filter, query }), [filter, query])
  const { notes, labels, loading, refresh, refreshLabels, create, update, remove, emptyTrash } =
    useNotes(activeFilter)

  useEffect(() => window.openKeep.app.onDataImported(() => {
    refresh()
    refreshLabels()
  }), [refresh, refreshLabels])

  useEffect(() => window.openKeep.app.onOpenCloudSync(() => setCloudSyncOpen(true)), [])

  useEffect(() => {
    void window.openKeep.app.features().then(setFeatures)
    void window.openKeep.app.sidebarCollapsed().then(setSidebarCollapsed)
  }, [])

  const toggleSidebar = (): void => {
    setSidebarCollapsed((collapsed) => {
      const next = !collapsed
      void window.openKeep.app.setSidebarCollapsed(next)
      return next
    })
  }

  const changeFeatures = (next: SidebarFeatures): void => {
    setFeatures(next)
    void window.openKeep.app.setFeatures(next)
    if (
      (screen === 'notes' && !next.notes) ||
      (screen === 'diagrams' && !next.diagrams) ||
      (screen === 'kanban' && !next.kanban)
    ) {
      setScreen('settings')
    }
  }

  const pinned = notes.filter((n) => n.pinned)
  const others = notes.filter((n) => !n.pinned)

  const handleDrop = async (targetId: string): Promise<void> => {
    const sourceId = dragId.current
    dragId.current = null
    if (!sourceId || sourceId === targetId) return
    const ids = notes.map((n) => n.id)
    const from = ids.indexOf(sourceId)
    const to = ids.indexOf(targetId)
    if (from < 0 || to < 0) return
    ids.splice(to, 0, ...ids.splice(from, 1))
    await window.openKeep.notes.reorder(ids)
    await refresh()
  }

  const createLabel = async (name: string): Promise<void> => {
    await window.openKeep.labels.create(name)
    await refreshLabels()
  }

  /** Drop a dragged card on a sidebar label to group the note under it. */
  const groupIntoLabel = async (label: string): Promise<void> => {
    const noteId = dragId.current
    dragId.current = null
    const note = notes.find((n) => n.id === noteId)
    if (!note || note.labels.includes(label)) return
    await update(note.id, { labels: [...note.labels, label] })
  }

  const grid = (list: Note[]): JSX.Element => (
    <div className="masonry columns-1 sm:columns-2 lg:columns-3 2xl:columns-4">
      {list.map((note) => (
        <NoteCard
          key={note.id}
          note={note}
          theme={theme}
          labels={labels}
          draggable={!query && filter.view !== 'trash'}
          onDragStart={() => (dragId.current = note.id)}
          onDragOver={(e) => e.preventDefault()}
          onDrop={() => handleDrop(note.id)}
          onOpen={() => !note.trashed && setEditing(note)}
          onUpdate={(draft) => update(note.id, draft)}
          onDelete={() => remove(note.id)}
        />
      ))}
    </div>
  )

  return (
    <div className="flex h-full flex-col bg-white text-neutral-900 dark:bg-neutral-900 dark:text-neutral-100">
      <header className="drag-region flex h-14 shrink-0 items-center gap-4 border-b border-black/10 pl-24 pr-4 dark:border-white/10">
        <span className="text-lg font-medium tracking-tight">Open Power Keep</span>
        <label className="no-drag flex h-10 max-w-xl flex-1 items-center gap-2 rounded-lg bg-black/5 px-3 dark:bg-white/10">
          <IconSearch className="opacity-60" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search"
            className="w-full bg-transparent text-sm outline-none"
          />
        </label>
      </header>

      <div className="flex min-h-0 flex-1">
        <Sidebar
          screen={screen}
          features={features}
          filter={filter}
          labels={labels}
          collapsed={sidebarCollapsed}
          onToggleCollapsed={toggleSidebar}
          onFilter={(f) => {
            setScreen('notes')
            setFilter(f)
          }}
          onOpenDiagrams={() => setScreen('diagrams')}
          onOpenKanban={() => setScreen('kanban')}
          onOpenSettings={() => setScreen('settings')}
          onCreateLabel={createLabel}
          onDropOnLabel={groupIntoLabel}
        />

        <main className="min-w-0 flex-1 overflow-y-auto px-6 py-6">
          {screen === 'diagrams' && (
            <DiagramsScreen theme={theme} sidebarWidth={sidebarCollapsed ? 56 : 256} />
          )}

          {screen === 'kanban' && <KanbanScreen />}

          {screen === 'settings' && (
            <SettingsScreen
              features={features}
              onFeatures={changeFeatures}
              onOpenCloudSync={() => setCloudSyncOpen(true)}
            />
          )}

          {screen === 'notes' && filter.view === 'notes' && !query && (
            <Composer theme={theme} onCreate={create} />
          )}

          {screen === 'notes' && filter.view === 'trash' && notes.length > 0 && (
            <div className="mb-4 flex items-center justify-between rounded-lg bg-black/5 px-4 py-2 text-sm dark:bg-white/10">
              <span>Notes in trash are permanently deleted when emptied.</span>
              <button onClick={emptyTrash} className="font-medium text-red-600 dark:text-red-400">
                Empty trash
              </button>
            </div>
          )}

          {screen === 'notes' &&
            (loading ? null : notes.length === 0 ? (
              <p className="mt-24 text-center text-sm text-neutral-500">
                {query
                  ? 'No notes found.'
                  : `Nothing in ${TITLES[filter.view].toLowerCase()}.`}
              </p>
            ) : (
              <>
                {pinned.length > 0 && (
                  <>
                    <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-500">
                      Pinned
                    </h2>
                    {grid(pinned)}
                    {others.length > 0 && (
                      <h2 className="mb-2 mt-6 text-xs font-semibold uppercase tracking-wide text-neutral-500">
                        Others
                      </h2>
                    )}
                  </>
                )}
                {others.length > 0 && grid(others)}
              </>
            ))}
        </main>
      </div>

      {cloudSyncOpen && <CloudSyncModal onClose={() => setCloudSyncOpen(false)} />}

      {editing && (
        <NoteEditor
          note={editing}
          theme={theme}
          onSave={(draft) => update(editing.id, draft)}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}
