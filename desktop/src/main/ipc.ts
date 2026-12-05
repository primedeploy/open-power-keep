import { readFile, writeFile } from 'node:fs/promises'
import { BrowserWindow, clipboard, dialog, ipcMain, nativeTheme } from 'electron'
import type {
  CloudSyncConfig,
  DiagramDraft,
  KanbanCardDraft,
  NoteDraft,
  NoteFilter,
  SidebarFeatures,
  ThemeMode
} from '../shared/types'
import * as store from './db'
import * as r2Sync from './r2Sync'

export async function exportJson(owner: BrowserWindow): Promise<void> {
  const target = await dialog.showSaveDialog(owner, {
    defaultPath: `open-power-keep-${new Date().toISOString().slice(0, 10)}.json`,
    filters: [{ name: 'JSON', extensions: ['json'] }]
  })
  if (target.canceled || !target.filePath) return
  await writeFile(target.filePath, JSON.stringify(store.exportAll(), null, 2), 'utf8')
}

export async function importJson(owner: BrowserWindow): Promise<void> {
  const target = await dialog.showOpenDialog(owner, {
    filters: [{ name: 'JSON', extensions: ['json'] }],
    properties: ['openFile']
  })
  if (target.canceled || !target.filePaths[0]) return
  const data = JSON.parse(await readFile(target.filePaths[0], 'utf8'))
  store.importAll(data)
  r2Sync.scheduleSync()
  owner.webContents.send('app:data-imported')
}

export function registerIpc(): void {
  ipcMain.handle('diagrams:list', () => store.listDiagrams())
  ipcMain.handle('diagrams:get', (_e, id: string) => store.getDiagram(id))
  ipcMain.handle('diagrams:create', (_e, draft: DiagramDraft) => {
    const result = store.createDiagram(draft)
    r2Sync.scheduleSync()
    return result
  })
  ipcMain.handle('diagrams:update', (_e, id: string, draft: DiagramDraft) => {
    const result = store.updateDiagram(id, draft)
    r2Sync.scheduleSync()
    return result
  })
  ipcMain.handle('diagrams:delete', (_e, id: string) => {
    const result = store.deleteDiagram(id)
    r2Sync.scheduleSync()
    return result
  })

  ipcMain.handle('notes:list', (_e, filter: NoteFilter) => store.listNotes(filter))
  ipcMain.handle('notes:get', (_e, id: string) => store.getNote(id))
  ipcMain.handle('notes:create', (_e, draft: NoteDraft) => {
    const result = store.createNote(draft)
    r2Sync.scheduleSync()
    return result
  })
  ipcMain.handle('notes:update', (_e, id: string, draft: NoteDraft) => {
    const result = store.updateNote(id, draft)
    r2Sync.scheduleSync()
    return result
  })
  ipcMain.handle('notes:delete', (_e, id: string) => {
    const result = store.deleteNote(id)
    r2Sync.scheduleSync()
    return result
  })
  ipcMain.handle('notes:emptyTrash', () => {
    const result = store.emptyTrash()
    r2Sync.scheduleSync()
    return result
  })
  ipcMain.handle('notes:reorder', (_e, ids: string[]) => {
    const result = store.reorderNotes(ids)
    r2Sync.scheduleSync()
    return result
  })

  ipcMain.handle('kanban:list', () => store.listKanbanCards())
  ipcMain.handle('kanban:create', (_e, draft: KanbanCardDraft) => {
    const result = store.createKanbanCard(draft)
    r2Sync.scheduleSync()
    return result
  })
  ipcMain.handle('kanban:update', (_e, id: string, draft: KanbanCardDraft) => {
    const result = store.updateKanbanCard(id, draft)
    r2Sync.scheduleSync()
    return result
  })
  ipcMain.handle('kanban:delete', (_e, id: string) => {
    const result = store.deleteKanbanCard(id)
    r2Sync.scheduleSync()
    return result
  })

  ipcMain.handle('labels:list', () => store.listLabels())
  ipcMain.handle('labels:create', (_e, name: string) => {
    const result = store.createLabel(name)
    r2Sync.scheduleSync()
    return result
  })
  ipcMain.handle('labels:rename', (_e, id: string, name: string) => {
    const result = store.renameLabel(id, name)
    r2Sync.scheduleSync()
    return result
  })
  ipcMain.handle('labels:delete', (_e, id: string) => {
    const result = store.deleteLabel(id)
    r2Sync.scheduleSync()
    return result
  })

  ipcMain.handle('app:theme', () => (nativeTheme.shouldUseDarkColors ? 'dark' : 'light'))
  ipcMain.handle('app:themeMode', () => readThemeMode())
  ipcMain.handle('app:setThemeMode', (_e, mode: ThemeMode) => applyThemeMode(mode))
  ipcMain.handle('app:features', () => readFeatures())
  ipcMain.handle('app:setFeatures', (_e, features: SidebarFeatures) => writeFeatures(features))
  ipcMain.handle('app:sidebarCollapsed', () => readSidebarCollapsed())
  ipcMain.handle('app:setSidebarCollapsed', (_e, collapsed: boolean) =>
    writeSidebarCollapsed(collapsed)
  )

  ipcMain.handle('cloudSync:status', () => r2Sync.getStatus())
  ipcMain.handle('cloudSync:getConfig', () => r2Sync.getStoredConfig())
  ipcMain.handle('cloudSync:setConfig', async (_e, config: CloudSyncConfig) => {
    try {
      r2Sync.setConfig(config)
    } catch (err) {
      return {
        ...r2Sync.getStatus(),
        configured: false,
        lastError: err instanceof Error ? err.message : String(err)
      }
    }
    return r2Sync.syncNow()
  })
  ipcMain.handle('cloudSync:syncNow', () => r2Sync.syncNow())
  ipcMain.handle('cloudSync:disconnect', () => {
    r2Sync.clearConfig()
    return r2Sync.getStatus()
  })

  ipcMain.handle('clip:read', () => r2Sync.readClip())
  ipcMain.handle('clip:save', (_e, text: string) => r2Sync.writeClip(text))
  ipcMain.handle('clip:writeClipboard', (_e, text: string) => clipboard.writeText(text))
  ipcMain.handle('clip:take', () => r2Sync.takeClip())

  ipcMain.handle('backup:export', (event) => {
    const owner = BrowserWindow.fromWebContents(event.sender)
    return owner ? exportJson(owner) : undefined
  })
  ipcMain.handle('backup:import', (event) => {
    const owner = BrowserWindow.fromWebContents(event.sender)
    return owner ? importJson(owner) : undefined
  })
}

