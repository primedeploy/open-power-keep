import { View } from 'react-native'
import { IconSearch } from '@/components/Icons'
import { KeepInput } from '@/components/KeepInput'
import { useAppStore } from '@/stores/useAppStore'

type Props = {
  value: string
  onChange: (value: string) => void
}

export function SearchBar({ value, onChange }: Props) {
  const chrome = useAppStore((s) => s.chrome)
  return (
    <View
      style={{
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        height: 40,
        borderRadius: 10,
        backgroundColor: chrome.hover,
        paddingHorizontal: 12
      }}
    >
      <IconSearch size={18} color={chrome.muted} />
      <KeepInput
        value={value}
        onChangeText={onChange}
        placeholder="Search"
        placeholderTextColor={chrome.muted}
        autoCorrect={false}
        style={{ flex: 1, fontSize: 14, color: chrome.fg }}
      />
    </View>
  )
}
