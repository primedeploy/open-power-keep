import * as DocumentPicker from 'expo-document-picker'
import * as FileSystem from 'expo-file-system/legacy'
import * as Sharing from 'expo-sharing'
import { exportAll, importAll } from '@/db/backup'
import { useDiagramsStore } from '@/stores/useDiagramsStore'
import { useKanbanStore } from '@/stores/useKanbanStore'
import { useNotesStore } from '@/stores/useNotesStore'
import type { BackupSnapshot } from '@/shared/types'

function refreshAll(): void {
  useNotesStore.getState().refresh()
  useKanbanStore.getState().refresh()
  useDiagramsStore.getState().refresh()
}

export async function exportBackup(): Promise<void> {
  const snapshot = exportAll()
  const path = `${FileSystem.cacheDirectory}open-power-keep.json`
  await FileSystem.writeAsStringAsync(path, JSON.stringify(snapshot, null, 2))
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(path, {
      mimeType: 'application/json',
      UTI: 'public.json',
      dialogTitle: 'Export Open Power Keep'
    })
  }
}

export async function importBackup(): Promise<void> {
  const result = await DocumentPicker.getDocumentAsync({
    type: 'application/json',
    copyToCacheDirectory: true
  })
  if (result.canceled || !result.assets[0]) return
  const raw = await FileSystem.readAsStringAsync(result.assets[0].uri)
  const data = JSON.parse(raw) as BackupSnapshot
  importAll(data)
  refreshAll()
}
