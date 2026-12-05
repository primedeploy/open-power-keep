# Open Power Keep (Mobile)

Offline Google Keep–style notes for iOS and Android. This Expo app is the mobile companion to the [desktop Electron app](https://github.com/primedeploy/open-power-keep): same note colors, SQLite schema, JSON backup, and Cloudflare R2 clip object.

| | |
| --- | --- |
| **Stack** | Expo SDK 58, React Native 0.88, React 19.3, TypeScript, Expo Router, Zustand, expo-sqlite |
| **Package** | `com.primedeploy.openpowerkeep` |
| **Scheme** | `openpowerkeep://` |
| **License** | MIT |

## Features

- **Notes** — text and checklist notes, pin, archive, trash with restore, labels, Keep-style 12-color palette
- **Search** — SQLite FTS5 when available
- **Kanban** — To Do, Doing, Frozen, Done
- **Diagrams** — flow shapes, database tables, and mind maps, stored in the same JSON as desktop
- **Theme** — light, dark, or system; stored on the device only (not in backups)
- **Backup** — export / import `open-power-keep.json` (merge by id)
- **Shared clip** — copy selected text to Cloudflare R2 (`open-power-keep-clip.json`, 10-minute TTL, same object as desktop). Without R2 credentials, copy and paste stay on the device
- **Responsive layout** — on a phone in portrait, notes become a single column and Kanban columns stack as rows

A light-green cloud-check icon in the header means R2 is configured. Tap it to open Backup.

## Requirements

- Node.js 20+
- Yarn (this repo has `yarn.lock`) or npm
- A **development build** — Expo Go is not enough. Native modules include `expo-sqlite`, `expo-secure-store`, `expo-clipboard`, and `expo-crypto`
- Android Studio (Android) and/or Xcode (iOS)

Always add Expo packages with:

```bash
npx expo install <package>
```

That resolves versions compatible with SDK 58. Do not use `yarn add` / `npm add` for Expo or React Native modules.

## Commands

| Command | What it does |
| --- | --- |
| `yarn start` | Metro + Expo Dev Client |
| `yarn android` | Native debug build and install (`expo run:android`) |
| `yarn ios` | Native debug build and install (`expo run:ios`) |
| `yarn web` | Web (limited; SQLite WAL may be unavailable) |
| `yarn lint` | ESLint (`expo lint`) |
| `yarn typecheck` | `tsc --noEmit` |
| `npx expo-doctor` | Dependency and config diagnostics |
| `npx expo install --fix` | Align package versions with the SDK |

First run on a device or emulator:

```bash
yarn install
yarn android   # or yarn ios
```

Cloud builds and OTA updates: `npx eas-cli@latest build` / `eas submit` / `eas update`. See [Expo EAS](https://docs.expo.dev/eas/).

On launch, a release build checks for an EAS Update. If one is available it downloads, applies, and reloads. If none exists (or the app is a debug/dev client), it continues with the current bundle.

## Project structure

```
src/
  app/              Expo Router screens (file-based routes)
    (app)/          Drawer: notes, archive, trash, labels, kanban, diagrams, settings
    compose.tsx     New note
    note/[id].tsx   Edit note
    diagram/[id].tsx Diagram viewer
  components/       UI (notes grid, drawer, clip bar, editors)
  db/               SQLite schema, queries, JSON backup
  lib/              R2 SigV4 clip + export/import
  stores/           Zustand (notes, kanban, diagrams, theme, R2, selection)
  theme/            Chrome tokens + note color ids
  shared/           Types shared conceptually with desktop
  hooks/            Portrait phone stacking
```

Routes live only under `src/app/`. Non-route code stays outside it. Import with the `@/` alias (`src/`).

`ios/` and `android/` are generated (Continuous Native Generation). Configure native behavior in `app.json` and config plugins — do not hand-edit those folders.

Local database: `open-keep.db` (WAL when the platform allows it). R2 access keys are stored in the OS secure store, not in SQLite.

## Cloudflare R2 clip

Settings → Backup. You need:

- Cloudflare **Account ID**
- R2 **bucket** name
- R2 **Access Key ID** and **Secret Access Key** (Object Read & Write from **R2 → Manage API Tokens**, not a Cloudflare API token)

The app reads and writes `open-power-keep-clip.json` in that bucket — the same key as desktop. After a successful Save, Settings closes.

Without credentials, Copy still copies the current selection to the local clip, and Paste reads it back. No error dialogs.

This is **not** the full notes snapshot sync (`open-power-keep.json`) that desktop runs about once a minute. Mobile shares the clip object and JSON export/import.

## Color system

Two independent layers (same rules as desktop; details in [`DESIGN.MD`](./DESIGN.MD)):

1. **Chrome** — app shell, follows light / dark / system
2. **Note palette** — a note stores a color **id** (`default`, `coral`, `peach`, …). Hex is resolved at paint time from the current theme. Only `default` gets a hairline border.

Theme mode is a local setting. Sync and JSON export do not include it.

## Compared with desktop

| | Desktop | Mobile |
| --- | --- | --- |
| Notes, labels, archive, trash | Yes | Yes |
| Kanban | Yes | Yes |
| Diagram canvas | React Flow | Flow, database, and mind map on a scrollable board |
| R2 clip (`open-power-keep-clip.json`) | Yes | Yes |
| Bidirectional notes snapshot on R2 | Yes | Not yet |
| JSON export / import | Yes | Yes |

## Docs for contributors

Expo APIs change every SDK. Before touching Expo, EAS, or React Native, read:

1. The `expo` major version in `package.json` (currently **58**)
2. [https://docs.expo.dev/versions/v58.0.0/](https://docs.expo.dev/versions/v58.0.0/)
3. [https://docs.expo.dev/llms.txt](https://docs.expo.dev/llms.txt)

Also see [`AGENTS.md`](./AGENTS.md) and [`DESIGN.MD`](./DESIGN.MD).

## License

MIT. See [LICENSE](./LICENSE).
