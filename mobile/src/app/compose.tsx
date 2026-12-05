import { router } from 'expo-router'
import { NoteForm } from '@/components/NoteForm'
import { useNotesStore } from '@/stores/useNotesStore'

export default function ComposeScreen() {
  const create = useNotesStore((s) => s.create)
  return <NoteForm onSave={(draft) => create(draft)} onClose={() => router.back()} />
}
