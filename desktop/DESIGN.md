# Color system

Open Power Keep has two independent color layers. The chrome follows the app theme. A note stores a palette id, and the renderer picks the light or dark hex for that id when it paints.

## Theme

The theme mode is `light`, `dark`, or `system`. It lives in the `theme_mode` setting on this machine. It is not part of a note and it is not part of the backup snapshot.

`system` is the default. The main process writes the mode into Electron `nativeTheme.themeSource`. The resolved appearance is whatever `nativeTheme.shouldUseDarkColors` reports: `dark` or `light`. That value is sent to the renderer on `app:theme-changed`.

The renderer stores the resolved theme and does two things:

- toggles the `dark` class on `document.documentElement`, which switches Tailwind `dark:` utilities
- sets `color-scheme` to the same value, so form controls and the scrollbar match

The window background is the same pair as the default note: `#ffffff` in light, `#202124` in dark. It is applied when the window opens and again when the mode changes, so a resize does not flash the opposite color.

## Note palette

A note stores `color` as an id string, defaulting to `default`. The hex is never written to the database. `NOTE_COLORS` in `src/shared/types.ts` is the only map from id to paint.

| id | Light | Dark |
| --- | --- | --- |
| `default` | `#ffffff` | `#202124` |
| `coral` | `#faafa8` | `#77172e` |
| `peach` | `#f39f76` | `#692b17` |
| `sand` | `#fff8b8` | `#7c4a03` |
| `mint` | `#e2f6d3` | `#264d3b` |
| `sage` | `#b4ddd3` | `#0c625d` |
| `fog` | `#d4e4ed` | `#256377` |
| `storm` | `#aeccdc` | `#284255` |
| `dusk` | `#d3bfdb` | `#472e5b` |
| `blossom` | `#f6e2dd` | `#6c394f` |
| `clay` | `#e9e3d4` | `#4b443a` |
| `chalk` | `#efeff1` | `#3c3f43` |

`colorValue(id, theme)` returns the hex for the resolved theme. An unknown id uses `default`.

`borderValue(id, theme)` is `transparent` for every id except `default`. The default note would disappear into the window, so it gets a hairline: `#dadce0` in light, `#5f6368` in dark.

The card, the editor, and the composer paint their background from `colorValue`. The card and the editor also set the border from `borderValue`. Note text does not get its own color. It inherits the chrome foreground, near-black in light and near-white in dark, on top of the swatch.

The picker shows the twelve swatches in the resolved theme. The selected swatch is marked with a blue ring (`border-blue-500`, `ring-blue-500/40`). The picker surface itself is chrome: white / `neutral-800`, not a note color.

## Chrome

Chrome is Tailwind, not the note palette. The shell is `bg-white` / `dark:bg-neutral-900` with `text-neutral-900` / `dark:text-neutral-100`.

| Role | Light | Dark |
| --- | --- | --- |
| Window and default note | `#ffffff` | `#202124` |
| App shell | white | `neutral-900` |
| Foreground | `neutral-900` | `neutral-100` |
| Muted text | `neutral-500` | `neutral-500` |
| Sidebar selection | `yellow-200/70` | `yellow-300/20` on `yellow-100` text |
| Selected swatch | `blue-500` | `blue-500` |
| Pinned pin | `blue-600` | `blue-400` |
| Hover scrim | `black/5`–`black/10` | `white/10`–`white/15` |
| Editor scrim | `black/40` | `black/40` |

The sidebar uses macOS vibrancy (`vibrancy: 'sidebar'`). Its fills are translucent on purpose so the system material shows through. Do not give the sidebar an opaque note color.

Labels on a card use a scrim, `bg-black/10` / `dark:bg-white/15`, so they stay readable on every swatch.

## Diagrams

Diagram color is not the note palette. A shape stores a hex on the node (`data.color`). Flow shapes fall back to `#f6effc`. A mind map root starts at `#7c3aed`. New branches cycle `BRANCH_COLORS`: orange, yellow, green, cyan, blue, violet, pink, red. Those hexes are saved inside the diagram JSON and do not change when the app theme changes.

## Rules

- Persist a note color as an id. Resolve the hex at paint time from the current theme.
- Keep the light and dark hex for one id as a pair. Changing one side without the other makes that swatch unreadable in one theme.
- Unknown ids render as `default`. Do not invent a hex in the component.
- Only `default` gets a visible border.
- Theme mode stays on the machine. Sync and JSON export do not carry it.
- Do not reuse `NOTE_COLORS` for diagrams, and do not reuse diagram hexes for notes.
