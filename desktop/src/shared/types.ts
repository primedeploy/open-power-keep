export type NoteType = 'text' | 'list'

export interface NoteItem {
  id: string
  noteId: string
  text: string
  checked: boolean
  position: number
}

export interface Note {
  id: string
  type: NoteType
  title: string
  body: string
  color: string
  pinned: boolean
  archived: boolean
  trashed: boolean
  createdAt: number
  updatedAt: number
  position: number
  labels: string[]
  items: NoteItem[]
}

export interface Label {
  id: string
  name: string
}

export type NoteFilter = {
  view: 'notes' | 'archive' | 'trash' | 'label'
  label?: string
  query?: string
}

export type NoteDraft = Partial<
  Pick<
    Note,
    'type' | 'title' | 'body' | 'color' | 'pinned' | 'archived' | 'trashed' | 'position' | 'labels'
  >
> & { items?: Array<Pick<NoteItem, 'text' | 'checked' | 'position'> & { id?: string }> }

export const NOTE_COLORS = [
  { id: 'default', light: '#ffffff', dark: '#202124' },
  { id: 'coral', light: '#faafa8', dark: '#77172e' },
  { id: 'peach', light: '#f39f76', dark: '#692b17' },
  { id: 'sand', light: '#fff8b8', dark: '#7c4a03' },
  { id: 'mint', light: '#e2f6d3', dark: '#264d3b' },
  { id: 'sage', light: '#b4ddd3', dark: '#0c625d' },
  { id: 'fog', light: '#d4e4ed', dark: '#256377' },
  { id: 'storm', light: '#aeccdc', dark: '#284255' },
  { id: 'dusk', light: '#d3bfdb', dark: '#472e5b' },
  { id: 'blossom', light: '#f6e2dd', dark: '#6c394f' },
  { id: 'clay', light: '#e9e3d4', dark: '#4b443a' },
  { id: 'chalk', light: '#efeff1', dark: '#3c3f43' }
] as const

export type NoteColorId = (typeof NOTE_COLORS)[number]['id']

export type DiagramKind = 'flow' | 'er' | 'mindmap'

export interface Diagram {
  id: string
  kind: DiagramKind
  title: string
  data: string
  createdAt: number
  updatedAt: number
}

export type DiagramDraft = Partial<Pick<Diagram, 'kind' | 'title' | 'data'>>

export type KanbanColumn = 'todo' | 'doing' | 'freeze' | 'done'

export interface KanbanCard {
  id: string
  title: string
  column: KanbanColumn
  position: number
  createdAt: number
  updatedAt: number
}

export type KanbanCardDraft = Partial<Pick<KanbanCard, 'title' | 'column' | 'position'>>

export type ThemeMode = 'light' | 'dark' | 'system'

export interface SidebarFeatures {
  notes: boolean
  diagrams: boolean
  kanban: boolean
}

export interface CloudSyncConfig {
  accountId: string
  bucket: string
  accessKeyId: string
  secretAccessKey: string
}

/** JSON snapshot stored as one R2 object and in the local database. */
export interface BackupSnapshot {
  notes: Note[]
  labels: Label[]
  diagrams: Diagram[]
  kanbanCards: KanbanCard[]
  exportedAt: number
}

export interface CloudSyncStatus {
  configured: boolean
  syncing: boolean
  lastSyncAt: number | null
  lastError: string | null
}

/** Selected text held in R2 until pasted or until this window closes. */
export const CLIP_TTL_MS = 10 * 60 * 1000

export interface SharedClip {
  text: string
  copiedAt: number
}
