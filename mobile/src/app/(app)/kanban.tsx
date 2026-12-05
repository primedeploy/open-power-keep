import { useEffect, useState } from 'react'
import {
  ActionSheetIOS,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View
} from 'react-native'
import { IconPlus, IconTrash } from '@/components/Icons'
import { KeepInput } from '@/components/KeepInput'
import { ScreenHeader } from '@/components/ScreenHeader'
import { useStackAsRows } from '@/hooks/useStackAsRows'
import type { KanbanColumn } from '@/shared/types'
import { useAppStore } from '@/stores/useAppStore'
import { useKanbanStore } from '@/stores/useKanbanStore'

const COLUMNS: { id: KanbanColumn; label: string }[] = [
  { id: 'todo', label: 'To Do' },
  { id: 'doing', label: 'Doing' },
  { id: 'freeze', label: 'Frozen' },
  { id: 'done', label: 'Done' }
]

export default function KanbanScreen() {
  const chrome = useAppStore((s) => s.chrome)
  const { width } = useWindowDimensions()
  const cards = useKanbanStore((s) => s.cards)
  const loading = useKanbanStore((s) => s.loading)
  const refresh = useKanbanStore((s) => s.refresh)
  const create = useKanbanStore((s) => s.create)
  const remove = useKanbanStore((s) => s.remove)
  const move = useKanbanStore((s) => s.move)
  const [draft, setDraft] = useState<Record<string, string>>({})
  const stackAsRows = useStackAsRows()
  const wide = width >= 800

  useEffect(() => {
    refresh()
  }, [refresh])

  const cardsOf = (column: KanbanColumn) =>
    cards.filter((c) => c.column === column).sort((a, b) => a.position - b.position)

  const pickColumn = (id: string): void => {
    const options = [...COLUMNS.map((c) => c.label), 'Delete', 'Cancel']
    const destructive = options.length - 2
    const cancel = options.length - 1
    const apply = (index: number): void => {
      if (index === cancel || index < 0) return
      if (index === destructive) {
        remove(id)
        return
      }
      move(id, COLUMNS[index].id)
    }
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options, destructiveButtonIndex: destructive, cancelButtonIndex: cancel },
        apply
      )
      return
    }
    Alert.alert('Move card', undefined, [
      ...COLUMNS.map((column) => ({ text: column.label, onPress: () => move(id, column.id) })),
      { text: 'Delete', style: 'destructive', onPress: () => remove(id) },
      { text: 'Cancel', style: 'cancel' }
    ])
  }

  const columnView = (column: (typeof COLUMNS)[number]) => (
    <View
      key={column.id}
      style={{
        flex: wide ? 1 : undefined,
        width: stackAsRows ? '100%' : wide ? undefined : Math.min(320, width - 48),
        minHeight: stackAsRows ? undefined : 200,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: chrome.border,
        padding: 12,
        gap: 8
      }}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ fontSize: 14, fontWeight: '600', color: chrome.fg }}>{column.label}</Text>
        <Text style={{ fontSize: 12, color: chrome.muted }}>{cardsOf(column.id).length}</Text>
      </View>
      {cardsOf(column.id).map((card) => (
        <Pressable
          key={card.id}
          onPress={() => pickColumn(card.id)}
          style={{
            borderRadius: 10,
            borderWidth: 1,
            borderColor: chrome.border,
            backgroundColor: chrome.card,
            padding: 10,
            paddingRight: 28
          }}
        >
          <Text style={{ fontSize: 14, color: chrome.fg }}>{card.title}</Text>
          <Pressable
            onPress={() => remove(card.id)}
            hitSlop={8}
            style={{ position: 'absolute', right: 6, top: 6 }}
          >
            <IconTrash size={14} color={chrome.muted} />
          </Pressable>
        </Pressable>
      ))}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
        <KeepInput
          value={draft[column.id] ?? ''}
          onChangeText={(value) => setDraft((d) => ({ ...d, [column.id]: value }))}
          placeholder="New card"
          placeholderTextColor={chrome.muted}
          onSubmitEditing={() => {
            const title = (draft[column.id] ?? '').trim()
            if (!title) return
            create(column.id, title)
            setDraft((d) => ({ ...d, [column.id]: '' }))
          }}
          style={{
            flex: 1,
            borderBottomWidth: 1,
            borderBottomColor: chrome.border,
            color: chrome.fg,
            fontSize: 14,
            paddingVertical: 6
          }}
        />
        <Pressable
          onPress={() => {
            const title = (draft[column.id] ?? '').trim()
            if (!title) return
            create(column.id, title)
            setDraft((d) => ({ ...d, [column.id]: '' }))
          }}
        >
          <IconPlus size={16} color={chrome.muted} />
        </Pressable>
      </View>
    </View>
  )

  return (
    <View style={{ flex: 1, backgroundColor: chrome.shell }}>
      <ScreenHeader title="Kanban" />
      {loading ? null : (
        <ScrollView
          horizontal={!wide && !stackAsRows}
          contentContainerStyle={{
            padding: 16,
            paddingBottom: 96,
            gap: 16,
            flexDirection: stackAsRows ? 'column' : 'row',
            alignItems: stackAsRows ? 'stretch' : 'flex-start'
          }}
        >
          {COLUMNS.map(columnView)}
        </ScrollView>
      )}
    </View>
  )
}
