import { BrowserWindow, Menu, shell, type MenuItemConstructorOptions } from 'electron'
import { exportJson, importJson } from './ipc'

const REPO_URL = 'https://github.com/primedeploy/open-power-keep'

export function buildMenu(): void {
  const isMac = process.platform === 'darwin'

  const withWindow = (fn: (owner: BrowserWindow) => void): void => {
    const owner = BrowserWindow.getFocusedWindow()
    if (owner) fn(owner)
  }

  const sendClip = (channel: 'clip:copy' | 'clip:paste'): void => {
    withWindow((owner) => owner.webContents.send(channel))
  }

  const template: MenuItemConstructorOptions[] = [
    ...(isMac
      ? [{ role: 'appMenu' } as MenuItemConstructorOptions]
      : []),
    {
      label: 'File',
      submenu: [
        {
          label: 'Export JSON…',
          accelerator: 'CmdOrCtrl+E',
          click: () => withWindow((owner) => void exportJson(owner))
        },
        {
          label: 'Import JSON…',
          accelerator: 'CmdOrCtrl+I',
          click: () => withWindow((owner) => void importJson(owner))
        },
        { type: 'separator' },
        {
          label: 'Sync…',
          click: () => withWindow((owner) => owner.webContents.send('app:open-cloud-sync'))
        },
        ...(isMac ? [] : [{ type: 'separator' } as MenuItemConstructorOptions, { role: 'quit' } as MenuItemConstructorOptions])
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        {
          label: 'Copy',
          accelerator: 'CmdOrCtrl+C',
          registerAccelerator: false,
          click: () => sendClip('clip:copy')
        },
        {
          label: 'Paste',
          accelerator: 'CmdOrCtrl+X',
          registerAccelerator: false,
          click: () => sendClip('clip:paste')
        },
        { role: 'paste' },
        { role: 'selectAll' },
        ...(isMac
          ? [
              { type: 'separator' } as MenuItemConstructorOptions,
              { role: 'startSpeaking' } as MenuItemConstructorOptions,
              { role: 'stopSpeaking' } as MenuItemConstructorOptions
            ]
          : [])
      ]
    },
    { role: 'viewMenu' },
    { role: 'windowMenu' },
    {
      label: 'About',
      submenu: [
        {
          label: 'Go to repository',
          click: () => void shell.openExternal(REPO_URL)
        }
      ]
    }
  ]

  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
}
