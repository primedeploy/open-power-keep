import { getDb } from '@/db/client'

export function getSetting(key: string): string | null {
  const row = getDb().getFirstSync<{ value: string }>(`SELECT value FROM settings WHERE key = ?`, key)
  return row?.value ?? null
}

export function setSetting(key: string, value: string): void {
  getDb().runSync(
    `INSERT INTO settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    key,
    value
  )
}

export function deleteSetting(key: string): void {
  getDb().runSync(`DELETE FROM settings WHERE key = ?`, key)
}
