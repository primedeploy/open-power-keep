import type { JSX } from 'react'
import { NOTE_COLORS } from '../../../shared/types'
import { colorValue } from '../lib/colors'

type Props = {
  value: string
  theme: 'light' | 'dark'
  onChange: (id: string) => void
}

export default function ColorPicker({ value, theme, onChange }: Props): JSX.Element {
  return (
    <div className="grid grid-cols-6 gap-1.5 rounded-xl border border-black/10 bg-white p-2 shadow-lg dark:border-white/15 dark:bg-neutral-800">
      {NOTE_COLORS.map((color) => (
        <button
          key={color.id}
          type="button"
          title={color.id}
          onClick={() => onChange(color.id)}
          style={{ background: colorValue(color.id, theme) }}
          className={`h-7 w-7 rounded-full border transition-transform hover:scale-110 ${
            value === color.id
              ? 'border-blue-500 ring-2 ring-blue-500/40'
              : 'border-black/15 dark:border-white/25'
          }`}
        />
      ))}
    </div>
  )
}
