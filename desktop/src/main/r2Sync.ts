import { createHash, createHmac } from 'node:crypto'
import { BrowserWindow, safeStorage } from 'electron'
import { CLIP_TTL_MS, type BackupSnapshot, type CloudSyncConfig, type CloudSyncStatus, type Label, type SharedClip } from '../shared/types'
import * as store from './db'

const OBJECT_KEY = 'open-power-keep.json'
const CLIP_KEY = 'open-power-keep-clip.json'
const SYNC_INTERVAL_MS = 60_000
const DEBOUNCE_MS = 2_000

const SETTING_KEYS = {
  accountId: 'r2_account_id',
  bucket: 'r2_bucket',
  accessKeyId: 'r2_access_key_id',
  secretAccessKey: 'r2_secret_access_key',
  etag: 'r2_etag',
  base: 'r2_sync_base'
} as const

const LEGACY_KEYS = ['d1_account_id', 'd1_database_id', 'd1_api_token', 'r2_api_token']
const SECRET_PREFIX = 'enc:v1:'

let debounceTimer: NodeJS.Timeout | undefined
let intervalTimer: NodeJS.Timeout | undefined
let current: Promise<CloudSyncStatus> | null = null
let pending = false
let retriedConflict = false
let syncing = false
let lastSyncAt: number | null = null
let lastError: string | null = null

type Stamped = { id: string; updatedAt: number }

export function getConfig(): CloudSyncConfig | null {
  const accountId = store.getSetting(SETTING_KEYS.accountId)
  const bucket = store.getSetting(SETTING_KEYS.bucket)
  const accessKeyId = readSecret(SETTING_KEYS.accessKeyId)
  const secretAccessKey = readSecret(SETTING_KEYS.secretAccessKey)
  if (!accountId || !bucket || !accessKeyId || !secretAccessKey) return null
  return { accountId, bucket, accessKeyId, secretAccessKey }
}

export function getStoredConfig(): CloudSyncConfig {
  return {
    accountId: store.getSetting(SETTING_KEYS.accountId) ?? store.getSetting('d1_account_id') ?? '',
    bucket: store.getSetting(SETTING_KEYS.bucket) ?? '',
    accessKeyId: readSecret(SETTING_KEYS.accessKeyId),
    secretAccessKey: readSecret(SETTING_KEYS.secretAccessKey)
  }
}

export function setConfig(config: CloudSyncConfig): void {
  const accountId = config?.accountId?.trim() ?? ''
  const bucket = config?.bucket?.trim() ?? ''
  const accessKeyId = config?.accessKeyId?.trim() ?? ''
  const secretAccessKey = config?.secretAccessKey?.trim() ?? ''
  if (!accountId || !bucket || !accessKeyId || !secretAccessKey) {
    throw new Error('Account ID, bucket, Access Key ID, and Secret Access Key are required.')
  }
  store.setSetting(SETTING_KEYS.accountId, accountId)
  store.setSetting(SETTING_KEYS.bucket, bucket)
  writeSecret(SETTING_KEYS.accessKeyId, accessKeyId)
  writeSecret(SETTING_KEYS.secretAccessKey, secretAccessKey)
  for (const key of LEGACY_KEYS) store.deleteSetting(key)
  ensureInterval()
}

function writeSecret(key: string, value: string): void {
  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error('OS encryption is not available, so the R2 keys were not saved.')
  }
  store.setSetting(key, SECRET_PREFIX + safeStorage.encryptString(value).toString('base64'))
}

function readSecret(key: string): string {
  const stored = store.getSetting(key)
  if (!stored) return ''
  if (!stored.startsWith(SECRET_PREFIX)) {
    writeSecret(key, stored)
    return stored
  }
  return safeStorage.decryptString(Buffer.from(stored.slice(SECRET_PREFIX.length), 'base64'))
}

export function clearConfig(): void {
  clearTimeout(debounceTimer)
  clearInterval(intervalTimer)
  intervalTimer = undefined
  store.deleteSetting(SETTING_KEYS.accountId)
  store.deleteSetting(SETTING_KEYS.bucket)
  store.deleteSetting(SETTING_KEYS.accessKeyId)
  store.deleteSetting(SETTING_KEYS.secretAccessKey)
  store.deleteSetting(SETTING_KEYS.etag)
  store.deleteSetting(SETTING_KEYS.base)
  for (const key of LEGACY_KEYS) store.deleteSetting(key)
  lastSyncAt = null
  lastError = null
}

export function getStatus(): CloudSyncStatus {
  return { configured: getConfig() !== null, syncing, lastSyncAt, lastError }
}

export function start(): void {
  ensureInterval()
  void syncNow()
}

