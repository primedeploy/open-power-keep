import { useState, type ReactNode } from 'react'
import { Linking, Pressable, ScrollView, Switch, Text, View } from 'react-native'
import { router } from 'expo-router'
import { CloudSyncForm } from '@/components/CloudSyncForm'
import { ScreenHeader } from '@/components/ScreenHeader'
import { IconCloud, IconCloudCheck, IconDownload, IconUpload } from '@/components/Icons'
import { exportBackup, importBackup } from '@/lib/backup'
import type { SidebarFeatures, ThemeMode } from '@/shared/types'
import { useAppStore } from '@/stores/useAppStore'
import { useR2Store } from '@/stores/useR2Store'

const FEATURES: { id: keyof SidebarFeatures; label: string }[] = [
  { id: 'notes', label: 'Notes' },
  { id: 'diagrams', label: 'Diagram' },
  { id: 'kanban', label: 'Kanban' }
]

const MODES: { id: ThemeMode; label: string }[] = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
  { id: 'system', label: 'System' }
]

const MIT = `MIT License

Copyright (c) 2026 Open Power Keep

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`

export default function SettingsScreen() {
  const chrome = useAppStore((s) => s.chrome)
  const mode = useAppStore((s) => s.mode)
  const setMode = useAppStore((s) => s.setMode)
  const features = useAppStore((s) => s.features)
  const setFeatures = useAppStore((s) => s.setFeatures)
  const r2Connected = useR2Store((s) => s.connected)
  const [page, setPage] = useState<'list' | 'theme' | 'features' | 'about' | 'backup'>('list')

  const row = (children: ReactNode, onPress?: () => void) => (
    <Pressable
      onPress={onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 16,
        paddingHorizontal: 16,
        paddingVertical: 12
      }}
    >
      {children}
    </Pressable>
  )

  const card = (children: ReactNode) => (
    <View style={{ borderRadius: 12, borderWidth: 1, borderColor: chrome.border, overflow: 'hidden' }}>
      {children}
    </View>
  )

  const hairline = <View style={{ height: 1, backgroundColor: chrome.border }} />

  return (
    <View style={{ flex: 1, backgroundColor: chrome.shell }}>
      <ScreenHeader
        title={
          page === 'list'
            ? 'Settings'
            : page === 'theme'
              ? 'Theme'
              : page === 'features'
                ? 'Features'
                : page === 'backup'
                  ? 'Backup'
                  : 'About'
        }
      />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 96, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
        {page === 'backup' ? (
          <CloudSyncForm onBack={() => setPage('list')} onSaved={() => router.back()} />
        ) : page === 'theme' ? (
          <>
            <Pressable onPress={() => setPage('list')} style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 14, color: chrome.muted }}>← Settings</Text>
            </Pressable>
            {card(
              MODES.map((item, index) => (
                <View key={item.id}>
                  {index > 0 ? hairline : null}
                  {row(
                    <>
                      <Text
                        style={{
                          fontSize: 14,
                          fontWeight: mode === item.id ? '600' : '500',
                          color: chrome.fg
                        }}
                      >
                        {item.label}
                      </Text>
                      <View
                        style={{
                          width: 16,
                          height: 16,
                          borderRadius: 8,
                          borderWidth: 1.5,
                          borderColor: mode === item.id ? chrome.pin : chrome.muted,
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        {mode === item.id ? (
                          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: chrome.pin }} />
                        ) : null}
                      </View>
                    </>,
                    () => setMode(item.id)
                  )}
                </View>
              ))
            )}
          </>
        ) : page === 'features' ? (
          <>
            <Pressable onPress={() => setPage('list')} style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 14, color: chrome.muted }}>← Settings</Text>
            </Pressable>
            {card(
              FEATURES.map((feature, index) => (
                <View key={feature.id}>
                  {index > 0 ? hairline : null}
                  {row(
                    <>
                      <Text style={{ fontSize: 14, fontWeight: '500', color: chrome.fg }}>{feature.label}</Text>
                      <Switch
                        value={features[feature.id]}
                        onValueChange={(value) => setFeatures({ ...features, [feature.id]: value })}
                        trackColor={{ false: chrome.hoverStrong, true: chrome.yellow }}
                        thumbColor="#ffffff"
                      />
                    </>
                  )}
                </View>
              ))
            )}
          </>
        ) : page === 'about' ? (
          <>
            <Pressable onPress={() => setPage('list')} style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 14, color: chrome.muted }}>← Settings</Text>
            </Pressable>
            <Text style={{ fontSize: 16, fontWeight: '500', color: chrome.fg, marginBottom: 4 }}>Open Power Keep</Text>
            <Text style={{ fontSize: 13, color: chrome.muted, marginBottom: 16 }}>Version 1.0.0</Text>
            <Text style={{ fontSize: 12, lineHeight: 18, color: chrome.fg }}>{MIT}</Text>
            <Pressable
              onPress={() => void Linking.openURL('https://github.com/primedeploy/open-power-keep')}
              style={{
                alignSelf: 'flex-start',
                marginTop: 16,
                borderRadius: 999,
                backgroundColor: chrome.yellow,
                paddingHorizontal: 16,
                paddingVertical: 8
              }}
            >
              <Text style={{ fontSize: 14, fontWeight: '600', color: '#171717' }}>Go to repo</Text>
            </Pressable>
          </>
        ) : (
          <>
            {card(
              <>
                {row(
                  <View>
                    <Text style={{ fontSize: 14, fontWeight: '500', color: chrome.fg }}>Theme</Text>
                    <Text style={{ fontSize: 12, color: chrome.muted }}>
                      {MODES.find((item) => item.id === mode)?.label ?? 'System'}
                    </Text>
                  </View>,
                  () => setPage('theme')
                )}
                {hairline}
                {row(
                  <View>
                    <Text style={{ fontSize: 14, fontWeight: '500', color: chrome.fg }}>Features</Text>
                    <Text style={{ fontSize: 12, color: chrome.muted }}>Notes, Diagram, and Kanban</Text>
                  </View>,
                  () => setPage('features')
                )}
                {hairline}
                {row(
                  <>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                      <IconCloud color={r2Connected ? chrome.synced : chrome.fg} />
                      <View>
                        <Text style={{ fontSize: 14, fontWeight: '500', color: chrome.fg }}>Backup</Text>
                        <Text style={{ fontSize: 12, color: chrome.muted }}>Cloudflare R2</Text>
                      </View>
                    </View>
                    {r2Connected ? <IconCloudCheck color={chrome.synced} /> : null}
                  </>,
                  () => setPage('backup')
                )}
                {hairline}
                {row(
                  <View>
                    <Text style={{ fontSize: 14, fontWeight: '500', color: chrome.fg }}>About</Text>
                    <Text style={{ fontSize: 12, color: chrome.muted }}>Version 1.0.0</Text>
                  </View>,
                  () => setPage('about')
                )}
              </>
            )}

            <View style={{ height: 16 }} />

            {card(
              <>
                {row(
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <IconDownload color={chrome.fg} />
                    <Text style={{ fontSize: 14, fontWeight: '500', color: chrome.fg }}>Export</Text>
                  </View>,
                  () => void exportBackup()
                )}
                {hairline}
                {row(
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <IconUpload color={chrome.fg} />
                    <Text style={{ fontSize: 14, fontWeight: '500', color: chrome.fg }}>Import</Text>
                  </View>,
                  () => void importBackup()
                )}
              </>
            )}
          </>
        )}
      </ScrollView>
    </View>
  )
}
