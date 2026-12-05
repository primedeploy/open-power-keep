import { Text, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { NoteForm } from '@/components/NoteForm'
import { getNote } from '@/db/notes'
import { useAppStore } from '@/stores/useAppStore'
import { useNotesStore } from '@/stores/useNotesStore'

export default function NoteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const chrome = useAppStore((s) => s.chrome)
  const update = useNotesStore((s) => s.update)
  const note = typeof id === 'string' ? getNote(id) : null

  if (!note) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: chrome.shell }}>
        <Text style={{ color: chrome.muted }}>Note not found.</Text>
      </View>
    )
  }

  return <NoteForm note={note} onSave={(draft) => update(note.id, draft)} onClose={() => router.back()} />
}
