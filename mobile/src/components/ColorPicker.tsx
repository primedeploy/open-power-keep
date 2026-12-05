import { Pressable, View } from 'react-native'
import { NOTE_COLORS } from '@/shared/types'
import { useAppStore } from '@/stores/useAppStore'
import { colorValue } from '@/theme/colors'

type Props = {
  value: string
  onChange: (id: string) => void
}

export function ColorPicker({ value, onChange }: Props) {
  const theme = useAppStore((s) => s.resolved)
  const chrome = useAppStore((s) => s.chrome)

  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 6,
        width: 196,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: chrome.pickerBorder,
        backgroundColor: chrome.picker,
        padding: 8,
        shadowColor: '#000',
        shadowOpacity: 0.15,
        shadowRadius: 12,
        elevation: 6
      }}
    >
      {NOTE_COLORS.map((color) => {
        const selected = value === color.id
        return (
          <Pressable
            key={color.id}
            onPress={() => onChange(color.id)}
            accessibilityLabel={color.id}
            style={{
              width: 28,
              height: 28,
              borderRadius: 14,
              backgroundColor: colorValue(color.id, theme),
              borderWidth: selected ? 2 : 1,
              borderColor: selected ? '#3b82f6' : chrome.pickerBorder,
              shadowColor: selected ? '#3b82f6' : 'transparent',
              shadowOpacity: selected ? 0.4 : 0,
              shadowRadius: 4
            }}
          />
        )
      })}
    </View>
  )
}
