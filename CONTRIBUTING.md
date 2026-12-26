# Contributing to Modern PR Reviewer

## Prerequisites

- Node.js 20+
- `pnpm`

## Setup & Commands

```bash
pnpm install
```

| Command | Description |
| :--- | :--- |
| `pnpm run typecheck` | TypeScript check (`tsc --noEmit`) |
| `pnpm run build` | Production minified bundle into `dist/` |
| `pnpm run build:dev` | Unminified dev bundle with sourcemaps and auto-reload `build-id.txt` |
| `pnpm test` | Run unit tests (`node --test tests/*.test.mjs`) |

## Loading in Edge / Chrome

1. Run `pnpm run build` (or `pnpm run build:dev` while iterating locally).
2. Open `edge://extensions` or `chrome://extensions`, enable **Developer mode**, and click **Load unpacked** -> `dist/`.
3. After code changes, run `pnpm run typecheck && pnpm test && pnpm run build` and reload the extension (dev builds auto-reload on rebuild).
