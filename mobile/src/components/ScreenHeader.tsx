import { Pressable, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { DrawerToggleButton } from 'expo-router/drawer'
import { router } from 'expo-router'
import { IconCloudCheck } from '@/components/Icons'
import { SearchBar } from '@/components/SearchBar'
import { useAppStore } from '@/stores/useAppStore'
import { useR2Store } from '@/stores/useR2Store'

type Props = {
  title: string
  query?: string
  onQuery?: (value: string) => void
}

export function ScreenHeader({ title, query, onQuery }: Props) {
  const chrome = useAppStore((s) => s.chrome)
  const insets = useSafeAreaInsets()
  const r2Connected = useR2Store((s) => s.connected)
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        minHeight: 56,
        paddingTop: insets.top,
        paddingHorizontal: 8,
        borderBottomWidth: 1,
        borderBottomColor: chrome.border,
        backgroundColor: chrome.shell
      }}
    >
      <DrawerToggleButton tintColor={chrome.fg} />
      {onQuery ? (
        <>
          <Text style={{ fontSize: 17, fontWeight: '500', color: chrome.fg }}>{title}</Text>
          <SearchBar value={query ?? ''} onChange={onQuery} />
        </>
      ) : (
        <Text style={{ flex: 1, fontSize: 17, fontWeight: '500', color: chrome.fg }}>{title}</Text>
      )}
      {r2Connected ? (
        <Pressable
          accessibilityLabel="Synced with R2"
          hitSlop={8}
          onPress={() => router.push('/settings')}
          style={{ padding: 6 }}
        >
          <IconCloudCheck color={chrome.synced} />
        </Pressable>
      ) : null}
    </View>
  )
}
