import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { router, useLocalSearchParams } from 'expo-router'
import { DiagramBoard } from '@/components/DiagramBoard'
import { IconClose } from '@/components/Icons'
import { KeepInput } from '@/components/KeepInput'
import { IconButton } from '@/components/IconButton'
import { getDiagram } from '@/db/diagrams'
import { useAppStore } from '@/stores/useAppStore'
import { useDiagramsStore } from '@/stores/useDiagramsStore'

export default function DiagramScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const chrome = useAppStore((s) => s.chrome)
  const insets = useSafeAreaInsets()
  const update = useDiagramsStore((s) => s.update)
  const diagram = typeof id === 'string' ? getDiagram(id) : null
  const [title, setTitle] = useState(diagram?.title ?? '')

  if (!diagram) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: chrome.shell }}>
        <Text style={{ color: chrome.muted }}>Diagram not found.</Text>
      </View>
    )
  }

  const close = (): void => {
    if (title.trim() !== diagram.title) update(diagram.id, { title: title.trim() || diagram.title })
    router.back()
  }

  return (
    <View style={{ flex: 1, backgroundColor: chrome.shell, paddingTop: insets.top }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          paddingHorizontal: 8,
          minHeight: 56,
          borderBottomWidth: 1,
          borderBottomColor: chrome.border
        }}
      >
        <IconButton onPress={close}>
          <IconClose color={chrome.fg} />
        </IconButton>
        <KeepInput
          value={title}
          onChangeText={setTitle}
          style={{ flex: 1, fontSize: 17, fontWeight: '500', color: chrome.fg }}
        />
        <Pressable onPress={close} style={{ paddingHorizontal: 12, paddingVertical: 8 }}>
          <Text style={{ fontSize: 14, fontWeight: '600', color: chrome.fg }}>Close</Text>
        </Pressable>
      </View>
      <DiagramBoard
        kind={diagram.kind}
        data={diagram.data}
        onChange={(next) => update(diagram.id, { data: next })}
      />
    </View>
  )
}
