import { Pressable, Text, View } from 'react-native'
import { IconClose, IconPlus } from '@/components/Icons'
import { KeepInput } from '@/components/KeepInput'
import { useAppStore } from '@/stores/useAppStore'

export type DraftItem = { id?: string; text: string; checked: boolean; position: number }

type Props = {
  items: DraftItem[]
  onChange: (items: DraftItem[]) => void
}

export function ChecklistEditor({ items, onChange }: Props) {
  const chrome = useAppStore((s) => s.chrome)

  const patch = (index: number, next: Partial<DraftItem>): void =>
    onChange(items.map((item, i) => (i === index ? { ...item, ...next } : item)))

  const add = (): void =>
    onChange([...items, { text: '', checked: false, position: items.length }])

  const remove = (index: number): void =>
    onChange(items.filter((_, i) => i !== index).map((item, i) => ({ ...item, position: i })))

  return (
    <View style={{ gap: 4 }}>
      {items.map((item, index) => (
        <View key={item.id ?? index} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Pressable
            onPress={() => patch(index, { checked: !item.checked })}
            style={{
              width: 18,
              height: 18,
              borderRadius: 3,
              borderWidth: 1.5,
              borderColor: chrome.muted,
              backgroundColor: item.checked ? chrome.fg : 'transparent',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          />
          <KeepInput
            value={item.text}
            placeholder="Item"
            placeholderTextColor={chrome.muted}
            onChangeText={(text) => patch(index, { text })}
            onSubmitEditing={add}
            style={{
              flex: 1,
              fontSize: 14,
              color: item.checked ? chrome.muted : chrome.fg,
              textDecorationLine: item.checked ? 'line-through' : 'none',
              paddingVertical: 6
            }}
          />
          <Pressable onPress={() => remove(index)} hitSlop={8}>
            <IconClose size={16} color={chrome.muted} />
          </Pressable>
        </View>
      ))}
      <Pressable onPress={add} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6 }}>
        <IconPlus size={16} color={chrome.muted} />
        <Text style={{ fontSize: 14, color: chrome.muted }}>Add item</Text>
      </Pressable>
    </View>
  )
}
