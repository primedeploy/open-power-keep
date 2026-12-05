import { contextBridge, ipcRenderer } from 'electron'
import type {
  CloudSyncConfig,
  CloudSyncStatus,
  Diagram,
  DiagramDraft,
  KanbanCard,
  KanbanCardDraft,
  Label,
  Note,
  NoteDraft,
  NoteFilter,
  SharedClip,
  SidebarFeatures,
  ThemeMode
} from '../shared/types'

const api = {
  kanban: {
    list: (): Promise<KanbanCard[]> => ipcRenderer.invoke('kanban:list'),
    create: (draft: KanbanCardDraft): Promise<KanbanCard> =>
      ipcRenderer.invoke('kanban:create', draft),
    update: (id: string, draft: KanbanCardDraft): Promise<KanbanCard | null> =>
      ipcRenderer.invoke('kanban:update', id, draft),
    remove: (id: string): Promise<void> => ipcRenderer.invoke('kanban:delete', id)
  },
  diagrams: {
    list: (): Promise<Diagram[]> => ipcRenderer.invoke('diagrams:list'),
    get: (id: string): Promise<Diagram | null> => ipcRenderer.invoke('diagrams:get', id),
    create: (draft: DiagramDraft): Promise<Diagram> => ipcRenderer.invoke('diagrams:create', draft),
    update: (id: string, draft: DiagramDraft): Promise<Diagram | null> =>
      ipcRenderer.invoke('diagrams:update', id, draft),
    remove: (id: string): Promise<void> => ipcRenderer.invoke('diagrams:delete', id)
  },
  notes: {
    list: (filter: NoteFilter): Promise<Note[]> => ipcRenderer.invoke('notes:list', filter),
    get: (id: string): Promise<Note | null> => ipcRenderer.invoke('notes:get', id),
    create: (draft: NoteDraft): Promise<Note> => ipcRenderer.invoke('notes:create', draft),
    update: (id: string, draft: NoteDraft): Promise<Note | null> =>
      ipcRenderer.invoke('notes:update', id, draft),
    remove: (id: string): Promise<void> => ipcRenderer.invoke('notes:delete', id),
    emptyTrash: (): Promise<void> => ipcRenderer.invoke('notes:emptyTrash'),
    reorder: (ids: string[]): Promise<void> => ipcRenderer.invoke('notes:reorder', ids)
  },
  labels: {
    list: (): Promise<Label[]> => ipcRenderer.invoke('labels:list'),
    create: (name: string): Promise<Label[]> => ipcRenderer.invoke('labels:create', name),
    rename: (id: string, name: string): Promise<Label[]> =>
      ipcRenderer.invoke('labels:rename', id, name),
    remove: (id: string): Promise<Label[]> => ipcRenderer.invoke('labels:delete', id)
  },
  app: {
    theme: (): Promise<'light' | 'dark'> => ipcRenderer.invoke('app:theme'),
    themeMode: (): Promise<ThemeMode> => ipcRenderer.invoke('app:themeMode'),
    setThemeMode: (mode: ThemeMode): Promise<ThemeMode> => ipcRenderer.invoke('app:setThemeMode', mode),
    features: (): Promise<SidebarFeatures> => ipcRenderer.invoke('app:features'),
    setFeatures: (features: SidebarFeatures): Promise<SidebarFeatures> =>
      ipcRenderer.invoke('app:setFeatures', features),
    sidebarCollapsed: (): Promise<boolean> => ipcRenderer.invoke('app:sidebarCollapsed'),
    setSidebarCollapsed: (collapsed: boolean): Promise<boolean> =>
      ipcRenderer.invoke('app:setSidebarCollapsed', collapsed),
    onThemeChanged: (handler: (theme: 'light' | 'dark') => void): (() => void) => {
      const listener = (_e: unknown, theme: 'light' | 'dark'): void => handler(theme)
      ipcRenderer.on('app:theme-changed', listener)
      return () => ipcRenderer.removeListener('app:theme-changed', listener)
    },
    onDataImported: (handler: () => void): (() => void) => {
      const listener = (): void => handler()
      ipcRenderer.on('app:data-imported', listener)
      return () => ipcRenderer.removeListener('app:data-imported', listener)
    },
    onOpenCloudSync: (handler: () => void): (() => void) => {
      const listener = (): void => handler()
      ipcRenderer.on('app:open-cloud-sync', listener)
      return () => ipcRenderer.removeListener('app:open-cloud-sync', listener)
    }
  },
  backup: {
    export: (): Promise<void> => ipcRenderer.invoke('backup:export'),
    import: (): Promise<void> => ipcRenderer.invoke('backup:import')
  },
  clip: {
    read: (): Promise<SharedClip | null> => ipcRenderer.invoke('clip:read'),
    save: (text: string): Promise<SharedClip> => ipcRenderer.invoke('clip:save', text),
    writeClipboard: (text: string): Promise<void> => ipcRenderer.invoke('clip:writeClipboard', text),
    take: (): Promise<SharedClip | null> => ipcRenderer.invoke('clip:take'),
    onCopy: (handler: () => void): (() => void) => {
      const listener = (): void => handler()
      ipcRenderer.on('clip:copy', listener)
      return () => ipcRenderer.removeListener('clip:copy', listener)
    },
    onPaste: (handler: () => void): (() => void) => {
      const listener = (): void => handler()
      ipcRenderer.on('clip:paste', listener)
      return () => ipcRenderer.removeListener('clip:paste', listener)
    }
  },
  cloudSync: {
    status: (): Promise<CloudSyncStatus> => ipcRenderer.invoke('cloudSync:status'),
    getConfig: (): Promise<CloudSyncConfig> => ipcRenderer.invoke('cloudSync:getConfig'),
    setConfig: (config: CloudSyncConfig): Promise<CloudSyncStatus> =>
      ipcRenderer.invoke('cloudSync:setConfig', config),
    syncNow: (): Promise<CloudSyncStatus> => ipcRenderer.invoke('cloudSync:syncNow'),
    disconnect: (): Promise<CloudSyncStatus> => ipcRenderer.invoke('cloudSync:disconnect')
  }
}

contextBridge.exposeInMainWorld('openKeep', api)

export type OpenKeepApi = typeof api
