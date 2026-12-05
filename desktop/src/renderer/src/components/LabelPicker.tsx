import type { JSX } from 'react'
import { useEffect, useRef, useState } from 'react'
import type { Label } from '../../../shared/types'

type Props = {
  labels: Label[]
  selected: string[]
  onChange: (next: string[]) => void
}

/** Groups a note into labels; typing a new name creates the label on the spot. */
export default function LabelPicker({ labels, selected, onChange }: Props): JSX.Element {
  const [name, setName] = useState('')
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    input.current?.focus()
  }, [])

  const toggle = (label: string): void =>
    onChange(
      selected.includes(label) ? selected.filter((l) => l !== label) : [...selected, label]
    )

  const create = (): void => {
    const clean = name.trim()
    setName('')
    if (!clean || selected.includes(clean)) return
    onChange([...selected, clean])
  }

  const visible = labels.filter((l) => l.name.toLowerCase().includes(name.trim().toLowerCase()))

  return (
    <div className="w-56 rounded-lg border border-black/10 bg-white p-2 shadow-xl dark:border-white/15 dark:bg-neutral-800">
      <div className="px-1 pb-1 text-xs font-medium text-neutral-500">Group into label</div>
      <div className="max-h-48 overflow-y-auto">
        {visible.map((label) => (
          <label
            key={label.id}
            className="flex cursor-pointer items-center gap-2 rounded px-1 py-1 text-sm hover:bg-black/5 dark:hover:bg-white/10"
          >
            <input
              type="checkbox"
              checked={selected.includes(label.name)}
              onChange={() => toggle(label.name)}
              className="h-3.5 w-3.5 accent-purple-600"
            />
            <span className="truncate">{label.name}</span>
          </label>
        ))}
      </div>
      <input
        ref={input}
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && create()}
        placeholder="New label"
        className="mt-1 w-full border-t border-black/10 bg-transparent px-1 pt-1.5 text-sm outline-none dark:border-white/10"
      />
      {name.trim() && !labels.some((l) => l.name.toLowerCase() === name.trim().toLowerCase()) && (
        <button
          onClick={create}
          className="mt-1 w-full rounded px-1 py-1 text-left text-sm hover:bg-black/5 dark:hover:bg-white/10"
        >
          Create "{name.trim()}"
        </button>
      )}
    </div>
  )
}
