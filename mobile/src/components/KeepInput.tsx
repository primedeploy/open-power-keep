import { TextInput, type TextInputProps } from 'react-native'
import { useSelectionStore } from '@/stores/useSelectionStore'

export function KeepInput(props: TextInputProps) {
  const setSelection = useSelectionStore((s) => s.setSelection)
  const value = typeof props.value === 'string' ? props.value : ''

  return (
    <TextInput
      {...props}
      onSelectionChange={(event) => {
        const { start, end } = event.nativeEvent.selection
        const from = Math.min(start, end)
        const to = Math.max(start, end)
        setSelection(from === to ? '' : value.slice(from, to))
        props.onSelectionChange?.(event)
      }}
    />
  )
}