/** Debounced push/pull after a local edit, plus the periodic timer. */
export function scheduleSync(): void {
  if (!getConfig()) return
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    void syncNow()
  }, DEBOUNCE_MS)
}

export function syncNow(): Promise<CloudSyncStatus> {
  if (!getConfig()) return Promise.resolve(getStatus())
  if (current) {
    pending = true
    return current
  }
  current = (async () => {
    let status = getStatus()
    retriedConflict = false
    do {
      pending = false
      status = await runOnce()
    } while (pending && getConfig())
    return status
  })().finally(() => {
    current = null
  })
  return current
}

function ensureInterval(): void {
  if (intervalTimer || !getConfig()) return
  intervalTimer = setInterval(() => {
    void syncNow()
  }, SYNC_INTERVAL_MS)
}

async function runOnce(): Promise<CloudSyncStatus> {
  const config = getConfig()
  if (!config) return getStatus()
  syncing = true
  try {
    const pulled = await reconcile(config)
    lastError = null
    lastSyncAt = Date.now()
    if (pulled) notifyImported()
  } catch (err) {
    lastError = err instanceof Error ? err.message : String(err)
  } finally {
    syncing = false
  }
  return getStatus()
}

async function reconcile(config: CloudSyncConfig): Promise<boolean> {
  const local = store.exportAll()
  const base = readBase()
  const remote = await getObject(config)

  if (remote.kind === 'missing') {
    const etag = await putObject(config, local)
    writeBase(local, etag)
    return false
  }

  if (remote.kind === 'unchanged') {
    if (canonical(local) === canonical(base ?? local)) return false
    const etag = await putObject(config, local, store.getSetting(SETTING_KEYS.etag))
    writeBase(local, etag)
    return false
  }

  const merged = merge(base, local, remote.snapshot)
  const localChanged = canonical(merged) !== canonical(local)
  const remoteChanged = canonical(merged) !== canonical(remote.snapshot)
  if (localChanged) store.replaceAll({ ...merged, exportedAt: merged.exportedAt })
  if (remoteChanged) {
    const uploaded = { ...merged, exportedAt: Date.now() }
    const etag = await putObject(config, uploaded, remote.etag)
    writeBase(uploaded, etag)
  } else {
    writeBase(merged, remote.etag)
  }
  return localChanged
}

async function r2Fetch(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, { ...init, signal: AbortSignal.timeout(20_000) })
  } catch (err) {
    if (err instanceof Error && err.name === 'TimeoutError') throw new Error('R2 request timed out.')
    throw err
  }
}

function endpoint(config: CloudSyncConfig, key: string = OBJECT_KEY): { host: string; path: string; url: string } {
  const host = `${config.accountId.toLowerCase()}.r2.cloudflarestorage.com`
  const path = `/${encodeRfc3986(config.bucket)}/${encodeRfc3986(key)}`
  return { host, path, url: `https://${host}${path}` }
}

/** R2 object tokens only authenticate on the S3 API, with SigV4. */
async function signedFetch(
  config: CloudSyncConfig,
  method: 'GET' | 'PUT' | 'DELETE',
  body: string,
  extra: Record<string, string>,
  key: string = OBJECT_KEY
): Promise<Response> {
  const { host, path, url } = endpoint(config, key)
  const amzDate = new Date().toISOString().replace(/[:-]|\.\d{3}/g, '')
  const dateStamp = amzDate.slice(0, 8)
  const payloadHash = sha256Hex(body)
  const headers: Record<string, string> = {
    host,
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate
  }
  for (const [name, value] of Object.entries(extra)) headers[name.toLowerCase()] = value.trim()
  const names = Object.keys(headers).sort()
  const canonicalHeaders = names.map((name) => `${name}:${headers[name]}\n`).join('')
  const signedHeaders = names.join(';')
  const canonicalRequest = [method, path, '', canonicalHeaders, signedHeaders, payloadHash].join('\n')
  const scope = `${dateStamp}/auto/s3/aws4_request`
  const stringToSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha256Hex(canonicalRequest)].join('\n')
  const signature = createHmac('sha256', signingKey(config.secretAccessKey, dateStamp))
    .update(stringToSign)
    .digest('hex')
  const requestHeaders: Record<string, string> = {
    ...extra,
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate,
    Authorization: `AWS4-HMAC-SHA256 Credential=${config.accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`
  }
  return r2Fetch(url, { method, headers: requestHeaders, body: method === 'PUT' ? body : undefined })
}

function sha256Hex(value: string): string {
  return createHash('sha256').update(value).digest('hex')
}

