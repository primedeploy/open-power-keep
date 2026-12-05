import { useState, type ReactNode } from 'react'
import { Pressable, Text, useWindowDimensions, View } from 'react-native'
import { DrawerContentScrollView, type DrawerContentComponentProps } from 'expo-router/drawer'
import { router, usePathname, type Href } from 'expo-router'
import { KeepInput } from '@/components/KeepInput'
import {
  IconArchive,
  IconBulb,
  IconDiagram,
  IconKanban,
  IconPlus,
  IconSettings,
  IconTag,
  IconTrash
} from '@/components/Icons'
import { useAppStore } from '@/stores/useAppStore'
import { useNotesStore } from '@/stores/useNotesStore'

type ItemProps = {
  active: boolean
  label: string
  icon: ReactNode
  onPress: () => void
}

function Item({ active, label, icon, onPress }: ItemProps) {
  const chrome = useAppStore((s) => s.chrome)
  return (
    <Pressable
      onPress={onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        borderTopRightRadius: 999,
        borderBottomRightRadius: 999,
        paddingVertical: 10,
        paddingHorizontal: 20,
        backgroundColor: active ? chrome.selectedBg : 'transparent'
      }}
    >
      {icon}
      <Text
        style={{
          flex: 1,
          fontSize: 14,
          fontWeight: active ? '600' : '400',
          color: active ? chrome.selectedFg : chrome.fg
        }}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Pressable>
  )
}

export function AppDrawer(props: DrawerContentComponentProps) {
  const chrome = useAppStore((s) => s.chrome)
  const { height } = useWindowDimensions()
  const features = useAppStore((s) => s.features)
  const labels = useNotesStore((s) => s.labels)
  const createLabel = useNotesStore((s) => s.createLabel)
  const pathname = usePathname()
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')

  const submit = (): void => {
    const clean = name.trim()
    if (clean) createLabel(clean)
    setName('')
    setCreating(false)
  }

  const close = (): void => props.navigation.closeDrawer()

  return (
    <View style={{ flex: 1, backgroundColor: chrome.shell, paddingTop: height * 0.15 }}>
    <DrawerContentScrollView
      {...props}
      style={{ backgroundColor: chrome.shell }}
      contentContainerStyle={{ paddingRight: 12, paddingBottom: 8 }}
    >
      {features.notes ? (
        <Item
          active={pathname === '/'}
          label="Notes"
          icon={<IconBulb color={pathname === '/' ? chrome.selectedFg : chrome.fg} />}
          onPress={() => {
            router.push('/')
            close()
          }}
        />
      ) : null}
      {features.diagrams ? (
        <Item
          active={pathname.startsWith('/diagrams')}
          label="Diagram"
          icon={<IconDiagram color={pathname.startsWith('/diagrams') ? chrome.selectedFg : chrome.fg} />}
          onPress={() => {
            router.push('/diagrams')
            close()
          }}
        />
      ) : null}
      {features.kanban ? (
        <Item
          active={pathname.startsWith('/kanban')}
          label="Kanban"
          icon={<IconKanban color={pathname.startsWith('/kanban') ? chrome.selectedFg : chrome.fg} />}
          onPress={() => {
            router.push('/kanban')
            close()
          }}
        />
      ) : null}

      <Text
        style={{
          marginTop: 16,
          paddingHorizontal: 20,
          fontSize: 11,
          fontWeight: '700',
          letterSpacing: 0.6,
          textTransform: 'uppercase',
          color: chrome.muted
        }}
      >
        Labels
      </Text>

      {labels.map((label) => {
        const href = `/label/${encodeURIComponent(label.name)}`
        const active = pathname === `/label/${label.name}` || pathname === href
        return (
          <Item
            key={label.id}
            active={active}
            label={label.name}
            icon={<IconTag color={active ? chrome.selectedFg : chrome.fg} />}
            onPress={() => {
              router.push(href as Href)
              close()
            }}
          />
        )
      })}

      {creating ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 8 }}>
          <IconTag color={chrome.muted} />
          <KeepInput
            autoFocus
            value={name}
            onChangeText={setName}
            onBlur={submit}
            onSubmitEditing={submit}
            placeholder="Label name"
            placeholderTextColor={chrome.muted}
            style={{
              flex: 1,
              borderBottomWidth: 1,
              borderBottomColor: chrome.border,
              color: chrome.fg,
              fontSize: 14,
              paddingVertical: 4
            }}
          />
        </View>
      ) : (
        <Item
          active={false}
          label="New label"
          icon={<IconPlus color={chrome.fg} />}
          onPress={() => setCreating(true)}
        />
      )}

      <View style={{ height: 1, backgroundColor: chrome.border, marginVertical: 8, marginLeft: 20 }} />

      <Item
        active={pathname === '/archive'}
        label="Archive"
        icon={<IconArchive color={pathname === '/archive' ? chrome.selectedFg : chrome.fg} />}
        onPress={() => {
          router.push('/archive')
          close()
        }}
      />
      <Item
        active={pathname === '/trash'}
        label="Trash"
        icon={<IconTrash color={pathname === '/trash' ? chrome.selectedFg : chrome.fg} />}
        onPress={() => {
          router.push('/trash')
          close()
        }}
      />
      <Item
        active={pathname === '/settings'}
        label="Settings"
        icon={<IconSettings color={pathname === '/settings' ? chrome.selectedFg : chrome.fg} />}
        onPress={() => {
          router.push('/settings')
          close()
        }}
      />
    </DrawerContentScrollView>
    </View>
  )
}
