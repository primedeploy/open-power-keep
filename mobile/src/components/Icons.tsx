import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg'

type IconProps = {
  size?: number
  color?: string
}

const stroke = (color: string, size: number) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none' as const,
  stroke: color,
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const
})

export function IconBulb({ size = 20, color = 'currentColor' }: IconProps) {
  return (
    <Svg {...stroke(color, size)}>
      <Path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2Z" />
    </Svg>
  )
}

export function IconArchive({ size = 20, color = 'currentColor' }: IconProps) {
  return (
    <Svg {...stroke(color, size)}>
      <Path d="M3 5h18v4H3zM5 9v10h14V9M10 13h4" />
    </Svg>
  )
}

export function IconTrash({ size = 20, color = 'currentColor' }: IconProps) {
  return (
    <Svg {...stroke(color, size)}>
      <Path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />
    </Svg>
  )
}

export function IconTag({ size = 20, color = 'currentColor' }: IconProps) {
  return (
    <Svg {...stroke(color, size)}>
      <Path d="M3 12V4h8l9 9-8 8-9-9Z" />
      <Circle cx="7.5" cy="7.5" r="1.2" fill={color} stroke="none" />
    </Svg>
  )
}

export function IconPin({ size = 20, color = 'currentColor' }: IconProps) {
  return (
    <Svg {...stroke(color, size)}>
      <Path d="M12 17v5M9 3h6l-1 6 3 3v2H7v-2l3-3-1-6Z" />
    </Svg>
  )
}

export function IconSearch({ size = 20, color = 'currentColor' }: IconProps) {
  return (
    <Svg {...stroke(color, size)}>
      <Circle cx="11" cy="11" r="7" />
      <Path d="m20 20-3.5-3.5" />
    </Svg>
  )
}

export function IconPalette({ size = 20, color = 'currentColor' }: IconProps) {
  return (
    <Svg {...stroke(color, size)}>
      <Path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.7-.9 1.7-1.7 0-1.4-1.2-1.6-1.2-2.7 0-.8.7-1.4 1.5-1.4H16a5 5 0 0 0 5-5c0-4-4-7.2-9-7.2Z" />
    </Svg>
  )
}

export function IconPlus({ size = 20, color = 'currentColor' }: IconProps) {
  return (
    <Svg {...stroke(color, size)}>
      <Path d="M12 5v14M5 12h14" />
    </Svg>
  )
}

export function IconClose({ size = 20, color = 'currentColor' }: IconProps) {
  return (
    <Svg {...stroke(color, size)}>
      <Path d="M6 6l12 12M18 6 6 18" />
    </Svg>
  )
}

export function IconList({ size = 20, color = 'currentColor' }: IconProps) {
  return (
    <Svg {...stroke(color, size)}>
      <Path d="M4 6h2M9 6h11M4 12h2M9 12h11M4 18h2M9 18h11" />
    </Svg>
  )
}

export function IconRestore({ size = 20, color = 'currentColor' }: IconProps) {
  return (
    <Svg {...stroke(color, size)}>
      <Path d="M4 4v6h6M4 10a8 8 0 1 1 2 6" />
    </Svg>
  )
}

export function IconDownload({ size = 20, color = 'currentColor' }: IconProps) {
  return (
    <Svg {...stroke(color, size)}>
      <Path d="M12 3v12m0 0 4-4m-4 4-4-4M4 19h16" />
    </Svg>
  )
}

export function IconUpload({ size = 20, color = 'currentColor' }: IconProps) {
  return (
    <Svg {...stroke(color, size)}>
      <Path d="M12 15V3m0 0 4 4m-4-4-4 4M4 19h16" />
    </Svg>
  )
}

export function IconDiagram({ size = 20, color = 'currentColor' }: IconProps) {
  return (
    <Svg {...stroke(color, size)}>
      <Rect x="3" y="3" width="7" height="5" rx="1" />
      <Rect x="14" y="16" width="7" height="5" rx="1" />
      <Circle cx="17.5" cy="7.5" r="3" />
      <Path d="M10 5.5h4M6.5 8v5.5a2 2 0 0 0 2 2H14M17.5 10.5V16" />
    </Svg>
  )
}

export function IconDatabase({ size = 20, color = 'currentColor' }: IconProps) {
  return (
    <Svg {...stroke(color, size)}>
      <Ellipse cx="12" cy="5.5" rx="8" ry="3" />
      <Path d="M4 5.5V12c0 1.7 3.6 3 8 3s8-1.3 8-3V5.5M4 12v6.5c0 1.7 3.6 3 8 3s8-1.3 8-3V12" />
    </Svg>
  )
}

export function IconMenu({ size = 20, color = 'currentColor' }: IconProps) {
  return (
    <Svg {...stroke(color, size)}>
      <Path d="M4 6h16M4 12h16M4 18h16" />
    </Svg>
  )
}

export function IconMindmap({ size = 20, color = 'currentColor' }: IconProps) {
  return (
    <Svg {...stroke(color, size)}>
      <Circle cx="4.5" cy="12" r="2.5" />
      <Circle cx="18" cy="5" r="2.5" />
      <Circle cx="18" cy="12" r="2.5" />
      <Circle cx="18" cy="19" r="2.5" />
      <Path d="M6.8 11.2 15.5 6M7 12h8.5M6.8 12.8 15.5 18" />
    </Svg>
  )
}

export function IconKanban({ size = 20, color = 'currentColor' }: IconProps) {
  return (
    <Svg {...stroke(color, size)}>
      <Rect x="3" y="4" width="18" height="16" rx="2" />
      <Path d="M9 4v16M15 4v16" />
    </Svg>
  )
}

export function IconSettings({ size = 20, color = 'currentColor' }: IconProps) {
  return (
    <Svg {...stroke(color, size)}>
      <Circle cx="12" cy="12" r="3" />
      <Path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 19.4 9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
    </Svg>
  )
}

export function IconCopy({ size = 20, color = 'currentColor' }: IconProps) {
  return (
    <Svg {...stroke(color, size)}>
      <Rect x="9" y="9" width="12" height="12" rx="2" />
      <Path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </Svg>
  )
}

export function IconPaste({ size = 20, color = 'currentColor' }: IconProps) {
  return (
    <Svg {...stroke(color, size)}>
      <Rect x="8" y="2" width="8" height="4" rx="1" />
      <Path d="M8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2" />
    </Svg>
  )
}

export function IconCloud({ size = 20, color = 'currentColor' }: IconProps) {
  return (
    <Svg {...stroke(color, size)}>
      <Path d="M7 18h10a4 4 0 0 0 .5-7.97A5.5 5.5 0 0 0 7.1 8.5 4 4 0 0 0 7 18Z" />
    </Svg>
  )
}

export function IconCloudCheck({ size = 20, color = 'currentColor' }: IconProps) {
  return (
    <Svg {...stroke(color, size)}>
      <Path d="M7 18h10a4 4 0 0 0 .5-7.97A5.5 5.5 0 0 0 7.1 8.5 4 4 0 0 0 7 18Z" />
      <Path d="m9.2 13.2 1.8 1.8 3.6-3.6" />
    </Svg>
  )
}

export function IconCheck({ size = 20, color = 'currentColor' }: IconProps) {
  return (
    <Svg {...stroke(color, size)}>
      <Path d="m5 12 5 5L20 7" />
    </Svg>
  )
}
