import * as Updates from 'expo-updates'

/** Check for an EAS Update on launch. Apply and reload if one exists; otherwise do nothing. */
export async function applyOtaUpdate(): Promise<void> {
  if (!Updates.isEnabled) return
  try {
    const check = await Updates.checkForUpdateAsync()
    if (!check.isAvailable && !check.isRollBackToEmbedded) return
    await Updates.fetchUpdateAsync()
    await Updates.reloadAsync()
  } catch {
    // Dev, Expo Go, offline, or no update — keep the current bundle.
  }
}
