import type { JSX } from 'react'
import { useEffect, useState } from 'react'
import { version } from '../../../../package.json'
import type { SidebarFeatures, ThemeMode } from '../../../shared/types'
import { IconClose, IconCloud, IconDownload, IconUpload } from './Icons'

type Props = {
  features: SidebarFeatures
  onFeatures: (features: SidebarFeatures) => void
  onOpenCloudSync: () => void
}

const FEATURES: { id: keyof SidebarFeatures; label: string }[] = [
  { id: 'notes', label: 'Notes' },
  { id: 'diagrams', label: 'Diagram' },
  { id: 'kanban', label: 'Kanban' }
]

const MODES: { id: ThemeMode; label: string }[] = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
  { id: 'system', label: 'System' }
]

const MIT_LICENSE = `MIT License

Copyright (c) 2026 Open Power Keep

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`

export default function SettingsScreen({ features, onFeatures, onOpenCloudSync }: Props): JSX.Element {
  const [mode, setMode] = useState<ThemeMode>('system')
  const [aboutOpen, setAboutOpen] = useState(false)
  const [page, setPage] = useState<'list' | 'features'>('list')

  useEffect(() => {
    void window.openKeep.app.themeMode().then(setMode)
  }, [])

  const choose = (next: ThemeMode): void => {
    setMode(next)
    void window.openKeep.app.setThemeMode(next)
  }

  if (page === 'features') {
    return (
      <div className="mx-auto max-w-lg">
        <button
          onClick={() => setPage('list')}
          className="mb-4 text-sm text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100"
        >
          ← Settings
        </button>
        <h1 className="mb-6 text-xl font-medium">Features</h1>
        <section className="rounded-xl border border-black/10 dark:border-white/10">
          {FEATURES.map((feature, index) => (
            <div key={feature.id}>
              {index > 0 && <div className="h-px bg-black/10 dark:bg-white/10" />}
              <button
                onClick={() => onFeatures({ ...features, [feature.id]: !features[feature.id] })}
                className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-black/5 dark:hover:bg-white/10"
              >
                <span className="text-sm font-medium">{feature.label}</span>
                <span
                  className={`h-5 w-9 rounded-full p-0.5 ${
                    features[feature.id] ? 'bg-yellow-400' : 'bg-black/15 dark:bg-white/20'
                  }`}
                >
                  <span
                    className={`block h-4 w-4 rounded-full bg-white transition-transform ${
                      features[feature.id] ? 'translate-x-4' : ''
                    }`}
                  />
                </span>
              </button>
            </div>
          ))}
        </section>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="mb-6 text-xl font-medium">Settings</h1>

      <section className="rounded-xl border border-black/10 dark:border-white/10">
        <div className="flex items-center justify-between gap-4 px-4 py-3">
          <div>
            <div className="text-sm font-medium">Appearance</div>
            <div className="text-xs text-neutral-500">Light, dark, or match the system</div>
          </div>
          <div className="flex rounded-full bg-black/5 p-0.5 dark:bg-white/10">
            {MODES.map((item) => (
              <button
                key={item.id}
                onClick={() => choose(item.id)}
                className={`rounded-full px-3 py-1 text-xs font-medium ${
                  mode === item.id
                    ? 'bg-white text-neutral-900 shadow-sm dark:bg-neutral-700 dark:text-neutral-100'
                    : 'text-neutral-500'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
        <div className="h-px bg-black/10 dark:bg-white/10" />
        <button
          onClick={() => setPage('features')}
          className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left hover:bg-black/5 dark:hover:bg-white/10"
        >
          <div>
            <div className="text-sm font-medium">Features</div>
            <div className="text-xs text-neutral-500">Notes, Diagram, and Kanban</div>
          </div>
        </button>
        <div className="h-px bg-black/10 dark:bg-white/10" />
        <button
          onClick={onOpenCloudSync}
          className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left hover:bg-black/5 dark:hover:bg-white/10"
        >
          <div className="flex items-center gap-3">
            <IconCloud className="opacity-70" />
            <div>
              <div className="text-sm font-medium">Backup</div>
              <div className="text-xs text-neutral-500">Cloudflare R2</div>
            </div>
          </div>
        </button>
        <div className="h-px bg-black/10 dark:bg-white/10" />
        <button
          onClick={() => setAboutOpen(true)}
          className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left hover:bg-black/5 dark:hover:bg-white/10"
        >
          <div>
            <div className="text-sm font-medium">About</div>
            <div className="text-xs text-neutral-500">Version {version}</div>
          </div>
        </button>
      </section>

      <section className="mt-4 rounded-xl border border-black/10 dark:border-white/10">
        <button
          onClick={() => void window.openKeep.backup.export()}
          className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-black/5 dark:hover:bg-white/10"
        >
          <IconDownload className="opacity-70" />
          <span className="text-sm font-medium">Export</span>
        </button>
        <div className="h-px bg-black/10 dark:bg-white/10" />
        <button
          onClick={() => void window.openKeep.backup.import()}
          className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-black/5 dark:hover:bg-white/10"
        >
          <IconUpload className="opacity-70" />
          <span className="text-sm font-medium">Import</span>
        </button>
      </section>

      {aboutOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="flex max-h-[80vh] w-full max-w-lg flex-col rounded-xl bg-white p-5 shadow-xl dark:bg-neutral-800">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <div className="text-base font-medium">About</div>
                <div className="text-sm text-neutral-500">Open Power Keep {version}</div>
              </div>
              <button
                onClick={() => setAboutOpen(false)}
                className="rounded-full p-1.5 hover:bg-black/10 dark:hover:bg-white/10"
              >
                <IconClose width={18} height={18} />
              </button>
            </div>
            <pre className="overflow-y-auto whitespace-pre-wrap text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
              {MIT_LICENSE}
            </pre>
            <div className="mt-4 flex justify-end">
              <button
                onClick={() => window.open('https://github.com/primedeploy/open-power-keep', '_blank')}
                className="rounded-full bg-yellow-400 px-4 py-1.5 text-sm font-medium text-neutral-900 hover:bg-yellow-500"
              >
                Go to repo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
