import { digest, CryptoDigestAlgorithm } from 'expo-crypto'
import * as SecureStore from 'expo-secure-store'
import { deleteSetting, getSetting, setSetting } from '@/db/settings'
import { CLIP_TTL_MS, type CloudSyncConfig, type SharedClip } from '@/shared/types'

const CLIP_KEY = 'open-power-keep-clip.json'

const SETTING_KEYS = {
  accountId: 'r2_account_id',
  bucket: 'r2_bucket',
  accessKeyId: 'r2_access_key_id',
  secretAccessKey: 'r2_secret_access_key'
} as const

const encoder = new TextEncoder()

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

function asBufferSource(data: Uint8Array): ArrayBuffer {
  return data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer
}

async function sha256Bytes(data: Uint8Array): Promise<Uint8Array> {
  return new Uint8Array(await digest(CryptoDigestAlgorithm.SHA256, asBufferSource(data)))
}

async function sha256Hex(value: string): Promise<string> {
  return bytesToHex(await sha256Bytes(encoder.encode(value)))
}

async function hmacSha256(key: Uint8Array, message: Uint8Array): Promise<Uint8Array> {
  const block = 64
  let k = key
  if (k.length > block) k = await sha256Bytes(k)
  if (k.length < block) {
    const padded = new Uint8Array(block)
    padded.set(k)
    k = padded
  }
  const ipad = new Uint8Array(block)
  const opad = new Uint8Array(block)
  for (let i = 0; i < block; i++) {
    ipad[i] = k[i] ^ 0x36
    opad[i] = k[i] ^ 0x5c
  }
  const inner = new Uint8Array(ipad.length + message.length)
  inner.set(ipad)
  inner.set(message, ipad.length)
  const innerHash = await sha256Bytes(inner)
  const outer = new Uint8Array(opad.length + innerHash.length)
  outer.set(opad)
  outer.set(innerHash, opad.length)
  return sha256Bytes(outer)
}

async function signingKey(secret: string, dateStamp: string): Promise<Uint8Array> {
  const date = await hmacSha256(encoder.encode(`AWS4${secret}`), encoder.encode(dateStamp))
  const region = await hmacSha256(date, encoder.encode('auto'))
  const service = await hmacSha256(region, encoder.encode('s3'))
  return hmacSha256(service, encoder.encode('aws4_request'))
}

function encodeRfc3986(value: string): string {
  return encodeURIComponent(value).replace(
    /[!'()*]/g,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`
  )
}

function endpoint(config: CloudSyncConfig, key: string): { host: string; path: string; url: string } {
  const host = `${config.accountId.toLowerCase()}.r2.cloudflarestorage.com`
  const path = `/${encodeRfc3986(config.bucket)}/${encodeRfc3986(key)}`
  return { host, path, url: `https://${host}${path}` }
}

async function signedFetch(
  config: CloudSyncConfig,
  method: 'GET' | 'PUT' | 'DELETE',
  body: string,
  extra: Record<string, string>,
  key: string
): Promise<Response> {
  const { host, path, url } = endpoint(config, key)
  const amzDate = new Date().toISOString().replace(/[:-]|\.\d{3}/g, '')
  const dateStamp = amzDate.slice(0, 8)
  const payloadHash = await sha256Hex(body)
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
  const stringToSign = ['AWS4-HMAC-SHA256', amzDate, scope, await sha256Hex(canonicalRequest)].join('\n')
  const keyBytes = await signingKey(config.secretAccessKey, dateStamp)
  const signature = bytesToHex(await hmacSha256(keyBytes, encoder.encode(stringToSign)))
  const requestHeaders: Record<string, string> = {
    ...extra,
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate,
    Authorization: `AWS4-HMAC-SHA256 Credential=${config.accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`
  }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 20_000)
  try {
    return await fetch(url, {
      method,
      headers: requestHeaders,
      body: method === 'PUT' ? body : undefined,
      signal: controller.signal
    })
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') throw new Error('R2 request timed out.')
    throw err
  } finally {
    clearTimeout(timer)
  }
}

async function errorMessage(res: Response): Promise<string> {
  const text = await res.text()
  try {
    const json = JSON.parse(text) as { errors?: { message: string }[] }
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

export async function getConfig(): Promise<CloudSyncConfig | null> {
  const accountId = getSetting(SETTING_KEYS.accountId)
  const bucket = getSetting(SETTING_KEYS.bucket)
  const accessKeyId = (await SecureStore.getItemAsync(SETTING_KEYS.accessKeyId)) ?? ''
  const secretAccessKey = (await SecureStore.getItemAsync(SETTING_KEYS.secretAccessKey)) ?? ''
  if (!accountId || !bucket || !accessKeyId || !secretAccessKey) return null
  return { accountId, bucket, accessKeyId, secretAccessKey }
}

export async function getStoredConfig(): Promise<CloudSyncConfig> {
  return {
    accountId: getSetting(SETTING_KEYS.accountId) ?? '',
    bucket: getSetting(SETTING_KEYS.bucket) ?? '',
    accessKeyId: (await SecureStore.getItemAsync(SETTING_KEYS.accessKeyId)) ?? '',
    secretAccessKey: (await SecureStore.getItemAsync(SETTING_KEYS.secretAccessKey)) ?? ''
  }
}

export async function setConfig(config: CloudSyncConfig): Promise<void> {
  const accountId = config.accountId.trim()
  const bucket = config.bucket.trim()
  const accessKeyId = config.accessKeyId.trim()
  const secretAccessKey = config.secretAccessKey.trim()
  if (!accountId || !bucket || !accessKeyId || !secretAccessKey) {
    throw new Error('Account ID, bucket, Access Key ID, and Secret Access Key are required.')
  }
  setSetting(SETTING_KEYS.accountId, accountId)
  setSetting(SETTING_KEYS.bucket, bucket)
  await SecureStore.setItemAsync(SETTING_KEYS.accessKeyId, accessKeyId)
  await SecureStore.setItemAsync(SETTING_KEYS.secretAccessKey, secretAccessKey)
}

export async function clearConfig(): Promise<void> {
  deleteSetting(SETTING_KEYS.accountId)
  deleteSetting(SETTING_KEYS.bucket)
  await SecureStore.deleteItemAsync(SETTING_KEYS.accessKeyId)
  await SecureStore.deleteItemAsync(SETTING_KEYS.secretAccessKey)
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
  const config = await getConfig()
  if (!config) return null
  return fetchClip(config)
}

export async function writeClip(text: string): Promise<SharedClip> {
  const config = await getConfig()
  if (!config) throw new Error('Cloud sync is not configured.')
  if (typeof text !== 'string' || text.length === 0) throw new Error('Nothing selected.')
  const clip: SharedClip = { text, copiedAt: Date.now() }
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

export async function takeClip(): Promise<SharedClip | null> {
  const config = await getConfig()
  if (!config) return null
  const clip = await fetchClip(config)
  if (!clip) return null
  await deleteClip(config)
  return clip
}
