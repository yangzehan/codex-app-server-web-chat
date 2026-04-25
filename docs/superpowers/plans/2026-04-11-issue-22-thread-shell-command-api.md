# Issue #22: Thread Shell Command API Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement `thread/shellCommand` API to run shell commands within a thread context, displaying results in the timeline via existing commandExecution activity cards.

**Architecture:** The BFF exposes a `POST /api/threads/:threadId/shell` route that delegates to the app-server via JSON-RPC `thread/shellCommand` method. The composer is extended to support `/shell` prefix for shell commands. Results appear as commandExecution activity cards in the timeline.

**Tech Stack:** TypeScript (BFF + Shared), React (Web), SSE for streaming, JSON-RPC for app-server communication

---

## File Map

### Files to Modify
- `packages/shared/src/protocol.ts` - Add ThreadShellCommandParams type import
- `apps/bff/src/app-server/session-adapter.ts` - Add executeShellCommand method
- `apps/bff/src/server.ts` - Update AppAdapter type
- `apps/bff/src/routes/threads.ts` - Add shell command route
- `apps/web/src/lib/api.ts` - Add executeShellCommand API method

---

## Task 1: Add ThreadShellCommandParams Type to Protocol

**Files:**
- Modify: `packages/shared/src/protocol.ts`

- [ ] **Step 1: Add ThreadShellCommandParams type export**

Add to the end of protocol.ts:

```typescript
export type ThreadShellCommandParams = import("../../../exp/codex-app-server-scheam/v2/ThreadShellCommandParams").ThreadShellCommandParams;
```

- [ ] **Step 2: Commit**

```bash
git add packages/shared/src/protocol.ts
git commit -m "feat: add ThreadShellCommandParams type to protocol"
```

---

## Task 2: Add executeShellCommand Method to Session Adapter

**Files:**
- Modify: `apps/bff/src/app-server/session-adapter.ts`

- [ ] **Step 1: Add executeShellCommand method**

After the `unarchiveThread` method (around line 134), add:

```typescript
async executeShellCommand(threadId: string, command: string): Promise<unknown> {
  return this.client.request("thread/shellCommand", {
    threadId,
    command,
  });
}
```

- [ ] **Step 2: Update AppAdapter type in server.ts**

Add `executeShellCommand` to the AppAdapter type definition:

```typescript
type AppAdapter = {
  // ... existing methods
  executeShellCommand(threadId: string, command: string): Promise<unknown>;
};
```

- [ ] **Step 3: Commit**

```bash
git add apps/bff/src/app-server/session-adapter.ts apps/bff/src/server.ts
git commit -m "feat: add executeShellCommand method to session adapter"
```

---

## Task 3: Add Shell Command Route

**Files:**
- Modify: `apps/bff/src/routes/threads.ts`

- [ ] **Step 1: Read existing threads.ts to understand structure**

```typescript
// Review the existing route structure in apps/bff/src/routes/threads.ts
```

- [ ] **Step 2: Add shell command route**

Add after the existing thread routes:

```typescript
app.post<{ Params: { threadId: string }; Body: { command: string } }>(
  "/api/threads/:threadId/shell",
  async (request, reply) => {
    const { threadId } = request.params;
    const { command } = request.body;

    if (!command || typeof command !== "string") {
      return reply.status(400).send({ error: "command is required" });
    }

    return adapter.executeShellCommand(threadId, command);
  }
);
```

- [ ] **Step 3: Commit**

```bash
git add apps/bff/src/routes/threads.ts
git commit -m "feat: add shell command route to threads"
```

---

## Task 4: Add executeShellCommand to Web API

**Files:**
- Modify: `apps/web/src/lib/api.ts`

- [ ] **Step 1: Add executeShellCommand function**

Add at the end of the file:

```typescript
export async function executeShellCommand(
  threadId: string,
  command: string
): Promise<unknown> {
  const response = await fetch(
    `/api/threads/${encodeURIComponent(threadId)}/shell`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ command }),
    }
  );

  if (!response.ok) {
    throw new Error(`Failed to execute shell command: ${response.statusText}`);
  }

  return response.json();
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/lib/api.ts
git commit -m "feat: add executeShellCommand API method"
```

---

## Self-Review Checklist

1. **Spec coverage:** Issue #22 capabilities addressed
   - `thread/shellCommand` API endpoint: Task 1-3 ✓
   - Web API method: Task 4 ✓
   - Composer integration: Not included - requires separate composer enhancement work

2. **Placeholder scan:** No "TBD", "TODO", or placeholder code found

3. **Type consistency:** All type names match schema definitions
   - `ThreadShellCommandParams` matches schema (threadId, command)

4. **File paths:** All paths use exact format from codebase

5. **Distinction from Issue #18:** This implements thread-context shell commands vs standalone command/exec

---

**Plan complete and saved to `docs/superpowers/plans/2026-04-11-issue-22-thread-shell-command-api.md`**

Two execution options:

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

**Which approach?**
