# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

```bash
npm run dev              # Electron + Vite concurrently (full desktop app)
npm run dev:main         # Compile Electron main process + launch
npm run dev:renderer     # Vite dev server only (port 5173)
npm run build            # Production build (renderer + main)
npm test                 # Vitest once
npm run test:watch       # Vitest watch mode
```

**Browser-only dev (no Electron):** Start `node server.js` (Express on port 3456), then `npm run dev:renderer`. Vite proxies `/api` to the Express server. The renderer detects the missing Electron preload and falls back to `fetch()` calls.

## Architecture

### Dual Runtime Modes

This project supports two runtimes that share one frontend:

1. **Electron Desktop** — Main process (`src/main/`) uses IPC to communicate with the renderer via `contextBridge` (`src/preload/index.ts`). SQLite via sql.js WASM. System tray, notifications, scheduler.

2. **Standalone Browser** — `server.js` at the repo root is a self-contained Express server that duplicates the full API surface as REST endpoints. Used for development. The renderer HTTP shim (`src/renderer/http/index.ts`) mirrors the Electron preload API using `fetch()`.

### Electron Communication

```
Renderer (React)  →  ipcRenderer.invoke('channel', params)
                          ↓
Preload (contextBridge) exposes window.stockApi.*
                          ↓
Main Process IPC handlers (src/main/ipc/*.handler.ts)
                          ↓
Services (src/main/services/*.service.ts) → DAOs → sql.js
```

Push messages (main → renderer): `eventBus` emits → `win.webContents.send('push:*')` → preload listens via `ipcRenderer.on`.

### Backend Service Architecture

| Layer | Location | Role |
|-------|----------|------|
| IPC Handlers | `src/main/ipc/` | Wire IPC channels to services |
| Services | `src/main/services/` | Business logic (singletons) |
| Adapters | `src/main/adapters/` | Data source abstraction (`IMarketDataAdapter` → Sina, EastMoney) |
| DAOs | `src/main/db/dao/` | SQLite queries wrapped as prepared statements |
| Event Bus | `src/main/utils/event-bus.ts` | In-process pub/sub for quote updates and alert triggers |

`server.js` duplicates the service logic inline as a single-file Express app (same SQLite schema, same indicator calculations, same Sina API scraping).

### Frontend Structure

```
src/renderer/
  main.tsx              Entry point — mounts App, loads HTTP shim
  App.tsx               Root component — page-based routing via useState (no React Router)
  pages/                Dashboard, StockDetail, AlertCenter, Settings
  components/
    charts/             ECharts charts (Candlestick + MACD + KDJ + RSI)
    analysis/           Analysis cards (RecommendationCard, SignalSummary, etc.)
  stores/               Zustand stores (stock, market, alert, ui)
  hooks/                useMarketData, useKlineData, useAnalysis
  http/index.ts         fetch()-based API client for browser dev mode
  global.d.ts           window.stockApi type declarations
  styles/globals.css    Tailwind + custom dark theme HSL variables
```

**Routing:** `App.tsx` uses `useState<'dashboard' | 'detail' | 'alerts' | 'settings'>` for page navigation. No React Router.

**State management:** Zustand stores in `src/renderer/stores/`. Quotes are polled every 5 seconds via `useMarketData` hook and merged into the store immutably.

**Charts:** All charts use ECharts via `echarts-for-react` with dark theme, `notMerge` + `lazyUpdate`. Candlestick shows MA5/10/20/60 overlays with volume sub-chart. MACD/KDJ/RSI show indicator sub-charts.

### Shared Types

`src/shared/types/` — TypeScript interfaces shared between main and renderer. Key types: `Stock`, `QuoteSnapshot`, `KlineData`, `MACDResult`, `KDJResult`, `RsiResult`, `AllIndicatorResults`, `StockAnalysis`, `AlertRule`, `AlertLog`, `IPC_CHANNELS` (23 channels), `PUSH_CHANNELS` (5 channels).

### Technical Indicators & Analysis

`indicator-engine.service.ts` computes MACD (12/26/9), KDJ (9/3/3), RSI (6/12/24), Bollinger (20,2), MA (5/10/20/60), VolumeMA (5/10). `analysis-engine.service.ts` produces a 0-100 weighted score: Trend 25%, MACD 20%, KDJ 15%, RSI 15%, Volume 10%, Bollinger 10%, Support/Resistance 5%.

### Key Constraints

- `contextIsolation: true`, `nodeIntegration: false` — all IPC goes through preload only
- sina.com.cn is the primary data source (GBK-encoded, no WebSocket — polling only)
- Vite config root is `src/renderer` (not project root)
- The renderer source directory `http/` was renamed from `api/` to avoid Vite proxy path collision with `/api` backend routes
- `server.js` is a standalone Express server used for development; it is NOT used in the packaged Electron app
