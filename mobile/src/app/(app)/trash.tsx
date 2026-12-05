import { NotesFeed } from '@/components/NotesFeed'

export default function TrashScreen() {
  return <NotesFeed filter={{ view: 'trash' }} />
}
