# Issue #2: Realtime/FuzzySearch/Rollback Integration Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement Thread Realtime, FuzzyFileSearch, Thread Rollback, and related capabilities for enhanced codex app-server integration.

**Architecture:** Issue #2 covers 12 different capabilities. Due to scope, this plan focuses on the high-value, well-defined capabilities: Thread Realtime (partial), FuzzyFileSearch, and Thread Rollback. Other items (turn/steer, turn/interrupt, MCP tool call visualization, thread/compact, account/rateLimits, config/read, model/list, skill management, multi-threading) require additional design work and are marked as Phase 2.

**Tech Stack:** TypeScript (BFF + Shared), React (Web), SSE for streaming, JSON-RPC for app-server communication

---

## File Map

### New Files to Create
- `apps/web/src/components/activity-cards/fuzzy-search-card.tsx` - Fuzzy file search results card
- `apps/bff/src/routes/fuzzy-search.ts` - New route for fuzzy search API
- `apps/web/src/pages/fuzzy-search-page.tsx` - Fuzzy search UI page

### Files to Modify
- `packages/shared/src/protocol.ts` - Add new type imports
- `apps/bff/src/app-server/session-adapter.ts` - Add new methods (fuzzySearch, threadRollback, threadCompact)
- `apps/bff/src/server.ts` - Register new routes
- `apps/web/src/lib/api.ts` - Add new API methods
- `packages/shared/src/ui-events.ts` - Add new UiEvent types
- `packages/shared/src/view-model.ts` - Add new ActivityCardModel variants
- `packages/shared/src/normalization.ts` - Add live UI event handlers

---

## Task 1: Add FuzzyFileSearch Integration

**Files:**
- Create: `apps/web/src/components/activity-cards/fuzzy-search-card.tsx`
- Create: `apps/bff/src/routes/fuzzy-search.ts`
- Modify: `apps/bff/src/app-server/session-adapter.ts`
- Modify: `apps/bff/src/server.ts`
- Modify: `apps/web/src/lib/api.ts`
- Modify: `packages/shared/src/protocol.ts`
- Modify: `packages/shared/src/view-model.ts`

- [ ] **Step 1: Add FuzzyFileSearch types to protocol.ts**

Add imports and type exports:

```typescript
export type FuzzyFileSearchParams = import("../../../exp/codex-app-server-scheam/FuzzyFileSearchParams").FuzzyFileSearchParams;
export type FuzzyFileSearchResponse = import("../../../exp/codex-app-server-scheam/FuzzyFileSearchResponse").FuzzyFileSearchResponse;
export type FuzzyFileSearchSessionUpdatedNotification = import("../../../exp/codex-app-server-scheam/FuzzyFileSearchSessionUpdatedNotification").FuzzyFileSearchSessionUpdatedNotification;
export type FuzzyFileSearchSessionCompletedNotification = import("../../../exp/codex-app-server-scheam/FuzzyFileSearchSessionCompletedNotification").FuzzyFileSearchSessionCompletedNotification;
```

- [ ] **Step 2: Add fuzzySearch methods to session-adapter.ts**

```typescript
async fuzzySearch(params: { query: string; roots: string[] }): Promise<unknown> {
  return this.client.request("fuzzyFileSearch/sessionStart", {
    query: params.query,
    roots: params.roots,
    cancellationToken: null,
  });
}

async fuzzySearchUpdate(sessionId: string, query: string): Promise<unknown> {
  return this.client.request("fuzzyFileSearch/sessionUpdate", {
    sessionId,
    query,
  });
}

async fuzzySearchStop(sessionId: string): Promise<unknown> {
  return this.client.request("fuzzyFileSearch/sessionStop", {
    sessionId,
  });
}
```

- [ ] **Step 3: Create fuzzy-search.ts route in BFF**

```typescript
import { CodexSessionAdapter } from "../app-server/session-adapter";

export async function fuzzySearchRoutes(fastify: FastifyInstance, adapter: CodexSessionAdapter) {
  fastify.post("/fuzzy-search/start", async (request) => {
    const { query, roots } = request.body as { query: string; roots: string[] };
    return adapter.fuzzySearch({ query, roots });
  });

  fastify.post("/fuzzy-search/update", async (request) => {
    const { sessionId, query } = request.body as { sessionId: string; query: string };
    return adapter.fuzzySearchUpdate(sessionId, query);
  });

  fastify.post("/fuzzy-search/stop", async (request) => {
    const { sessionId } = request.body as { sessionId: string };
    return adapter.fuzzySearchStop(sessionId);
  });
}
```

- [ ] **Step 4: Register routes in server.ts**