const THEME_KEY = 'theme_mode'
const FEATURES_KEY = 'sidebar_features'
const SIDEBAR_COLLAPSED_KEY = 'sidebar_collapsed'

function readSidebarCollapsed(): boolean {
  return store.getSetting(SIDEBAR_COLLAPSED_KEY) === '1'
}

function writeSidebarCollapsed(collapsed: boolean): boolean {
  const next = collapsed === true
  store.setSetting(SIDEBAR_COLLAPSED_KEY, next ? '1' : '0')
  return next
}
const DEFAULT_FEATURES: SidebarFeatures = { notes: true, diagrams: true, kanban: true }

function readFeatures(): SidebarFeatures {
  const raw = store.getSetting(FEATURES_KEY)
  if (!raw) return DEFAULT_FEATURES
  try {
    const parsed = JSON.parse(raw) as Partial<SidebarFeatures>
    return {
      notes: parsed.notes !== false,
      diagrams: parsed.diagrams !== false,
      kanban: parsed.kanban !== false
    }
  } catch {
    return DEFAULT_FEATURES
  }
}

function writeFeatures(features: SidebarFeatures): SidebarFeatures {
  const next = {
    notes: features?.notes !== false,
    diagrams: features?.diagrams !== false,
    kanban: features?.kanban !== false
  }
  store.setSetting(FEATURES_KEY, JSON.stringify(next))
  return next
}

export function readThemeMode(): ThemeMode {
  const value = store.getSetting(THEME_KEY)
  return value === 'light' || value === 'dark' || value === 'system' ? value : 'system'
}

export function applySavedTheme(): void {
  nativeTheme.themeSource = readThemeMode()
}

function applyThemeMode(mode: ThemeMode): ThemeMode {
  const next = mode === 'light' || mode === 'dark' || mode === 'system' ? mode : 'system'
  store.setSetting(THEME_KEY, next)
  nativeTheme.themeSource = next
  const background = nativeTheme.shouldUseDarkColors ? '#202124' : '#ffffff'
  for (const win of BrowserWindow.getAllWindows()) win.setBackgroundColor(background)
  broadcastTheme()
  return next
}

export function broadcastTheme(): void {
  const theme = nativeTheme.shouldUseDarkColors ? 'dark' : 'light'
  for (const win of BrowserWindow.getAllWindows()) win.webContents.send('app:theme-changed', theme)
}
