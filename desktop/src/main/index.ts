import { join } from 'node:path'
import { app, BrowserWindow, nativeTheme, shell } from 'electron'
import { electronApp, is, optimizer } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { closeDatabase, openDatabase } from './db'
import * as r2Sync from './r2Sync'
import { applySavedTheme, broadcastTheme, registerIpc } from './ipc'
import { buildMenu } from './menu'

// Keeps userData at ~/Library/Application Support/Open Power Keep in dev and packaged builds.
app.setName('Open Power Keep')

let mainWindow: BrowserWindow | null = null

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 720,
    minHeight: 520,
    show: false,
    icon,
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 16, y: 18 },
    vibrancy: 'sidebar',
    visualEffectState: 'active',
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#202124' : '#ffffff',
    webPreferences: {
      preload: join(__dirname, '../preload/index.mjs'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: true,
      // Apple Silicon: keep compositing on the GPU, skip background throttling jank.
      backgroundThrottling: false
    }
  })

  mainWindow.on('ready-to-show', () => mainWindow?.show())

  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown' || input.isAutoRepeat) return
    if (!(input.meta || input.control) || input.alt || input.shift) return
    const key = input.key.toLowerCase()
    if (key !== 'c' && key !== 'x') return
    event.preventDefault()
    mainWindow?.webContents.send(key === 'c' ? 'clip:copy' : 'clip:paste')
  })

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  electronApp.setAppUserModelId('com.openkeep.app')
  // Packaged macOS builds use the .icns from electron-builder; this covers dev.
  if (process.platform === 'darwin') app.dock?.setIcon(icon)
  app.on('browser-window-created', (_, window) => optimizer.watchWindowShortcuts(window))

  openDatabase()
  applySavedTheme()
  registerIpc()
  buildMenu()
  nativeTheme.on('updated', broadcastTheme)
  createWindow()
  r2Sync.start()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('before-quit', closeDatabase)