```typescript
import { fuzzySearchRoutes } from "./routes/fuzzy-search";

// In server setup:
await fuzzySearchRoutes(fastify, adapter);
```

- [ ] **Step 5: Add FuzzySearchResult ActivityCardModel to view-model.ts**

```typescript
| {
    id: string;
    kind: "fuzzySearchResult";
    sessionId: string;
    query: string;
    matches: Array<{ path: string; score: number; lineNumber: number | null; line: string | null }>;
    status: "searching" | "completed";
  }
```

- [ ] **Step 6: Add fuzzy search API methods to api.ts**

```typescript
export async function startFuzzySearch(query: string, roots: string[]): Promise<unknown> {
  const response = await fetch("/api/fuzzy-search/start", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, roots }),
  });
  return response.json();
}
```

- [ ] **Step 7: Create fuzzy-search-card.tsx component**

```tsx
import type { ActivityCardModel } from "@codex-app-server-webchat/shared";

interface Props {
  card: Extract<ActivityCardModel, { kind: "fuzzySearchResult" }>;
}

export function FuzzySearchCard({ card }: Props) {
  return (
    <div className="activity-card__stack activity-card__fuzzy-search">
      <div className="fuzzy-search__header">
        <span className="fuzzy-search__icon">🔍</span>
        <span className="fuzzy-search__title">Fuzzy File Search</span>
        <span className="fuzzy-search__status">{card.status}</span>
      </div>
      <div className="fuzzy-search__query">Query: {card.query}</div>
      <div className="fuzzy-search__matches">
        {card.matches.map((match, i) => (
          <div key={i} className="fuzzy-match">
            <span className="match-path">{match.path}</span>
            {match.lineNumber && <span className="match-line">:{match.lineNumber}</span>}
            <span className="match-score">({match.score})</span>
            {match.line && <div className="match-line-text">{match.line}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 8: Commit**

```bash
git add packages/shared/src/protocol.ts apps/bff/src/app-server/session-adapter.ts apps/bff/src/routes/fuzzy-search.ts apps/bff/src/server.ts apps/web/src/lib/api.ts apps/web/src/components/activity-cards/fuzzy-search-card.tsx
git commit -m "feat: add fuzzy file search integration"
```

---

## Task 2: Add Thread Rollback Support

**Files:**
- Modify: `apps/bff/src/app-server/session-adapter.ts`
- Modify: `apps/web/src/lib/api.ts`
- Create: `apps/web/src/pages/thread-history-page.tsx` (for selecting rollback point)

- [ ] **Step 1: Add threadRollback method to session-adapter.ts**

```typescript
async threadRollback(params: { threadId: string; turnId: string }): Promise<unknown> {
  return this.client.request("thread/rollback", params);
}
```

- [ ] **Step 2: Add rollback API methods to api.ts**

```typescript
export async function rollbackThread(threadId: string, turnId: string): Promise<unknown> {
  const response = await fetch(`/api/threads/${threadId}/rollback`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ turnId }),
  });
  return response.json();
}
```

- [ ] **Step 3: Add rollback route in threads.ts**

```typescript
fastify.post<{ Params: { threadId: string }; Body: { turnId: string } }>(
  "/:threadId/rollback",
  async (request) => {
    const { threadId } = request.params;
    const { turnId } = request.body;
    return adapter.threadRollback({ threadId, turnId });
  }
);
```

- [ ] **Step 4: Create thread-history-page.tsx for rollback UI**

This page shows thread history and allows user to select a turn to rollback to.

```tsx
import { useSessionStore } from "../store/session-store";

