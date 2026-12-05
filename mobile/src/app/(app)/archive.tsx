import { NotesFeed } from '@/components/NotesFeed'

export default function ArchiveScreen() {
  return <NotesFeed filter={{ view: 'archive' }} />
}
