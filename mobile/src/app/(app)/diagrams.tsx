import { useEffect } from 'react'
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native'
import { router } from 'expo-router'
import { IconDatabase, IconDiagram, IconMindmap, IconPlus, IconTrash } from '@/components/Icons'
import { ScreenHeader } from '@/components/ScreenHeader'
import type { DiagramKind } from '@/shared/types'
import { useAppStore } from '@/stores/useAppStore'
import { useDiagramsStore } from '@/stores/useDiagramsStore'

export default function DiagramsScreen() {
  const chrome = useAppStore((s) => s.chrome)
  const { width } = useWindowDimensions()
  const diagrams = useDiagramsStore((s) => s.diagrams)
  const loading = useDiagramsStore((s) => s.loading)
  const refresh = useDiagramsStore((s) => s.refresh)
  const create = useDiagramsStore((s) => s.create)
  const remove = useDiagramsStore((s) => s.remove)
  const cols = width >= 740 ? 3 : 2

  useEffect(() => {
    refresh()
  }, [refresh])

  const openNew = (kind: DiagramKind): void => {
    const diagram = create(kind)
    router.push(`/diagram/${diagram.id}`)
  }

  return (
    <View style={{ flex: 1, backgroundColor: chrome.shell }}>
      <ScreenHeader title="Diagrams" />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 96 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
          <Pressable
            onPress={() => openNew('flow')}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              borderRadius: 999,
              backgroundColor: 'rgba(254, 240, 138, 0.9)',
              paddingHorizontal: 12,
              paddingVertical: 8
            }}
          >
            <IconPlus size={16} color="#171717" />
            <Text style={{ fontSize: 13, fontWeight: '600', color: '#171717' }}>Diagram</Text>
          </Pressable>
          <Pressable
            onPress={() => openNew('er')}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              borderRadius: 999,
              backgroundColor: '#e0f2fe',
              paddingHorizontal: 12,
              paddingVertical: 8
            }}
          >
            <IconPlus size={16} color="#075985" />
            <Text style={{ fontSize: 13, fontWeight: '600', color: '#075985' }}>Database</Text>
          </Pressable>
          <Pressable
            onPress={() => openNew('mindmap')}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              borderRadius: 999,
              backgroundColor: '#ffedd5',
              paddingHorizontal: 12,
              paddingVertical: 8
            }}
          >
            <IconPlus size={16} color="#9a3412" />
            <Text style={{ fontSize: 13, fontWeight: '600', color: '#9a3412' }}>Mind map</Text>
          </Pressable>
        </View>

        {loading ? null : diagrams.length === 0 ? (
          <Text style={{ marginTop: 96, textAlign: 'center', fontSize: 14, color: chrome.muted }}>
            No diagrams yet. Create the first one.
          </Text>
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            {diagrams.map((diagram) => (
              <Pressable
                key={diagram.id}
                onPress={() => router.push(`/diagram/${diagram.id}`)}
                style={{
                  width: (width - 32 - 12 * (cols - 1)) / cols,
                  height: 132,
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: chrome.border,
                  backgroundColor: chrome.card,
                  padding: 14,
                  justifyContent: 'space-between',
                  shadowColor: '#000',
                  shadowOpacity: 0.06,
                  shadowRadius: 8,
                  elevation: 2
                }}
              >
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor:
                      diagram.kind === 'er' ? '#e0f2fe' : diagram.kind === 'mindmap' ? '#ffedd5' : 'rgba(254, 240, 138, 0.9)'
                  }}
                >
                  {diagram.kind === 'er' ? (
                    <IconDatabase color="#075985" />
                  ) : diagram.kind === 'mindmap' ? (
                    <IconMindmap color="#9a3412" />
                  ) : (
                    <IconDiagram color="#171717" />
                  )}
                </View>
                <View>
                  <Text style={{ fontSize: 11, fontWeight: '600', color: chrome.muted, marginBottom: 2 }}>
                    {diagram.kind === 'er' ? 'Database' : diagram.kind === 'mindmap' ? 'Mind map' : 'Diagram'}
                  </Text>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: chrome.fg }} numberOfLines={2}>
                    {diagram.title}
                  </Text>
                </View>
                <Pressable
                  onPress={() => remove(diagram.id)}
                  hitSlop={8}
                  style={{ position: 'absolute', right: 8, top: 8 }}
                >
                  <IconTrash size={16} color={chrome.muted} />
                </Pressable>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  )
}
