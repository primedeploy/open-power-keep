import { useEffect, useRef, useState } from 'react'
import { AppState, Pressable, StyleSheet, View } from 'react-native'
import { usePathname } from 'expo-router'
import * as Clipboard from 'expo-clipboard'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { IconCopy, IconPaste } from '@/components/Icons'
import { getConfig, readClip, takeClip, writeClip } from '@/lib/r2'
import { CLIP_TTL_MS, type SharedClip } from '@/shared/types'
import { useAppStore } from '@/stores/useAppStore'
import { useR2Store } from '@/stores/useR2Store'
import { useSelectionStore } from '@/stores/useSelectionStore'

const FAB_RIGHT = 20
const FAB_BOTTOM = 24
const COMPOSE_FAB_SIZE = 56
const FAB_GAP = 12

export function ClipBar() {
  const chrome = useAppStore((s) => s.chrome)
  const insets = useSafeAreaInsets()
  const pathname = usePathname()
  const [clip, setClip] = useState<SharedClip | null>(null)
  const selected = useSelectionStore((s) => s.text)
  const pendingCopy = useRef('')
  const canCopy = selected.trim().length > 0

  const refreshClip = (): void => {
    void (async () => {
      const config = await getConfig()
      void useR2Store.getState().refresh()
      if (!config) return
      try {
        setClip(await readClip())
      } catch {
        // Keep the last clip when R2 is unreachable.
      }
    })()
  }

  useEffect(() => {
    refreshClip()
    const id = setInterval(refreshClip, 15_000)
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshClip()
    })
    return () => {
      clearInterval(id)
      sub.remove()
    }
  }, [])

  useEffect(() => {
    refreshClip()
  }, [pathname])

  useEffect(() => {
    if (!clip) return
    const left = Math.max(0, clip.copiedAt + CLIP_TTL_MS - Date.now())
    const id = setTimeout(() => setClip(null), left)
    return () => clearTimeout(id)
  }, [clip])

  const canPaste = clip !== null
  const besideCompose = pathname === '/'
  if (pathname === '/settings') return null

  const copySelection = async (): Promise<void> => {
    const text = (pendingCopy.current || useSelectionStore.getState().text).trim()
    pendingCopy.current = ''
    if (!text) return
    await Clipboard.setStringAsync(text)
    const config = await getConfig()
    if (!config) {
      setClip({ text, copiedAt: Date.now() })
      return
    }
    try {
      setClip(await writeClip(text))
    } catch {
      // Keep the previous clip when R2 rejects the upload.
    }
  }

  const pasteClip = async (): Promise<void> => {
    if (!canPaste || !clip) return
    const config = await getConfig()
    if (!config) {
      const text = clip.text
      setClip(null)
      await Clipboard.setStringAsync(text)
      return
    }
    try {
      const taken = await takeClip()
      setClip(null)
      if (!taken) return
      await Clipboard.setStringAsync(taken.text)
    } catch {
      const next = await readClip().catch(() => null)
      setClip(next)
    }
  }

  return (
    <View pointerEvents="box-none" style={styles.layer}>
    <View
      style={{
        position: 'absolute',
        right: besideCompose ? FAB_RIGHT + COMPOSE_FAB_SIZE + FAB_GAP : FAB_RIGHT,
        bottom: FAB_BOTTOM + insets.bottom,
        zIndex: 99999,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
        padding: 6,
        borderRadius: 16,
        backgroundColor: chrome.picker,
        borderWidth: 1,
        borderColor: chrome.pickerBorder,
        shadowColor: '#000',
        shadowOpacity: 0.2,
        shadowRadius: 8,
        elevation: 99999
      }}
    >
      <Pressable
        accessibilityLabel="Copy"
        disabled={!canCopy}
        onPressIn={() => {
          pendingCopy.current = useSelectionStore.getState().text
        }}
        onPress={() => void copySelection()}
        style={{
          width: 44,
          height: 44,
          borderRadius: 12,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: canCopy ? 1 : 0.4
        }}
      >
        <IconCopy color={canCopy ? chrome.fg : chrome.muted} />
      </Pressable>
      <Pressable
        accessibilityLabel="Paste"
        disabled={!canPaste}
        onPress={() => void pasteClip()}
        style={{
          width: 44,
          height: 44,
          borderRadius: 12,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: canPaste ? 1 : 0.4
        }}
      >
        <IconPaste color={canPaste ? chrome.fg : chrome.muted} />
      </Pressable>
    </View>
    </View>
  )
}

const styles = StyleSheet.create({
  layer: {
    ...StyleSheet.absoluteFill,
    zIndex: 99999,
    elevation: 99999
  }
})
