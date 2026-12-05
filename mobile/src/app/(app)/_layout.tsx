import { Drawer } from 'expo-router/drawer'
import { AppDrawer } from '@/components/AppDrawer'
import { useAppStore } from '@/stores/useAppStore'

export default function AppLayout() {
  const chrome = useAppStore((s) => s.chrome)

  return (
    <Drawer
      drawerContent={(props) => <AppDrawer {...props} />}
      screenOptions={{
        headerShown: false,
        drawerType: 'front',
        overlayColor: chrome.overlay,
        drawerStyle: { width: 280, backgroundColor: chrome.shell }
      }}
    >
      <Drawer.Screen name="index" options={{ drawerItemStyle: { display: 'none' } }} />
      <Drawer.Screen name="diagrams" options={{ drawerItemStyle: { display: 'none' } }} />
      <Drawer.Screen name="kanban" options={{ drawerItemStyle: { display: 'none' } }} />
      <Drawer.Screen name="archive" options={{ drawerItemStyle: { display: 'none' } }} />
      <Drawer.Screen name="trash" options={{ drawerItemStyle: { display: 'none' } }} />
      <Drawer.Screen name="settings" options={{ drawerItemStyle: { display: 'none' } }} />
      <Drawer.Screen name="label/[name]" options={{ drawerItemStyle: { display: 'none' } }} />
    </Drawer>
  )
}
