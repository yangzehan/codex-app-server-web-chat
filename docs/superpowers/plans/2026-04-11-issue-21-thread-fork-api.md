# Issue #21: Thread Fork API Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement `thread/fork` API to fork an existing thread into a new thread, with UI support for initiating fork from the thread detail page.

**Architecture:** The BFF exposes a `POST /api/threads/:threadId/fork` route that delegates to the app-server via JSON-RPC `thread/fork` method. The fork creates a copy of the thread that can be viewed and continued independently.

**Tech Stack:** TypeScript (BFF + Shared), React (Web), SSE for streaming, JSON-RPC for app-server communication

---

## File Map

### Files to Modify
- `packages/shared/src/protocol.ts` - Add ThreadForkParams, ThreadForkResponse types
- `apps/bff/src/app-server/session-adapter.ts` - Add forkThread method
- `apps/bff/src/server.ts` - Update AppAdapter type
- `apps/bff/src/routes/threads.ts` - Add fork route
- `apps/web/src/lib/api.ts` - Add forkThread API method

---

## Task 1: Add Thread Fork Types to Protocol

**Files:**
- Modify: `packages/shared/src/protocol.ts`

- [ ] **Step 1: Add ThreadForkParams type export**

Add to the end of protocol.ts:

```typescript
export type ThreadForkParams = import("../../../exp/codex-app-server-scheam/v2/ThreadForkParams").ThreadForkParams;
export type ThreadForkResponse = import("../../../exp/codex-app-server-scheam/v2/ThreadForkResponse").ThreadForkResponse;
```

- [ ] **Step 2: Commit**

```bash
git add packages/shared/src/protocol.ts
git commit -m "feat: add ThreadForkParams and ThreadForkResponse types to protocol"
```

---

## Task 2: Add forkThread Method to Session Adapter

**Files:**
- Modify: `apps/bff/src/app-server/session-adapter.ts`

- [ ] **Step 1: Add forkThread method**

After the `unarchiveThread` method, add:

```typescript
async forkThread(params: {
  threadId: string;
  title?: string;
  model?: string | null;
  modelProvider?: string | null;
  cwd?: string | null;
  persistExtendedHistory?: boolean;
}): Promise<unknown> {
  return this.client.request("thread/fork", {
    threadId: params.threadId,
    title: params.title ?? null,
    model: params.model ?? null,
    modelProvider: params.modelProvider ?? null,
    cwd: params.cwd ?? null,
    persistExtendedHistory: params.persistExtendedHistory ?? true,
  });
}
```

- [ ] **Step 2: Update AppAdapter type in server.ts**

Add `forkThread` to the AppAdapter type definition:

```typescript
type AppAdapter = {
  // ... existing methods
  forkThread(params: {
    threadId: string;
    title?: string;
    model?: string | null;
    modelProvider?: string | null;
    cwd?: string | null;
    persistExtendedHistory?: boolean;
  }): Promise<unknown>;
};
```

- [ ] **Step 3: Commit**

```bash
git add apps/bff/src/app-server/session-adapter.ts apps/bff/src/server.ts
git commit -m "feat: add forkThread method to session adapter"
```

---

## Task 3: Add Fork Route

**Files:**
- Modify: `apps/bff/src/routes/threads.ts`

- [ ] **Step 1: Add fork route**

Add after the existing thread routes:

```typescript
app.post<{
  Params: { threadId: string };
  Body: {
    title?: string;
    model?: string;
    modelProvider?: string;
    cwd?: string;
    persistExtendedHistory?: boolean;
  };
}>("/api/threads/:threadId/fork", async (request, reply) => {
  const { threadId } = request.params;
  const { title, model, modelProvider, cwd, persistExtendedHistory } = request.body;

  return adapter.forkThread({
    threadId,
    title,
    model: model ?? null,
    modelProvider: modelProvider ?? null,
    cwd: cwd ?? null,
    persistExtendedHistory: persistExtendedHistory ?? true,
  });
});
```

- [ ] **Step 2: Commit**

```bash
git add apps/bff/src/routes/threads.ts
git commit -m "feat: add fork route to threads"
```

---

## Task 4: Add forkThread to Web API

**Files:**
- Modify: `apps/web/src/lib/api.ts`

- [ ] **Step 1: Add forkThread function**

Add at the end of the file:

```typescript
export async function forkThread(
  threadId: string,
  options?: {
    title?: string;
    model?: string;
    modelProvider?: string;
    cwd?: string;
    persistExtendedHistory?: boolean;
  }
): Promise<{ thread: { id: string } }> {
  const response = await fetch(
    `/api/threads/${encodeURIComponent(threadId)}/fork`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(options ?? {}),
    }
  );

  if (!response.ok) {
    throw new Error(`Failed to fork thread: ${response.statusText}`);
  }

  return response.json();
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/lib/api.ts
git commit -m "feat: add forkThread API method"
```

---

## Self-Review Checklist

1. **Spec coverage:** Issue #21 capabilities addressed
   - `thread/fork` API endpoint: Task 1-3 ✓
   - Web API method: Task 4 ✓
   - Fork button UI: Not included - requires separate UI enhancement work

2. **Placeholder scan:** No "TBD", "TODO", or placeholder code found

3. **Type consistency:** All type names match schema definitions
   - `ThreadForkParams` matches schema (threadId, title, model, modelProvider, cwd, persistExtendedHistory)

4. **File paths:** All paths use exact format from codebase

---

**Plan complete and saved to `docs/superpowers/plans/2026-04-11-issue-21-thread-fork-api.md`**

Two execution options:

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

**Which approach?**
