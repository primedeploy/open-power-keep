# Open Power Keep

Offline Google Keep clone. Electron + TypeScript + SQLite (better-sqlite3) + Tailwind v4, tuned for macOS Apple Silicon.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Run with renderer HMR |
| `npm run typecheck` | Check `src/main`, `src/preload` and `src/renderer` |
| `npm run build` | Typecheck + bundle into `out/` |
| `npm run dist` | arm64 `.dmg` in `dist/` |

## Structure

- `src/main/db.ts` — schema, FTS5, migrations, queries, `exportAll`/`importAll`
- `src/main/r2Sync.ts` — bidirectional sync of one JSON object in Cloudflare R2
- `src/main/ipc.ts` — handlers `notes:*`, `labels:*`, `diagrams:*`, `cloudSync:*`, `app:*`
- `src/main/menu.ts` — native menu (File: Export/Import/Sync, About: repository)
- `src/preload/index.ts` — `window.openKeep` API with contextIsolation
- `src/renderer/src` — React, Tailwind, components

Database at `~/Library/Application Support/Open Power Keep/open-keep.db` (WAL).

## Features

- Text and checklist notes, pin, archive, trash with restore
- Diagrams (flow, ER, mindmap) via React Flow
- 12 Keep-style colors, light/dark palette following the system theme
- Labels, full-text search (FTS5, prefix, accent-insensitive), drag to reorder
- **File** menu: Export JSON (⌘E), Import JSON (⌘I) — merges by id, idempotent — and Sync (bidirectional Cloudflare R2 object `open-power-keep.json`, about once a minute and after local edits)
- **About** menu: link to the repository

## Apple Silicon optimizations

- better-sqlite3 N-API arm64, no ABI recompilation
- SQLite: WAL, `synchronous=NORMAL`, `mmap_size=256MB`, `temp_store=MEMORY`
- Window with `vibrancy: sidebar`, `titleBarStyle: hiddenInset`, `backgroundThrottling: false`
- Build target `chrome130` / `node20`, `--arm64`-only packaging
- CSS column-based masonry to avoid per-card relayout
