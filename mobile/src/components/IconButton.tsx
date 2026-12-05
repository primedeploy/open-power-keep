import type { ReactNode } from 'react'
import { Pressable, type StyleProp, type ViewStyle } from 'react-native'
import { useAppStore } from '@/stores/useAppStore'

type Props = {
  onPress?: () => void
  children: ReactNode
  style?: StyleProp<ViewStyle>
  hitSlop?: number
}

export function IconButton({ onPress, children, style, hitSlop = 8 }: Props) {
  const chrome = useAppStore((s) => s.chrome)
  return (
    <Pressable
      onPress={onPress}
      hitSlop={hitSlop}
      style={({ pressed }) => [
        {
          borderRadius: 999,
          padding: 6,
          backgroundColor: pressed ? chrome.hover : 'transparent'
        },
        style
      ]}
    >
      {children}
    </Pressable>
  )
}
