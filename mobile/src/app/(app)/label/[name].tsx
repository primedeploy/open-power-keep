import { useLocalSearchParams } from 'expo-router'
import { NotesFeed } from '@/components/NotesFeed'

export default function LabelScreen() {
  const { name } = useLocalSearchParams<{ name: string }>()
  const label = typeof name === 'string' ? decodeURIComponent(name) : ''
  return <NotesFeed filter={{ view: 'label', label }} title={label} />
}
