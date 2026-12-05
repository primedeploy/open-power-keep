import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { IconArchive, IconPalette, IconPin, IconRestore, IconTag, IconTrash } from '@/components/Icons'
import { IconButton } from '@/components/IconButton'
import { ColorPicker } from '@/components/ColorPicker'
import { LabelPicker } from '@/components/LabelPicker'
import type { Label, Note } from '@/shared/types'
import { useAppStore } from '@/stores/useAppStore'
import { borderValue, colorValue } from '@/theme/colors'

type Props = {
  note: Note
  labels: Label[]
  onOpen: () => void
  onUpdate: (draft: Partial<Note>) => void
  onDelete: () => void
}

export function NoteCard({ note, labels, onOpen, onUpdate, onDelete }: Props) {
  const theme = useAppStore((s) => s.resolved)
  const chrome = useAppStore((s) => s.chrome)
  const [palette, setPalette] = useState(false)
  const [tagging, setTagging] = useState(false)
  const preview = note.items.slice(0, 8)

  return (
    <Pressable
      onPress={onOpen}
      style={{
        backgroundColor: colorValue(note.color, theme),
        borderColor: borderValue(note.color, theme),
        borderWidth: 1,
        borderRadius: 12,
        padding: 14,
        marginBottom: 12
      }}
    >
      {note.title ? (
        <Text style={{ fontWeight: '600', color: chrome.fg, marginBottom: 4, paddingRight: 24 }}>{note.title}</Text>
      ) : null}

      {note.type === 'list' ? (
        <View style={{ gap: 4 }}>
          {preview.map((item) => (
            <Pressable
              key={item.id}
              onPress={() =>
                onUpdate({
                  items: note.items.map((i) => (i.id === item.id ? { ...i, checked: !i.checked } : i))
                })
              }
              style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}
            >
              <View
                style={{
                  width: 14,
                  height: 14,
                  marginTop: 2,
                  borderRadius: 2,
                  borderWidth: 1.2,
                  borderColor: chrome.muted,
                  backgroundColor: item.checked ? chrome.fg : 'transparent'
                }}
              />
              <Text
                style={{
                  flex: 1,
                  fontSize: 13,
                  color: item.checked ? chrome.muted : chrome.fg,
                  textDecorationLine: item.checked ? 'line-through' : 'none'
                }}
              >
                {item.text}
              </Text>
            </Pressable>
          ))}
          {note.items.length > preview.length ? (
            <Text style={{ fontSize: 12, color: chrome.muted }}>+{note.items.length - preview.length} items</Text>
          ) : null}
        </View>
      ) : note.body ? (
        <Text style={{ fontSize: 13, color: chrome.fg, lineHeight: 18 }} numberOfLines={12}>
          {note.body}
        </Text>
      ) : null}

      {note.labels.length > 0 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 8 }}>
          {note.labels.map((label) => (
            <View
              key={label}
              style={{ backgroundColor: chrome.labelScrim, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 }}
            >
              <Text style={{ fontSize: 11, color: chrome.fg }}>{label}</Text>
            </View>
          ))}
        </View>
      ) : null}

      {!note.trashed ? (
        <View style={{ position: 'absolute', right: 6, top: 6 }}>
          <IconButton onPress={() => onUpdate({ pinned: !note.pinned })}>
            <IconPin size={18} color={note.pinned ? chrome.pin : chrome.muted} />
          </IconButton>
        </View>
      ) : null}

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: 8 }}>
        {note.trashed ? (
          <>
            <IconButton onPress={() => onUpdate({ trashed: false })}>
              <IconRestore size={18} color={chrome.fg} />
            </IconButton>
            <IconButton onPress={onDelete}>
              <IconTrash size={18} color={chrome.fg} />
            </IconButton>
          </>
        ) : (
          <>
            <IconButton
              onPress={() => {
                setTagging(false)
                setPalette((v) => !v)
              }}
            >
              <IconPalette size={18} color={chrome.fg} />
            </IconButton>
            <IconButton
              onPress={() => {
                setPalette(false)
                setTagging((v) => !v)
              }}
            >
              <IconTag size={18} color={chrome.fg} />
            </IconButton>
            <IconButton onPress={() => onUpdate({ archived: !note.archived })}>
              <IconArchive size={18} color={chrome.fg} />
            </IconButton>
            <IconButton onPress={() => onUpdate({ trashed: true })}>
              <IconTrash size={18} color={chrome.fg} />
            </IconButton>
          </>
        )}
      </View>

      {palette ? (
        <View style={{ marginTop: 8 }}>
          <ColorPicker
            value={note.color}
            onChange={(id) => {
              onUpdate({ color: id })
              setPalette(false)
            }}
          />
        </View>
      ) : null}

      {tagging ? (
        <View style={{ marginTop: 8 }}>
          <LabelPicker labels={labels} selected={note.labels} onChange={(next) => onUpdate({ labels: next })} />
        </View>
      ) : null}
    </Pressable>
  )
}
