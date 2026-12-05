import { useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ChecklistEditor, type DraftItem } from '@/components/ChecklistEditor'
import { KeepInput } from '@/components/KeepInput'
import { ColorPicker } from '@/components/ColorPicker'
import { IconArchive, IconClose, IconList, IconPalette, IconPin, IconTrash } from '@/components/Icons'
import { IconButton } from '@/components/IconButton'
import type { Note, NoteDraft, NoteType } from '@/shared/types'
import { useAppStore } from '@/stores/useAppStore'
import { borderValue, colorValue } from '@/theme/colors'

type Props = {
  note?: Note
  onSave: (draft: NoteDraft) => void
  onClose: () => void
}

export function NoteForm({ note, onSave, onClose }: Props) {
  const theme = useAppStore((s) => s.resolved)
  const chrome = useAppStore((s) => s.chrome)
  const insets = useSafeAreaInsets()
  const [title, setTitle] = useState(note?.title ?? '')
  const [body, setBody] = useState(note?.body ?? '')
  const [type, setType] = useState<NoteType>(note?.type ?? 'text')
  const [color, setColor] = useState(note?.color ?? 'default')
  const [pinned, setPinned] = useState(note?.pinned ?? false)
  const [labels, setLabels] = useState<string[]>(note?.labels ?? [])
  const [labelInput, setLabelInput] = useState('')
  const [palette, setPalette] = useState(false)
  const [items, setItems] = useState<DraftItem[]>(
    note?.items && note.items.length > 0
      ? note.items.map((i) => ({ id: i.id, text: i.text, checked: i.checked, position: i.position }))
      : [{ text: '', checked: false, position: 0 }]
  )

  const commit = (): void => {
    const cleanItems = items.filter((i) => i.text.trim())
    const hasContent = title.trim() || body.trim() || cleanItems.length > 0
    if (!note && !hasContent) {
      onClose()
      return
    }
    onSave({
      title: title.trim(),
      body: type === 'list' ? '' : body,
      type,
      color,
      pinned,
      labels,
      items: type === 'list' ? cleanItems.map((i, p) => ({ ...i, position: p })) : []
    })
    onClose()
  }

  const addLabel = (): void => {
    const clean = labelInput.trim()
    if (clean && !labels.includes(clean)) setLabels([...labels, clean])
    setLabelInput('')
  }

  return (
    <View style={{ flex: 1, backgroundColor: chrome.overlay, paddingTop: insets.top + 12 }}>
      <View
        style={{
          flex: 1,
          marginHorizontal: 12,
          marginBottom: insets.bottom + 12,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: borderValue(color, theme),
          backgroundColor: colorValue(color, theme),
          overflow: 'hidden'
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', padding: 16, paddingBottom: 8 }}>
          <KeepInput
            value={title}
            onChangeText={setTitle}
            placeholder="Title"
            placeholderTextColor={chrome.muted}
            style={{ flex: 1, fontSize: 18, fontWeight: '600', color: chrome.fg, paddingVertical: 4 }}
          />
          <IconButton onPress={() => setPinned((v) => !v)}>
            <IconPin size={20} color={pinned ? chrome.pin : chrome.fg} />
          </IconButton>
          <IconButton onPress={commit}>
            <IconClose size={20} color={chrome.fg} />
          </IconButton>
        </View>

        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 16 }}>
          {type === 'list' ? (
            <ChecklistEditor items={items} onChange={setItems} />
          ) : (
            <KeepInput
              value={body}
              onChangeText={setBody}
              placeholder="Note…"
              placeholderTextColor={chrome.muted}
              multiline
              textAlignVertical="top"
              autoFocus={!note}
              style={{ minHeight: 160, fontSize: 15, color: chrome.fg, lineHeight: 22 }}
            />
          )}

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12, alignItems: 'center' }}>
            {labels.map((label) => (
              <View
                key={label}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                  backgroundColor: chrome.labelScrim,
                  borderRadius: 999,
                  paddingHorizontal: 8,
                  paddingVertical: 3
                }}
              >
                <Text style={{ fontSize: 12, color: chrome.fg }}>{label}</Text>
                <Pressable onPress={() => setLabels(labels.filter((l) => l !== label))}>
                  <IconClose size={12} color={chrome.fg} />
                </Pressable>
              </View>
            ))}
            <KeepInput
              value={labelInput}
              onChangeText={setLabelInput}
              onSubmitEditing={addLabel}
              placeholder="+ label"
              placeholderTextColor={chrome.muted}
              style={{ minWidth: 80, fontSize: 12, color: chrome.fg, paddingVertical: 4 }}
            />
          </View>
        </ScrollView>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2, padding: 12 }}>
          <IconButton onPress={() => setType(type === 'list' ? 'text' : 'list')}>
            <IconList size={20} color={type === 'list' ? chrome.listAccent : chrome.fg} />
          </IconButton>
          <IconButton onPress={() => setPalette((v) => !v)}>
            <IconPalette size={20} color={chrome.fg} />
          </IconButton>
          {note ? (
            <>
              <IconButton
                onPress={() => {
                  onSave({ archived: !note.archived })
                  onClose()
                }}
              >
                <IconArchive size={20} color={chrome.fg} />
              </IconButton>
              <IconButton
                onPress={() => {
                  onSave({ trashed: true })
                  onClose()
                }}
              >
                <IconTrash size={20} color={chrome.fg} />
              </IconButton>
            </>
          ) : null}
          <View style={{ flex: 1 }} />
          {note ? (
            <Text style={{ fontSize: 11, color: chrome.muted, marginRight: 8 }}>
              Edited {new Date(note.updatedAt).toLocaleString()}
            </Text>
          ) : null}
          <Pressable onPress={commit} style={{ paddingHorizontal: 12, paddingVertical: 8 }}>
            <Text style={{ fontSize: 14, fontWeight: '600', color: chrome.fg }}>Close</Text>
          </Pressable>
        </View>

        {palette ? (
          <View style={{ position: 'absolute', left: 48, bottom: 56, zIndex: 20 }}>
            <ColorPicker
              value={color}
              onChange={(id) => {
                setColor(id)
                setPalette(false)
              }}
            />
          </View>
        ) : null}
      </View>
    </View>
  )
}
