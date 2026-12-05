import { useWindowDimensions } from 'react-native'

export function useStackAsRows(): boolean {
  const { width, height } = useWindowDimensions()
  const phone = Math.min(width, height) < 600
  return phone && height >= width
}
