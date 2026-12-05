import type { JSX } from 'react'
import { IconClose, IconPlus } from './Icons'

export type DraftItem = { id?: string; text: string; checked: boolean; position: number }

type Props = {
  items: DraftItem[]
  onChange: (items: DraftItem[]) => void
}

export default function ChecklistEditor({ items, onChange }: Props): JSX.Element {
  const patch = (index: number, next: Partial<DraftItem>): void =>
    onChange(items.map((item, i) => (i === index ? { ...item, ...next } : item)))

  const add = (): void =>
    onChange([...items, { text: '', checked: false, position: items.length }])

  const remove = (index: number): void =>
    onChange(items.filter((_, i) => i !== index).map((item, i) => ({ ...item, position: i })))

  return (
    <div className="flex flex-col gap-1">
      {items.map((item, index) => (
        <div key={item.id ?? index} className="group flex items-center gap-2">
          <input
            type="checkbox"
            checked={item.checked}
            onChange={(e) => patch(index, { checked: e.target.checked })}
            className="h-4 w-4 accent-neutral-600"
          />
          <input
            value={item.text}
            placeholder="Item"
            onChange={(e) => patch(index, { text: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                add()
              }
              if (e.key === 'Backspace' && item.text === '' && items.length > 1) {
                e.preventDefault()
                remove(index)
              }
            }}
            className={`flex-1 bg-transparent text-sm outline-none ${
              item.checked ? 'text-neutral-500 line-through' : ''
            }`}
          />
          <button
            type="button"
            onClick={() => remove(index)}
            className="opacity-0 transition-opacity group-hover:opacity-70 hover:!opacity-100"
          >
            <IconClose width={16} height={16} />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={add}
        className="mt-1 flex items-center gap-2 text-sm text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
      >
        <IconPlus width={16} height={16} /> Add item
      </button>
    </div>
  )
}
