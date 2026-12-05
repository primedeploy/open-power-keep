import { useEffect } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { router } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { IconPlus } from '@/components/Icons'
import { NotesGrid } from '@/components/NotesGrid'
import { ScreenHeader } from '@/components/ScreenHeader'
import type { NoteFilter } from '@/shared/types'
import { useAppStore } from '@/stores/useAppStore'
import { useNotesStore } from '@/stores/useNotesStore'

const TITLES: Record<NoteFilter['view'], string> = {
  notes: 'Notes',
  archive: 'Archive',
  trash: 'Trash',
  label: 'Label'
}

type Props = {
  filter: NoteFilter
  title?: string
  fab?: boolean
}

export function NotesFeed({ filter, title, fab = false }: Props) {
  const chrome = useAppStore((s) => s.chrome)
  const insets = useSafeAreaInsets()
  const notes = useNotesStore((s) => s.notes)
  const labels = useNotesStore((s) => s.labels)
  const loading = useNotesStore((s) => s.loading)
  const query = useNotesStore((s) => s.filter.query ?? '')
  const setFilter = useNotesStore((s) => s.setFilter)
  const setQuery = useNotesStore((s) => s.setQuery)
  const update = useNotesStore((s) => s.update)
  const remove = useNotesStore((s) => s.remove)
  const emptyTrash = useNotesStore((s) => s.emptyTrash)
  const view = filter.view
  const label = filter.label

  useEffect(() => {
    setFilter({ view, label })
  }, [view, label, setFilter])

  const heading = title ?? (filter.view === 'label' ? (filter.label ?? 'Label') : TITLES[filter.view])
  const pinned = notes.filter((n) => n.pinned)
  const others = notes.filter((n) => !n.pinned)

  return (
    <View style={{ flex: 1, backgroundColor: chrome.shell }}>
      <ScreenHeader title={heading} query={query} onQuery={setQuery} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 96 + insets.bottom }}>
        {filter.view === 'trash' && notes.length > 0 ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: chrome.hover,
              borderRadius: 10,
              paddingHorizontal: 16,
              paddingVertical: 10,
              marginBottom: 16
            }}
          >
            <Text style={{ flex: 1, fontSize: 13, color: chrome.fg, marginRight: 12 }}>
              Notes in trash are permanently deleted when emptied.
            </Text>
            <Pressable onPress={emptyTrash}>
              <Text style={{ fontSize: 13, fontWeight: '600', color: chrome.danger }}>Empty trash</Text>
            </Pressable>
          </View>
        ) : null}

        {loading ? null : notes.length === 0 ? (
          <Text style={{ marginTop: 96, textAlign: 'center', fontSize: 14, color: chrome.muted }}>
            {query ? 'No notes found.' : `Nothing in ${heading.toLowerCase()}.`}
          </Text>
        ) : (
          <>
            {pinned.length > 0 ? (
              <>
                <Text
                  style={{
                    marginBottom: 8,
                    fontSize: 11,
                    fontWeight: '700',
                    letterSpacing: 0.6,
                    textTransform: 'uppercase',
                    color: chrome.muted
                  }}
                >
                  Pinned
                </Text>
                <NotesGrid
                  notes={pinned}
                  labels={labels}
                  onOpen={(note) => router.push(`/note/${note.id}`)}
                  onUpdate={update}
                  onDelete={remove}
                />
                {others.length > 0 ? (
                  <Text
                    style={{
                      marginBottom: 8,
                      marginTop: 16,
                      fontSize: 11,
                      fontWeight: '700',
                      letterSpacing: 0.6,
                      textTransform: 'uppercase',
                      color: chrome.muted
                    }}
                  >
                    Others
                  </Text>
                ) : null}
              </>
            ) : null}
            {others.length > 0 ? (
              <NotesGrid
                notes={others}
                labels={labels}
                onOpen={(note) => router.push(`/note/${note.id}`)}
                onUpdate={update}
                onDelete={remove}
              />
            ) : null}
          </>
        )}
      </ScrollView>

      {fab ? (
        <Pressable
          onPress={() => router.push('/compose')}
          style={{
            position: 'absolute',
            right: 20,
            bottom: 24 + insets.bottom,
            width: 56,
            height: 56,
            borderRadius: 16,
            backgroundColor: chrome.yellow,
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: '#000',
            shadowOpacity: 0.2,
            shadowRadius: 8,
            elevation: 4
          }}
        >
          <IconPlus size={24} color="#171717" />
        </Pressable>
      ) : null}
    </View>
  )
}
