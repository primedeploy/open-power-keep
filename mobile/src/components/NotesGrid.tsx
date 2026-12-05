import { useMemo } from 'react'
import { useWindowDimensions, View } from 'react-native'
import { NoteCard } from '@/components/NoteCard'
import { useStackAsRows } from '@/hooks/useStackAsRows'
import type { Label, Note } from '@/shared/types'

type Props = {
  notes: Note[]
  labels: Label[]
  onOpen: (note: Note) => void
  onUpdate: (id: string, draft: Partial<Note>) => void
  onDelete: (id: string) => void
}

function columnCount(width: number, stackAsRows: boolean): number {
  if (stackAsRows) return 1
  if (width >= 1100) return 4
  if (width >= 740) return 3
  return 2
}

export function NotesGrid({ notes, labels, onOpen, onUpdate, onDelete }: Props) {
  const { width } = useWindowDimensions()
  const stackAsRows = useStackAsRows()
  const cols = columnCount(width, stackAsRows)
  const columns = useMemo(() => {
    const buckets: Note[][] = Array.from({ length: cols }, () => [])
    notes.forEach((note, index) => buckets[index % cols].push(note))
    return buckets
  }, [notes, cols])

  return (
    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
      {columns.map((column, index) => (
        <View key={index} style={{ flex: 1 }}>
          {column.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              labels={labels}
              onOpen={() => onOpen(note)}
              onUpdate={(draft) => onUpdate(note.id, draft)}
              onDelete={() => onDelete(note.id)}
            />
          ))}
        </View>
      ))}
    </View>
  )
}
