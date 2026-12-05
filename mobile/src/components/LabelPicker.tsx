import { useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { KeepInput } from '@/components/KeepInput'
import { useAppStore } from '@/stores/useAppStore'
import type { Label } from '@/shared/types'

type Props = {
  labels: Label[]
  selected: string[]
  onChange: (next: string[]) => void
}

export function LabelPicker({ labels, selected, onChange }: Props) {
  const chrome = useAppStore((s) => s.chrome)
  const [name, setName] = useState('')

  const toggle = (label: string): void =>
    onChange(selected.includes(label) ? selected.filter((l) => l !== label) : [...selected, label])

  const create = (): void => {
    const clean = name.trim()
    setName('')
    if (!clean || selected.includes(clean)) return
    onChange([...selected, clean])
  }

  const visible = labels.filter((l) => l.name.toLowerCase().includes(name.trim().toLowerCase()))

  return (
    <View
      style={{
        width: 224,
        maxHeight: 280,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: chrome.pickerBorder,
        backgroundColor: chrome.picker,
        padding: 8,
        shadowColor: '#000',
        shadowOpacity: 0.18,
        shadowRadius: 12,
        elevation: 6
      }}
    >
      <Text style={{ fontSize: 12, fontWeight: '600', color: chrome.muted, paddingHorizontal: 4, paddingBottom: 4 }}>
        Group into label
      </Text>
      <ScrollView style={{ maxHeight: 160 }}>
        {visible.map((label) => {
          const on = selected.includes(label.name)
          return (
            <Pressable
              key={label.id}
              onPress={() => toggle(label.name)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6, paddingHorizontal: 4 }}
            >
              <View
                style={{
                  width: 16,
                  height: 16,
                  borderRadius: 3,
                  borderWidth: 1.5,
                  borderColor: on ? '#9333ea' : chrome.muted,
                  backgroundColor: on ? '#9333ea' : 'transparent'
                }}
              />
              <Text style={{ flex: 1, fontSize: 14, color: chrome.fg }} numberOfLines={1}>
                {label.name}
              </Text>
            </Pressable>
          )
        })}
      </ScrollView>
      <KeepInput
        value={name}
        onChangeText={setName}
        onSubmitEditing={create}
        placeholder="New label"
        placeholderTextColor={chrome.muted}
        style={{
          marginTop: 4,
          borderTopWidth: 1,
          borderTopColor: chrome.border,
          paddingTop: 8,
          fontSize: 14,
          color: chrome.fg
        }}
      />
      {name.trim() && !labels.some((l) => l.name.toLowerCase() === name.trim().toLowerCase()) ? (
        <Pressable onPress={create} style={{ paddingVertical: 6, paddingHorizontal: 4 }}>
          <Text style={{ fontSize: 14, color: chrome.fg }}>{`Create "${name.trim()}"`}</Text>
        </Pressable>
      ) : null}
    </View>
  )
}
