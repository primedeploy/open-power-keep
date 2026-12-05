import type { JSX } from 'react'
import { useEffect, useState } from 'react'
import type { CloudSyncStatus } from '../../../shared/types'
import { IconClose, IconCloud } from './Icons'

type Props = {
  onClose: () => void
}

export default function CloudSyncModal({ onClose }: Props): JSX.Element {
  const [accountId, setAccountId] = useState('')
  const [bucket, setBucket] = useState('')
  const [accessKeyId, setAccessKeyId] = useState('')
  const [secretAccessKey, setSecretAccessKey] = useState('')
  const [status, setStatus] = useState<CloudSyncStatus | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    void window.openKeep.cloudSync.status().then(setStatus)
    void window.openKeep.cloudSync.getConfig().then((config) => {
      setAccountId(config.accountId)
      setBucket(config.bucket)
      setAccessKeyId(config.accessKeyId)
      setSecretAccessKey(config.secretAccessKey)
    })
  }, [])

  const save = async (): Promise<void> => {
    if (!accountId.trim() || !bucket.trim() || !accessKeyId.trim() || !secretAccessKey.trim()) {
      setStatus((prev) => ({
        configured: prev?.configured ?? false,
        syncing: false,
        lastSyncAt: prev?.lastSyncAt ?? null,
        lastError: 'Account ID, bucket, Access Key ID, and Secret Access Key are required.'
      }))
      return
    }
    setSaving(true)
    try {
      const next = await window.openKeep.cloudSync.setConfig({
        accountId,
        bucket,
        accessKeyId,
        secretAccessKey
      })
      setStatus(next)
      if (!next.lastError) onClose()
    } catch (err) {
      setStatus((prev) => ({
        configured: prev?.configured ?? false,
        syncing: false,
        lastSyncAt: prev?.lastSyncAt ?? null,
        lastError: err instanceof Error ? err.message : String(err)
      }))
    } finally {
      setSaving(false)
    }
  }

  const syncNow = async (): Promise<void> => {
    setSaving(true)
    try {
      setStatus(await window.openKeep.cloudSync.syncNow())
    } catch (err) {
      setStatus((prev) => ({
        configured: prev?.configured ?? false,
        syncing: false,
        lastSyncAt: prev?.lastSyncAt ?? null,
        lastError: err instanceof Error ? err.message : String(err)
      }))
    } finally {
      setSaving(false)
    }
  }

  const disconnect = async (): Promise<void> => {
    setSaving(true)
    setStatus(await window.openKeep.cloudSync.disconnect())
    setAccountId('')
    setBucket('')
    setAccessKeyId('')
    setSecretAccessKey('')
    setSaving(false)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl dark:bg-neutral-800">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-base font-medium">
            <IconCloud className="opacity-70" /> Sync with Cloudflare R2
          </div>
          <button onClick={onClose} className="rounded-full p-1.5 hover:bg-black/10 dark:hover:bg-white/10">
            <IconClose width={18} height={18} />
          </button>
        </div>

        {(status?.configured || status?.lastError || saving) && (
          <div className="mb-3 rounded-lg bg-black/5 px-3 py-2 text-xs dark:bg-white/10">
            {status?.syncing || saving
              ? 'Saving...'
              : status?.lastError
                ? `Error: ${status.lastError}`
                : status?.lastSyncAt
                  ? `Last synced: ${new Date(status.lastSyncAt).toLocaleString()}`
                  : 'Saved.'}
          </div>
        )}

        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-neutral-500">Account ID</label>
            <input
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              placeholder={status?.configured ? '••••••••' : 'Cloudflare Account ID'}
              className="w-full rounded-lg border border-black/10 bg-transparent px-3 py-2 text-sm outline-none focus:border-purple-400 dark:border-white/15"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-neutral-500">R2 bucket</label>
            <input
              value={bucket}
              onChange={(e) => setBucket(e.target.value)}
              placeholder={status?.configured ? '••••••••' : 'Bucket name'}
              className="w-full rounded-lg border border-black/10 bg-transparent px-3 py-2 text-sm outline-none focus:border-purple-400 dark:border-white/15"
            />
            <p className="mt-1 text-xs text-neutral-500">
              Saves <span className="font-medium">open-power-keep.json</span> and syncs both ways about once a minute.
            </p>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-neutral-500">Access Key ID</label>
            <input
              value={accessKeyId}
              onChange={(e) => setAccessKeyId(e.target.value)}
              placeholder="R2 access key"
              className="w-full rounded-lg border border-black/10 bg-transparent px-3 py-2 text-sm outline-none focus:border-purple-400 dark:border-white/15"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-neutral-500">Secret Access Key</label>
            <input
              type="password"
              value={secretAccessKey}
              onChange={(e) => setSecretAccessKey(e.target.value)}
              placeholder="R2 secret"
              className="w-full rounded-lg border border-black/10 bg-transparent px-3 py-2 text-sm outline-none focus:border-purple-400 dark:border-white/15"
            />
            <p className="mt-1 text-xs text-neutral-500">
              From R2 → Manage API Tokens, with Object Read & Write. These are not a Cloudflare API token.
            </p>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          {status?.configured ? (
            <button
              onClick={disconnect}
              disabled={saving}
              className="rounded-full px-3 py-1.5 text-sm text-red-600 hover:bg-red-500/10 disabled:opacity-50 dark:text-red-400"
            >
              Disconnect
            </button>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-2">
            {status?.configured && (
              <button
                onClick={syncNow}
                disabled={saving}
                className="rounded-full px-3 py-1.5 text-sm text-neutral-600 hover:bg-black/5 disabled:opacity-50 dark:text-neutral-300 dark:hover:bg-white/10"
              >
                Sync now
              </button>
            )}
            <button
              onClick={save}
              disabled={saving}
              className="rounded-full bg-yellow-400 px-4 py-1.5 text-sm font-medium text-neutral-900 hover:bg-yellow-500 disabled:opacity-50"
            >
              Save and sync
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