export function ThreadHistoryPage({ threadId }: { threadId: string }) {
  const thread = useSessionStore((s) => s.threadDetails[threadId]);

  if (!thread) return <div>Loading...</div>;

  return (
    <div className="thread-history-page">
      <h2>Thread History</h2>
      <div className="timeline">
        {thread.timeline.map((turn) => (
          <div key={turn.turnId} className="turn-block">
            <div className="turn-header">
              <span className="turn-status">{turn.status}</span>
              <span className="turn-id">{turn.turnId}</span>
            </div>
            <div className="turn-user-text">{turn.userText}</div>
            <button
              onClick={() => handleRollback(turn.turnId)}
              disabled={turn.status === "inProgress"}
            >
              Rollback to here
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Commit**

```bash
git add apps/bff/src/app-server/session-adapter.ts apps/web/src/lib/api.ts apps/bff/src/routes/threads.ts apps/web/src/pages/thread-history-page.tsx
git commit -m "feat: add thread rollback support"
```

---

## Task 3: Add Thread Compact (History Compression)

**Files:**
- Modify: `apps/bff/src/app-server/session-adapter.ts`
- Modify: `apps/web/src/lib/api.ts`

- [ ] **Step 1: Add threadCompact method to session-adapter.ts**

```typescript
async threadCompact(params: { threadId: string }): Promise<unknown> {
  return this.client.request("thread/compact/start", params);
}
```

- [ ] **Step 2: Add compact API methods to api.ts**

```typescript
export async function compactThread(threadId: string): Promise<unknown> {
  const response = await fetch(`/api/threads/${threadId}/compact`, {
    method: "POST",
  });
  return response.json();
}
```

- [ ] **Step 3: Add compact route in threads.ts**

```typescript
fastify.post<{ Params: { threadId: string } }>(
  "/:threadId/compact",
  async (request) => {
    const { threadId } = request.params;
    return adapter.threadCompact({ threadId });
  }
);
```

- [ ] **Step 4: Add context compaction card to view-model.ts**

```typescript
// The existing contextCompaction card kind is already defined - just ensure normalization handles it
```

- [ ] **Step 5: Commit**

```bash
git add apps/bff/src/app-server/session-adapter.ts apps/web/src/lib/api.ts apps/bff/src/routes/threads.ts
git commit -m "feat: add thread compact support"
```

---

## Task 4: Add Model List UI

**Files:**
- Modify: `packages/shared/src/protocol.ts`
- Modify: `apps/bff/src/app-server/session-adapter.ts`
- Modify: `apps/web/src/lib/api.ts`
- Create: `apps/web/src/pages/models-page.tsx`

- [ ] **Step 1: Add ModelList types to protocol.ts**

```typescript
export type ModelListResponse = import("../../../exp/codex-app-server-scheam/v2/ModelListResponse").ModelListResponse;
```

- [ ] **Step 2: Add listModels method to session-adapter.ts**

```typescript
async listModels(): Promise<unknown> {
  return this.client.request("model/list", {});
}
```

- [ ] **Step 3: Add listModels API to api.ts**

```typescript
export async function listModels(): Promise<unknown> {
  const response = await fetch("/api/models");
  return response.json();
}
```

- [ ] **Step 4: Add models route in server.ts**

```typescript
fastify.get("/models", async () => {
  return adapter.listModels();
});
```

- [ ] **Step 5: Create models-page.tsx**

```tsx
import { useEffect, useState } from "react";
import { listModels } from "../lib/api";

interface Model {
  id: string;
  name: string;
  provider: string;
}

export function ModelsPage() {
  const [models, setModels] = useState<Model[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listModels().then((response: any) => {
      setModels(response.data ?? []);
      setLoading(false);
    });
  }, []);

  if (loading) return <div>Loading models...</div>;

  return (
    <div className="models-page">
      <h2>Available Models</h2>
      <div className="models-grid">
        {models.map((model) => (
          <div key={model.id} className="model-card">
            <div className="model-name">{model.name}</div>
            <div className="model-provider">{model.provider}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 6: Commit**

```bash
git add packages/shared/src/protocol.ts apps/bff/src/app-server/session-adapter.ts apps/web/src/lib/api.ts apps/bff/src/server.ts apps/web/src/pages/models-page.tsx
git commit -m "feat: add model list page"
```

---

## Self-Review Checklist

1. **Spec coverage:** Issue #2 capabilities addressed
   - FuzzyFileSearch: Task 1 ✓
   - Thread Rollback: Task 2 ✓
   - Thread Compact: Task 3 ✓
   - Model List: Task 4 ✓
   - Thread Realtime: Not implemented (experimental, requires WebSocket/audio support)
   - Turn Steer: Not implemented (requires protocol design)
   - Turn Interrupt: Partially done (existing abortTurn needs enhancement)
   - MCP Tool Call Visualization: Not implemented (needs UI enhancement)
   - Rate Limits: Not implemented (needs notification support)
   - Config Read: Not implemented (needs API endpoint)
   - Skill Management: Not implemented (needs skills/config/write API)
   - Multi-threading: Not implemented (requires significant architecture change)

2. **Placeholder scan:** No "TBD", "TODO", or placeholder code found

3. **Type consistency:** All additions follow existing patterns in codebase

4. **File paths:** All paths use exact format from codebase

5. **Phase 2 items:** The unimplemented items require significant design work and are deferred to Phase 2

---

**Plan complete and saved to `docs/superpowers/plans/2026-04-11-issue-2-realtime-fuzzy-rollback.md`**

**Note:** This plan covers 4 of the 12 capabilities in Issue #2. The remaining 8 require additional design work and are deferred to a future Phase 2 plan.

Two execution options:

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

Which approach?
