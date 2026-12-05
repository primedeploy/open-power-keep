import { useEffect, useState } from 'react'
import { Pressable, Text, TextInput, View } from 'react-native'
import { IconCloudCheck } from '@/components/Icons'
import { clearConfig, getConfig, getStoredConfig, setConfig } from '@/lib/r2'
import { useAppStore } from '@/stores/useAppStore'
import { useR2Store } from '@/stores/useR2Store'

type Props = {
  onBack: () => void
  onSaved: () => void
}

export function CloudSyncForm({ onBack, onSaved }: Props) {
  const chrome = useAppStore((s) => s.chrome)
  const [accountId, setAccountId] = useState('')
  const [bucket, setBucket] = useState('')
  const [accessKeyId, setAccessKeyId] = useState('')
  const [secretAccessKey, setSecretAccessKey] = useState('')
  const [configured, setConfigured] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    void (async () => {
      setConfigured((await getConfig()) !== null)
      const config = await getStoredConfig()
      setAccountId(config.accountId)
      setBucket(config.bucket)
      setAccessKeyId(config.accessKeyId)
      setSecretAccessKey(config.secretAccessKey)
    })()
  }, [])

  const field = (label: string, value: string, onChange: (v: string) => void, secure = false) => (
    <View style={{ marginBottom: 12 }}>
      <Text style={{ fontSize: 12, fontWeight: '500', color: chrome.muted, marginBottom: 4 }}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        secureTextEntry={secure}
        autoCapitalize="none"
        autoCorrect={false}
        placeholderTextColor={chrome.muted}
        style={{
          borderWidth: 1,
          borderColor: chrome.border,
          borderRadius: 10,
          paddingHorizontal: 12,
          paddingVertical: 10,
          fontSize: 14,
          color: chrome.fg
        }}
      />
    </View>
  )

  const save = async (): Promise<void> => {
    setSaving(true)
    setError(null)
    try {
      await setConfig({ accountId, bucket, accessKeyId, secretAccessKey })
      setConfigured(true)
      await useR2Store.getState().refresh()
      onSaved()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setSaving(false)
    }
  }

  const disconnect = async (): Promise<void> => {
    setSaving(true)
    await clearConfig()
    setAccountId('')
    setBucket('')
    setAccessKeyId('')
    setSecretAccessKey('')
    setConfigured(false)
    setError(null)
    await useR2Store.getState().refresh()
    setSaving(false)
  }

  return (
    <>
      <Pressable onPress={onBack} style={{ marginBottom: 16 }}>
        <Text style={{ fontSize: 14, color: chrome.muted }}>← Settings</Text>
      </Pressable>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 }}>
        <Text style={{ fontSize: 18, fontWeight: '500', color: chrome.fg }}>Sync with Cloudflare R2</Text>
        {configured ? <IconCloudCheck color={chrome.synced} /> : null}
      </View>
      {error || saving ? (
        <View style={{ backgroundColor: chrome.hover, borderRadius: 10, padding: 10, marginBottom: 12 }}>
          <Text style={{ fontSize: 12, color: error ? chrome.danger : chrome.fg }}>
            {saving ? 'Saving...' : `Error: ${error}`}
          </Text>
        </View>
      ) : null}
      {field('Account ID', accountId, setAccountId)}
      {field('R2 bucket', bucket, setBucket)}
      <Text style={{ fontSize: 12, color: chrome.muted, marginTop: -8, marginBottom: 12 }}>
        Clip uses open-power-keep-clip.json in this bucket, the same object as desktop.
      </Text>
      {field('Access Key ID', accessKeyId, setAccessKeyId)}
      {field('Secret Access Key', secretAccessKey, setSecretAccessKey, true)}
      <Text style={{ fontSize: 12, color: chrome.muted, marginBottom: 16 }}>
        From R2 → Manage API Tokens, with Object Read & Write. These are not a Cloudflare API token.
      </Text>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        {configured ? (
          <Pressable onPress={() => void disconnect()} disabled={saving}>
            <Text style={{ fontSize: 14, color: chrome.danger }}>Disconnect</Text>
          </Pressable>
        ) : (
          <View />
        )}
        <Pressable
          onPress={() => void save()}
          disabled={saving}
          style={{
            borderRadius: 999,
            backgroundColor: chrome.yellow,
            paddingHorizontal: 16,
            paddingVertical: 8,
            opacity: saving ? 0.5 : 1
          }}
        >
          <Text style={{ fontSize: 14, fontWeight: '600', color: '#171717' }}>Save</Text>
        </Pressable>
      </View>
    </>
  )
}
