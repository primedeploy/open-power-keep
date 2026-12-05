import { create } from 'zustand'
import { getConfig } from '@/lib/r2'

type R2State = {
  connected: boolean
  refresh: () => Promise<void>
}

export const useR2Store = create<R2State>((set) => ({
  connected: false,
  refresh: async () => {
    set({ connected: (await getConfig()) !== null })
  }
}))
