# codex-app-server-webchat

Local single-user WebChat MVP for `codex app-server`.

The project is split into:

- `apps/bff`: Node.js BFF that starts `codex app-server`, speaks stdio JSON-RPC, normalizes rollout events, and serves HTTP/SSE routes.
- `apps/web`: React + Vite chat shell that renders a thread sidebar, ChatGPT-style timeline, collapsible activity cards, and a composer.
- `packages/shared`: shared protocol/view-model/UI-event types plus history/live projection helpers.

## Prerequisites

- Node.js 22+
- npm 11+
- a working `codex` binary on `PATH`

The BFF starts the local app-server with:

```bash
codex app-server --listen stdio://
```

## Install

```bash
npm install
```

## Run

Start both apps:

```bash
npm run dev
```

Or run them separately:

```bash
npm run dev -w apps/bff
npm run dev -w apps/web
```

Default ports:

- BFF: `http://localhost:8787`
- Web: Vite default dev port

## Verify

Run the full workspace test suite:

```bash
npm test --workspaces --if-present
```

Run the full workspace build:

```bash
npm run build
```

## Environment

Optional variables:

- `PORT`: BFF listen port. Default `8787`.
- `CODEX_BIN`: path to the `codex` binary. Default `codex`.
- `CODEX_APP_SERVER_LISTEN`: app-server transport. Default `stdio://`.
- `CODEX_MODEL`: default model surfaced in bootstrap metadata.

## API Surface

The BFF exposes:

- `GET /api/session/bootstrap`
- `GET /api/threads`
- `POST /api/threads`
- `GET /api/threads/:threadId`
- `POST /api/threads/:threadId/turns`
- `GET /api/threads/:threadId/stream`

The web app consumes the thread detail route plus the thread-scoped SSE stream and applies `UiEvent` deltas through the shared `applyLiveUiEvent()` projector.

## Generated Schema

Protocol truth lives in:

```text
exp/codex-app-server-scheam/
```

The shared package re-exports the generated request/response/notification types needed by the BFF and UI.

## Phase 1 Limits

- approvals are auto-declined in the BFF
- only the active thread is streamed to the browser
- no MCP, skills, or apps management UI yet
- thread timeline rendering is focused on `plan`, `reasoning`, `commandExecution`, `fileChange`, `error`, and fallback cards