function signingKey(secret: string, dateStamp: string): Buffer {
  const date = createHmac('sha256', `AWS4${secret}`).update(dateStamp).digest()
  const region = createHmac('sha256', date).update('auto').digest()
  const service = createHmac('sha256', region).update('s3').digest()
  return createHmac('sha256', service).update('aws4_request').digest()
}

function encodeRfc3986(value: string): string {
  return encodeURIComponent(value).replace(/[!'()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`)
}

async function getObject(
  config: CloudSyncConfig
): Promise<
  | { kind: 'missing' }
  | { kind: 'unchanged' }
  | { kind: 'object'; snapshot: BackupSnapshot; etag: string | null }
> {
  const headers: Record<string, string> = {}
  const etag = store.getSetting(SETTING_KEYS.etag)
  if (etag) headers['If-None-Match'] = etag
  const res = await signedFetch(config, 'GET', '', headers)
  if (res.status === 404) return { kind: 'missing' }
  if (res.status === 304) return { kind: 'unchanged' }
  if (!res.ok) throw new Error(await errorMessage(res))
  const text = await res.text()
  return { kind: 'object', snapshot: parseSnapshot(text), etag: res.headers.get('etag') }
}

async function putObject(
  config: CloudSyncConfig,
  snapshot: BackupSnapshot,
  ifMatch?: string | null
): Promise<string | null> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (ifMatch) headers['If-Match'] = ifMatch
  const res = await signedFetch(config, 'PUT', JSON.stringify(snapshot), headers)
  if (res.status === 412) {
    store.deleteSetting(SETTING_KEYS.etag)
    if (!retriedConflict) {
      retriedConflict = true
      pending = true
    }
    throw new Error('R2 object changed while syncing. It will retry.')
  }
  if (!res.ok) throw new Error(await errorMessage(res))
  return res.headers.get('etag')
}

async function errorMessage(res: Response): Promise<string> {
  const text = await res.text()
  try {
    const json = JSON.parse(text) as { errors?: Array<{ message: string }> }
    if (json.errors?.[0]?.message) return json.errors[0].message
  } catch {
    // S3 errors are XML.
  }
  const message = text.match(/<Message>([^<]*)<\/Message>/)?.[1]
  const code = text.match(/<Code>([^<]*)<\/Code>/)?.[1]
  if (code && message) return `${code}: ${message}`
  if (message) return message
  return `R2 request failed (${res.status})`
}

function parseSnapshot(text: string): BackupSnapshot {
  const data = JSON.parse(text) as Partial<BackupSnapshot>
  if (!data || typeof data !== 'object' || !Array.isArray(data.notes)) {
    throw new Error('R2 object is not an Open Power Keep backup')
  }
  return {
    notes: data.notes,
    labels: Array.isArray(data.labels) ? data.labels : [],
    diagrams: Array.isArray(data.diagrams) ? data.diagrams : [],
    kanbanCards: Array.isArray(data.kanbanCards) ? data.kanbanCards : [],
    exportedAt: typeof data.exportedAt === 'number' ? data.exportedAt : 0
  }
}

function readBase(): BackupSnapshot | null {
  const raw = store.getSetting(SETTING_KEYS.base)
  if (!raw) return null
  try {
    return parseSnapshot(raw)
  } catch {
    return null
  }
}

function writeBase(snapshot: BackupSnapshot, etag: string | null): void {
  store.setSetting(SETTING_KEYS.base, JSON.stringify(snapshot))
  if (etag) store.setSetting(SETTING_KEYS.etag, etag)
  else store.deleteSetting(SETTING_KEYS.etag)
}

function notifyImported(): void {
  for (const win of BrowserWindow.getAllWindows()) win.webContents.send('app:data-imported')
}

function canonical(snapshot: BackupSnapshot): string {
  return stable({
    notes: [...snapshot.notes].sort((a, b) => a.id.localeCompare(b.id)),
    labels: [...snapshot.labels].sort((a, b) => a.name.localeCompare(b.name)),
    diagrams: [...snapshot.diagrams].sort((a, b) => a.id.localeCompare(b.id)),
    kanbanCards: [...snapshot.kanbanCards].sort((a, b) => a.id.localeCompare(b.id))
  })
}

function stable(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>
    return `{${Object.keys(record)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stable(record[key])}`)
      .join(',')}}`
  }
  return JSON.stringify(value)
}

function merge(base: BackupSnapshot | null, local: BackupSnapshot, remote: BackupSnapshot): BackupSnapshot {
  const notes = mergeRecords(base?.notes, local.notes, remote.notes)
  const diagrams = mergeRecords(base?.diagrams, local.diagrams, remote.diagrams)
  const kanbanCards = mergeRecords(base?.kanbanCards, local.kanbanCards, remote.kanbanCards)
  const labels = mergeLabels(base?.labels, local.labels, remote.labels, notes)
  return { notes, labels, diagrams, kanbanCards, exportedAt: Math.max(local.exportedAt, remote.exportedAt) }
}

function mergeRecords<T extends Stamped>(base: T[] | undefined, local: T[], remote: T[]): T[] {
  const baseMap = new Map((base ?? []).map((item) => [item.id, item]))
  const localMap = new Map(local.map((item) => [item.id, item]))
  const remoteMap = new Map(remote.map((item) => [item.id, item]))
  const ids = new Set([...baseMap.keys(), ...localMap.keys(), ...remoteMap.keys()])
  const merged: T[] = []
  for (const id of ids) {
    const kept = pick(baseMap.get(id), localMap.get(id), remoteMap.get(id))
    if (kept) merged.push(kept)
  }
  return merged
}

function pick<T extends Stamped>(base: T | undefined, local: T | undefined, remote: T | undefined): T | undefined {
  const localSame = stable(base) === stable(local)
  const remoteSame = stable(base) === stable(remote)
  if (localSame && remoteSame) return local
  if (localSame) return remote
  if (remoteSame) return local
  if (local && remote) return local.updatedAt >= remote.updatedAt ? local : remote
  return local ?? remote
}

function mergeLabels(
  base: Label[] | undefined,
  local: Label[],
  remote: Label[],
  notes: BackupSnapshot['notes']
): Label[] {
  const byName = (labels: Label[]): Map<string, Label> =>
    new Map(labels.map((label) => [label.name.trim().toLowerCase(), label]))
  const baseMap = byName(base ?? [])
  const localMap = byName(local)
  const remoteMap = byName(remote)
  const names = new Set([...baseMap.keys(), ...localMap.keys(), ...remoteMap.keys()])
  const merged: Label[] = []
  for (const name of names) {
    const kept = pickLabel(baseMap.get(name), localMap.get(name), remoteMap.get(name))
    if (kept) merged.push(kept)
  }
  const have = new Set(merged.map((label) => label.name.trim().toLowerCase()))
  for (const note of notes) {
    for (const raw of note.labels) {
      const name = raw.trim()
      const key = name.toLowerCase()
      if (!name || have.has(key)) continue
      have.add(key)
      merged.push({ id: localMap.get(key)?.id ?? remoteMap.get(key)?.id ?? name, name })
    }
  }
  return merged
}

function pickLabel(base: Label | undefined, local: Label | undefined, remote: Label | undefined): Label | undefined {
  if (!local && !remote) return undefined
  if (local && remote) return local
  if (local && !remote) return base ? undefined : local
  return base ? undefined : remote
}

function parseClip(text: string): SharedClip | null {
  try {
    const data = JSON.parse(text) as Partial<SharedClip>
    if (typeof data.text !== 'string' || data.text.length === 0) return null
    if (typeof data.copiedAt !== 'number' || !Number.isFinite(data.copiedAt)) return null
    return { text: data.text, copiedAt: data.copiedAt }
  } catch {
    return null
  }
}

async function deleteClip(config: CloudSyncConfig): Promise<void> {
  const res = await signedFetch(config, 'DELETE', '', {}, CLIP_KEY)
  if (!res.ok && res.status !== 404) throw new Error(await errorMessage(res))
}

/** Selected text in its own object, so it never replaces the backup snapshot. */
async function fetchClip(config: CloudSyncConfig): Promise<SharedClip | null> {
  const res = await signedFetch(config, 'GET', '', {}, CLIP_KEY)
  if (res.status === 404) return null
  if (!res.ok) throw new Error(await errorMessage(res))
  const clip = parseClip(await res.text())
  if (!clip || Date.now() - clip.copiedAt >= CLIP_TTL_MS) {
    await deleteClip(config)
    return null
  }
  return clip
}

export async function readClip(): Promise<SharedClip | null> {
  const config = getConfig()
  if (!config) return null
  return fetchClip(config)
}

export async function writeClip(text: string): Promise<SharedClip> {
  const config = getConfig()
  if (!config) throw new Error('Cloud sync is not configured.')
  if (typeof text !== 'string' || text.length === 0) throw new Error('Nothing selected.')
  const clip = { text, copiedAt: Date.now() }
  const res = await signedFetch(
    config,
    'PUT',
    JSON.stringify(clip),
    { 'Content-Type': 'application/json' },
    CLIP_KEY
  )
  if (!res.ok) throw new Error(await errorMessage(res))
  return clip
}

/** Returns the clip and deletes it. Expired or missing clips stay empty. */
export async function takeClip(): Promise<SharedClip | null> {
  const config = getConfig()
  if (!config) return null
  const clip = await fetchClip(config)
  if (!clip) return null
  await deleteClip(config)
  return clip
}
