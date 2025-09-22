# Genesis Ops Console – Project Context

## Snapshot
- Branch `mission-detail-lineage` @ `4064b70`; working tree currently clean.
- React 19 + TypeScript + Vite app with React Router, Tailwind, Framer Motion, Lucide icons.
- State handled by Zustand stores with React Query reserved for async expansion; MSW-backed mock API seeds 15 missions, 15 datasets, and a 12-node pipeline.
- Realtime simulation in `src/mocks/mockServer.ts` drives mission progress, log generation, and lineage graph refreshes for the UI.

## Current Initiative
- Deepen cross-surface lineage: mission detail tabs, dataset drawer insights, and pipeline overlays all consume shared lineage stores.
- Keep mock domain artifacts (`src/mocks/dataGenerator.ts`) aligned so missions, datasets, and pipeline nodes reference one another consistently.
- Polish operator workflows: tighter mission creation UX, dataset quick actions, and pipeline-to-mission handoffs.

## Feature Surfaces

### Overview dashboard (`src/components/Overview.tsx`)
- Landing page summarises mission totals, success rate, and failures with quick navigation cards.
- Pulls live mission stats from the store so it reflects simulation updates without extra fetches.

### Mission control (`src/components/missions/`)
- `MissionPage.tsx` renders split view: `MissionList` with filters/stats and `MissionDetailPanel` tabs (Overview · Lineage · Logs).
- `CreateMissionModal.tsx` offers validated mission authoring with agent, priority, and goal presets.
- `LogPanel.tsx` streams terminal-style logs per mission, supports level filtering, auto-scroll toggles, and download/clear actions.
- `MissionLineageTab.tsx` uses React Flow to visualise inputs, pipeline scope, outputs, and downstream impacts with deep links to datasets and pipeline nodes.
- `useRealtimeUpdates.ts` subscribes to mock events so status changes and new logs hydrate the active mission immediately.

### Dataset catalog (`src/components/datasets/`)
- `DatasetTable.tsx` drives catalog search, health filtering, sortable columns, freshness stats, and CSV export.
- `DatasetDetailPanel.tsx` surfaces owner metadata, quick actions to jump to pipeline or latest mission, and lineage details (producer mission, upstream/downstream neighbours, version history).

### Pipeline view (`src/components/pipeline/PipelineDAG.tsx`)
- Renders the generated DAG with custom nodes, minimap, zoom controls, and status-coloured edges.
- Overlays active missions on nodes (`missionOverlayByNode`) and exposes a mission activity sidebar for the selected node.
- Integrates lineage graph metadata so clicking nodes can cross-link into related missions or datasets.

### Genesis chat (`src/components/chat/ChatInterface.tsx`)
- Slack-inspired panel with slash commands, quick prompts, markdown/Prism rendering, and transcript export.
- Zustand store simulates assistant typing states and delivery lifecycle (`sending → sent → delivered`).

## Domain & Data Simulation (`src/mocks/`)
- `dataGenerator.ts` composes mission blueprints, pipeline node definitions, dataset metadata, lineage maps, and realistic log messages via Faker.
- `mockServer.ts` maintains singleton state, updates mission health/durations, recalculates dataset freshness, and emits `mission_status_changed` / `new_log_entry` events to subscribers.
- Lineage data shipped as: mission lineage (intent vs execution outputs), dataset lineage (upstream/downstream + version history), and a consolidated graph for global analysis.

## State & Real-time Architecture (`src/stores/`)
- `missionStore.ts` holds missions, selection, filters, and expose CRUD + status mutation helpers.
- `datasetStore.ts`, `pipelineStore.ts`, `logStore.ts`, `chatStore.ts`, and `lineageStore.ts` mirror the same pattern with cached lookups and optimistic UI updates.
- Stores lazily load data on selection (e.g., lineage lookups, pipeline fetch) and memoise results to avoid repeat network hits against the mock server.

## UI System & Layout
- `src/components/shared/Layout.tsx` provides responsive shell with sidebar navigation, top bar notifications, and mobile slide-out handling.
- Tailwind config (`tailwind.config.js`) defines Genesis brand palette plus semantic utilities; `src/index.css` sets CSS variables, dark-mode surface tokens, and utility classes (`btn-primary`, `card`, etc.).
- Component library includes badges, status pills, and iconography consistent across views; Framer Motion ready for transitions where needed.

## Testing & Tooling
- Vitest + Testing Library stack with existing suites under `src/components/shared/__tests__/`, `src/lib/__tests__/`, and `src/stores/__tests__/` (mission store behaviours, StatusBadge rendering, ErrorBoundary).
- Enforced linting via ESLint 9 + TypeScript ESLint, Prettier formatting, and strict TSconfig (`tsconfig.json` + `tsconfig.app.json`).
- npm scripts: `dev`, `build` (tsc build step + vite), `lint`, `test`, `test:run`, `test:coverage`, `preview`.

## Operational Notes
- Filters for missions/datasets trigger immediate refetches; consider debounce if backend latency becomes real.
- Lineage store caches per-entity responses—clear manually if hot-reloading mock data to avoid stale references.
- Realtime simulation relies on `setInterval`; pause or guard in tests if new suites are added around mission lifecycle logic.

_Last refreshed: `2025-09-19` session continuing lineage integration work._
