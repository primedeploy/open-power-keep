import { useEffect } from 'react'
import { Appearance } from 'react-native'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import * as SplashScreen from 'expo-splash-screen'
import * as SystemUI from 'expo-system-ui'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { ClipBar } from '@/components/ClipBar'
import { applyOtaUpdate } from '@/lib/updates'
import { useAppStore } from '@/stores/useAppStore'
import { useNotesStore } from '@/stores/useNotesStore'
import { useR2Store } from '@/stores/useR2Store'

SplashScreen.preventAutoHideAsync()

export default function RootLayout() {
  const hydrated = useAppStore((s) => s.hydrated)
  const hydrate = useAppStore((s) => s.hydrate)
  const setSystem = useAppStore((s) => s.setSystem)
  const resolved = useAppStore((s) => s.resolved)
  const chrome = useAppStore((s) => s.chrome)

  useEffect(() => {
    hydrate()
    void applyOtaUpdate()
  }, [hydrate])

  useEffect(() => {
    const sub = Appearance.addChangeListener(({ colorScheme }) => {
      setSystem(colorScheme === 'dark' ? 'dark' : 'light')
    })
    return () => sub.remove()
  }, [setSystem])

  useEffect(() => {
    if (!hydrated) return
    void SystemUI.setBackgroundColorAsync(chrome.window)
    useNotesStore.getState().refresh()
    void useR2Store.getState().refresh()
    SplashScreen.hide()
  }, [hydrated, chrome.window])

  if (!hydrated) return null

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: chrome.shell }}>
      <StatusBar style={resolved === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: chrome.shell }
        }}
      >
        <Stack.Screen name="(app)" />
        <Stack.Screen name="compose" options={{ presentation: 'modal' }} />
        <Stack.Screen name="note" options={{ presentation: 'modal' }} />
        <Stack.Screen name="diagram" options={{ presentation: 'modal' }} />
      </Stack>
      <ClipBar />
    </GestureHandlerRootView>
  )
}
