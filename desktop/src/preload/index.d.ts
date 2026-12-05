import type { OpenKeepApi } from './index'

declare global {
  interface Window {
    openKeep: OpenKeepApi
  }
}

export {}
