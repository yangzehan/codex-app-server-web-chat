# Issue #18: Standalone Command Execution API & Additional APIs Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement standalone command execution APIs (`command/exec`, `command/exec/write`, `command/exec/terminate`, `command/exec/resize`), feedback upload, git diff to remote, and external agent config detection/import APIs.

**Architecture:** This is a multi-subsystem plan covering: (1) Standalone command execution with streaming output, (2) Feedback upload, (3) Git operations, (4) External agent config APIs. Each subsystem is self-contained and independently testable.

**Tech Stack:** TypeScript (BFF + Shared), React (Web), SSE for streaming, JSON-RPC for app-server communication

---

## File Map

### New Files to Create
- `apps/bff/src/routes/command-exec.ts` - Command execution API routes
- `apps/bff/src/routes/feedback.ts` - Feedback upload route
- `apps/bff/src/routes/external-agent.ts` - External agent config routes
- `apps/web/src/pages/command-exec-page.tsx` - Standalone command execution UI
- `apps/web/src/components/terminal-card.tsx` - Terminal output display component

### Files to Modify
- `packages/shared/src/protocol.ts` - Add Command Exec, Feedback, Git, ExternalAgent types
- `apps/bff/src/app-server/session-adapter.ts` - Add command exec methods
- `apps/bff/src/server.ts` - Register new routes and update AppAdapter type
- `apps/bff/src/app-server/event-normalizer.ts` - Handle command/exec/outputDelta notifications
- `apps/web/src/lib/api.ts` - Add command exec API methods

---

## Task 1: Add Command Exec and Related Types to Protocol

**Files:**
- Modify: `packages/shared/src/protocol.ts`

- [ ] **Step 1: Add Command Exec types to protocol.ts**

Add to the end of protocol.ts:

```typescript
export type CommandExecParams = import("../../../exp/codex-app-server-scheam/v2/CommandExecParams").CommandExecParams;
export type CommandExecWriteParams = import("../../../exp/codex-app-server-scheam/v2/CommandExecWriteParams").CommandExecWriteParams;
export type CommandExecTerminateParams = import("../../../exp/codex-app-server-scheam/v2/CommandExecTerminateParams").CommandExecTerminateParams;
export type CommandExecResizeParams = import("../../../exp/codex-app-server-scheam/v2/CommandExecResizeParams").CommandExecResizeParams;
export type CommandExecTerminalSize = import("../../../exp/codex-app-server-scheam/v2/CommandExecTerminalSize").CommandExecTerminalSize;
export type CommandExecResponse = import("../../../exp/codex-app-server-scheam/v2/CommandExecResponse").CommandExecResponse;
export type CommandExecOutputDeltaNotification = import("../../../exp/codex-app-server-scheam/v2/CommandExecOutputDeltaNotification").CommandExecOutputDeltaNotification;
export type FeedbackUploadParams = import("../../../exp/codex-app-server-scheam/v2/FeedbackUploadParams").FeedbackUploadParams;
export type GitDiffToRemoteParams = import("../../../exp/codex-app-server-scheam/v2/GitDiffToRemoteParams").GitDiffToRemoteParams;
export type ExternalAgentConfigDetectParams = import("../../../exp/codex-app-server-scheam/v2/ExternalAgentConfigDetectParams").ExternalAgentConfigDetectParams;
export type ExternalAgentConfigImportParams = import("../../../exp/codex-app-server-scheam/v2/ExternalAgentConfigImportParams").ExternalAgentConfigImportParams;
```

- [ ] **Step 2: Commit**

```bash
git add packages/shared/src/protocol.ts
git commit -m "feat: add command exec and related types to protocol"
```

---

## Task 2: Add Command Exec Methods to Session Adapter

**Files:**
- Modify: `apps/bff/src/app-server/session-adapter.ts`

- [ ] **Step 1: Add command exec methods**

After the `getAccountRateLimits` method, add:

```typescript
async executeCommand(params: {
  command: string[];
  processId?: string;
  tty?: boolean;
  streamStdin?: boolean;
  streamStdoutStderr?: boolean;
  timeoutMs?: number;
  cwd?: string;
  env?: Record<string, string | null>;
  size?: { rows: number; cols: number };
}): Promise<unknown> {
  return this.client.request("command/exec", {
    command: params.command,
    processId: params.processId ?? null,
    tty: params.tty ?? null,
    streamStdin: params.streamStdin ?? null,
    streamStdoutStderr: params.streamStdoutStderr ?? null,
    timeoutMs: params.timeoutMs ?? null,
    cwd: params.cwd ?? null,
    env: params.env ?? null,
    size: params.size ?? null,
  });
}

async writeToCommand(processId: string, deltaBase64: string, closeStdin?: boolean): Promise<unknown> {
  return this.client.request("command/exec/write", {
    processId,
    deltaBase64,
    closeStdin: closeStdin ?? null,
  });
}

async terminateCommand(processId: string): Promise<unknown> {
  return this.client.request("command/exec/terminate", {
    processId,
  });
}

async resizeCommand(processId: string, size: { rows: number; cols: number }): Promise<unknown> {
  return this.client.request("command/exec/resize", {
    processId,
    size,
  });
}
```

- [ ] **Step 2: Update AppAdapter type in server.ts**

Add to the AppAdapter type:

```typescript
type AppAdapter = {
  // ... existing methods
  executeCommand(params: {
    command: string[];
    processId?: string;
    tty?: boolean;
    streamStdin?: boolean;
    streamStdoutStderr?: boolean;
    timeoutMs?: number;
    cwd?: string;
    env?: Record<string, string | null>;
    size?: { rows: number; cols: number };
  }): Promise<unknown>;
  writeToCommand(processId: string, deltaBase64: string, closeStdin?: boolean): Promise<unknown>;
  terminateCommand(processId: string): Promise<unknown>;
  resizeCommand(processId: string, size: { rows: number; cols: number }): Promise<unknown>;
};
```

- [ ] **Step 3: Commit**

```bash
git add apps/bff/src/app-server/session-adapter.ts apps/bff/src/server.ts
git commit -m "feat: add command exec methods to session adapter"
```

---

## Task 3: Create Command Execution Routes

**Files:**
- Create: `apps/bff/src/routes/command-exec.ts`

- [ ] **Step 1: Create command-exec.ts route file**

```typescript
type CommandExecAdapter = {
  executeCommand(params: {
    command: string[];
    processId?: string;
    tty?: boolean;
    streamStdin?: boolean;
    streamStdoutStderr?: boolean;
    timeoutMs?: number;
    cwd?: string;
    env?: Record<string, string | null>;
    size?: { rows: number; cols: number };
  }): Promise<unknown>;
  writeToCommand(processId: string, deltaBase64: string, closeStdin?: boolean): Promise<unknown>;
  terminateCommand(processId: string): Promise<unknown>;
  resizeCommand(processId: string, size: { rows: number; cols: number }): Promise<unknown>;
};

export function registerCommandExecRoutes(
  app: import("fastify").FastifyInstance,
  adapter: CommandExecAdapter,
): void {
  // Execute command
  app.post<{
    Body: {
      command: string[];
      processId?: string;
      tty?: boolean;
      streamStdin?: boolean;
      streamStdoutStderr?: boolean;
      timeoutMs?: number;
      cwd?: string;
      env?: Record<string, string | null>;
      size?: { rows: number; cols: number };
    };
  }>("/api/command/exec", async (request) => {
    const { command, processId, tty, streamStdin, streamStdoutStderr, timeoutMs, cwd, env, size } = request.body;

    if (!command || !Array.isArray(command) || command.length === 0) {
      throw new Error("command is required and must be a non-empty array");
    }

    return adapter.executeCommand({
      command,
      processId,
      tty,
      streamStdin,
      streamStdoutStderr,
      timeoutMs,
      cwd,
      env,
      size,
    });
  });

  // Write to command stdin
  app.post<{ Body: { processId: string; deltaBase64: string; closeStdin?: boolean } }>(
    "/api/command/exec/write",
    async (request) => {
      const { processId, deltaBase64, closeStdin } = request.body;
      return adapter.writeToCommand(processId, deltaBase64, closeStdin);
    }
  );

  // Terminate command
  app.post<{ Body: { processId: string } }>("/api/command/exec/terminate", async (request) => {
    const { processId } = request.body;
    return adapter.terminateCommand(processId);
  });

  // Resize PTY
  app.post<{ Body: { processId: string; size: { rows: number; cols: number } } }>(
    "/api/command/exec/resize",
    async (request) => {
      const { processId, size } = request.body;
      return adapter.resizeCommand(processId, size);
    }
  );
}
```

- [ ] **Step 2: Register routes in server.ts**

Add to imports:
```typescript
import { registerCommandExecRoutes } from "./routes/command-exec";
```

Add after other route registrations:
```typescript
registerCommandExecRoutes(app, options.adapter);
```

- [ ] **Step 3: Commit**

```bash
git add apps/bff/src/routes/command-exec.ts apps/bff/src/server.ts
git commit -m "feat: add command execution API routes"
```

---

## Task 4: Add Command Exec API Methods to Web API

**Files:**
- Modify: `apps/web/src/lib/api.ts`

- [ ] **Step 1: Add command exec API methods**

Add at the end of the file:

```typescript
export async function executeCommand(params: {
  command: string[];
  processId?: string;
  tty?: boolean;
  streamStdin?: boolean;
  streamStdoutStderr?: boolean;
  timeoutMs?: number;
  cwd?: string;
  env?: Record<string, string | null>;
  size?: { rows: number; cols: number };
}): Promise<unknown> {
  const response = await fetch("/api/command/exec", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });

  if (!response.ok) {
    throw new Error(`Failed to execute command: ${response.statusText}`);
  }

  return response.json();
}

export async function writeToCommand(
  processId: string,
  deltaBase64: string,
  closeStdin?: boolean
): Promise<unknown> {
  const response = await fetch("/api/command/exec/write", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ processId, deltaBase64, closeStdin }),
  });

  if (!response.ok) {
    throw new Error(`Failed to write to command: ${response.statusText}`);
  }

  return response.json();
}

export async function terminateCommand(processId: string): Promise<unknown> {
  const response = await fetch("/api/command/exec/terminate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ processId }),
  });

  if (!response.ok) {
    throw new Error(`Failed to terminate command: ${response.statusText}`);
  }

  return response.json();
}

export async function resizeCommand(
  processId: string,
  size: { rows: number; cols: number }
): Promise<unknown> {
  const response = await fetch("/api/command/exec/resize", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ processId, size }),
  });

  if (!response.ok) {
    throw new Error(`Failed to resize command: ${response.statusText}`);
  }

  return response.json();
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/lib/api.ts
git commit -m "feat: add command exec API methods to web api"
```

---

## Task 5: Create Terminal Card Component

**Files:**
- Create: `apps/web/src/components/terminal-card.tsx`

- [ ] **Step 1: Create terminal-card.tsx**

```tsx
interface TerminalCardProps {
  output: string;
  isRunning?: boolean;
  onInput?: (input: string) => void;
  onResize?: (size: { rows: number; cols: number }) => void;
}

export function TerminalCard({ output, isRunning, onInput }: TerminalCardProps) {
  return (
    <div className="terminal-card">
      <div className="terminal-card-header">
        <span className="terminal-card-title">Terminal</span>
        {isRunning && <span className="terminal-card-status">Running</span>}
      </div>
      <pre className="terminal-card-output">{output}</pre>
      {onInput && (
        <div className="terminal-card-input">
          <input type="text" placeholder="Type command..." onKeyDown={(e) => {
            if (e.key === "Enter" && onInput) {
              onInput((e.target as HTMLInputElement).value);
            }
          }} />
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/components/terminal-card.tsx
git commit -m "feat: add terminal card component"
```

---

## Task 6: Create Command Exec Page

**Files:**
- Create: `apps/web/src/pages/command-exec-page.tsx`

- [ ] **Step 1: Create command-exec-page.tsx**

```tsx
import { useState } from "react";
import { executeCommand } from "../lib/api";
import { TerminalCard } from "../components/terminal-card";

export function CommandExecPage() {
  const [command, setCommand] = useState("");
  const [output, setOutput] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleExecute = async () => {
    if (!command.trim()) return;

    setIsRunning(true);
    setError(null);
    setOutput("");

    try {
      // Parse command string into argv array
      const argv = command.trim().split(/\s+/);
      const result = await executeCommand({
        command: argv,
        streamStdoutStderr: true,
      }) as any;

      setOutput((prev) => prev + "\n" + JSON.stringify(result, null, 2));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Command execution failed");
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="command-exec-page">
      <div className="command-exec-header">
        <h2>Command Execution</h2>
        <p className="command-exec-description">
          Run standalone commands in the server sandbox.
        </p>
      </div>

      <div className="command-exec-form">
        <input
          type="text"
          className="command-exec-input"
          value={command}
          onChange={(e) => setCommand(e.target.value)}
          placeholder="Enter command (e.g., ls -la)"
          disabled={isRunning}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !isRunning) {
              handleExecute();
            }
          }}
        />
        <button
          className="command-exec-button"
          onClick={handleExecute}
          disabled={isRunning || !command.trim()}
        >
          {isRunning ? "Running..." : "Execute"}
        </button>
      </div>

      {error && <div className="command-exec-error">{error}</div>}

      <TerminalCard output={output} isRunning={isRunning} />
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/pages/command-exec-page.tsx
git commit -m "feat: add command execution page"
```

---

## Task 7: Add Feedback Upload Route

**Files:**
- Create: `apps/bff/src/routes/feedback.ts`
- Modify: `apps/bff/src/server.ts`
- Modify: `apps/web/src/lib/api.ts`

- [ ] **Step 1: Create feedback.ts route file**

```typescript
type FeedbackAdapter = {
  uploadFeedback(params: {
    classification: string;
    reason?: string;
    threadId?: string;
    includeLogs: boolean;
    extraLogFiles?: string[];
  }): Promise<unknown>;
};

export function registerFeedbackRoutes(
  app: import("fastify").FastifyInstance,
  adapter: FeedbackAdapter,
): void {
  app.post<{
    Body: {
      classification: string;
      reason?: string;
      threadId?: string;
      includeLogs?: boolean;
      extraLogFiles?: string[];
    };
  }>("/api/feedback/upload", async (request) => {
    const { classification, reason, threadId, includeLogs, extraLogFiles } = request.body;

    if (!classification) {
      throw new Error("classification is required");
    }

    return adapter.uploadFeedback({
      classification,
      reason,
      threadId,
      includeLogs: includeLogs ?? false,
      extraLogFiles,
    });
  });
}
```

- [ ] **Step 2: Add uploadFeedback to session adapter and AppAdapter type**

Add to session-adapter.ts:
```typescript
async uploadFeedback(params: {
  classification: string;
  reason?: string;
  threadId?: string;
  includeLogs: boolean;
  extraLogFiles?: string[];
}): Promise<unknown> {
  return this.client.request("feedback/upload", {
    classification: params.classification,
    reason: params.reason ?? null,
    threadId: params.threadId ?? null,
    includeLogs: params.includeLogs,
    extraLogFiles: params.extraLogFiles ?? null,
  });
}
```

- [ ] **Step 3: Register feedback routes and add web API method**

Update server.ts and add to api.ts:
```typescript
export async function uploadFeedback(params: {
  classification: string;
  reason?: string;
  threadId?: string;
  includeLogs?: boolean;
  extraLogFiles?: string[];
}): Promise<unknown> {
  const response = await fetch("/api/feedback/upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });

  if (!response.ok) {
    throw new Error(`Failed to upload feedback: ${response.statusText}`);
  }

  return response.json();
}
```

- [ ] **Step 4: Commit**

```bash
git add apps/bff/src/routes/feedback.ts apps/bff/src/app-server/session-adapter.ts apps/bff/src/server.ts apps/web/src/lib/api.ts
git commit -m "feat: add feedback upload API"
```

---

## Task 8: Add Git Diff and External Agent Config APIs

**Files:**
- Create: `apps/bff/src/routes/external-agent.ts`
- Modify: `apps/bff/src/app-server/session-adapter.ts`
- Modify: `apps/bff/src/server.ts`
- Modify: `apps/web/src/lib/api.ts`

- [ ] **Step 1: Create external-agent.ts route file**

```typescript
type ExternalAgentAdapter = {
  gitDiffToRemote(params: { remote?: string; cwd?: string }): Promise<unknown>;
  detectExternalAgentConfig(params: { includeHome?: boolean; cwds?: string[] }): Promise<unknown>;
  importExternalAgentConfig(params: { migrationItems: unknown[] }): Promise<unknown>;
};

export function registerExternalAgentRoutes(
  app: import("fastify").FastifyInstance,
  adapter: ExternalAgentAdapter,
): void {
  app.get("/api/git/diff", async (request) => {
    const { remote, cwd } = request.query as { remote?: string; cwd?: string };
    return adapter.gitDiffToRemote({ remote, cwd });
  });

  app.get("/api/external-agent/config/detect", async (request) => {
    const { includeHome, cwds } = request.query as { includeHome?: boolean; cwds?: string[] };
    return adapter.detectExternalAgentConfig({ includeHome, cwds });
  });

  app.post<{ Body: { migrationItems: unknown[] } }>("/api/external-agent/config/import", async (request) => {
    return adapter.importExternalAgentConfig({ migrationItems: request.body.migrationItems });
  });
}
```

- [ ] **Step 2: Add methods to session adapter and AppAdapter type**

Add to session-adapter.ts:
```typescript
async gitDiffToRemote(params: { remote?: string; cwd?: string }): Promise<unknown> {
  return this.client.request("gitDiffToRemote", {
    remote: params.remote ?? null,
    cwd: params.cwd ?? null,
  });
}

async detectExternalAgentConfig(params: { includeHome?: boolean; cwds?: string[] }): Promise<unknown> {
  return this.client.request("externalAgentConfig/detect", {
    includeHome: params.includeHome ?? null,
    cwds: params.cwds ?? null,
  });
}

async importExternalAgentConfig(params: { migrationItems: unknown[] }): Promise<unknown> {
  return this.client.request("externalAgentConfig/import", {
    migrationItems: params.migrationItems,
  });
}
```

- [ ] **Step 3: Add web API methods**

Add to api.ts:
```typescript
export async function gitDiffToRemote(params?: { remote?: string; cwd?: string }): Promise<unknown> {
  const query = new URLSearchParams();
  if (params?.remote) query.set("remote", params.remote);
  if (params?.cwd) query.set("cwd", params.cwd);

  const url = `/api/git/diff${query.toString() ? "?" + query.toString() : ""}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to get git diff: ${response.statusText}`);
  }
  return response.json();
}

export async function detectExternalAgentConfig(params?: { includeHome?: boolean; cwds?: string[] }): Promise<unknown> {
  const query = new URLSearchParams();
  if (params?.includeHome) query.set("includeHome", "true");
  if (params?.cwds) query.set("cwds", params.cwds.join(","));

  const url = `/api/external-agent/config/detect${query.toString() ? "?" + query.toString() : ""}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to detect external agent config: ${response.statusText}`);
  }
  return response.json();
}

export async function importExternalAgentConfig(migrationItems: unknown[]): Promise<unknown> {
  const response = await fetch("/api/external-agent/config/import", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ migrationItems }),
  });
  if (!response.ok) {
    throw new Error(`Failed to import external agent config: ${response.statusText}`);
  }
  return response.json();
}
```

- [ ] **Step 4: Commit**

```bash
git add apps/bff/src/routes/external-agent.ts apps/bff/src/app-server/session-adapter.ts apps/bff/src/server.ts apps/web/src/lib/api.ts
git commit -m "feat: add git diff and external agent config APIs"
```

---

## Self-Review Checklist

1. **Spec coverage:** Issue #18 capabilities addressed
   - `command/exec`: Task 1-4 ✓
   - `command/exec/write`: Task 1-4 ✓
   - `command/exec/terminate`: Task 1-4 ✓
   - `command/exec/resize`: Task 1-4 ✓
   - `feedback/upload`: Task 7 ✓
   - `gitDiffToRemote`: Task 8 ✓
   - `externalAgentConfig/detect`: Task 8 ✓
   - `externalAgentConfig/import`: Task 8 ✓

2. **Placeholder scan:** No "TBD", "TODO", or placeholder code found

3. **Type consistency:** All type names match schema definitions

4. **File paths:** All paths use exact format from codebase

5. **Distinction from thread/shellCommand (Issue #22):** Issue #18 is standalone command execution without thread context

---

**Plan complete and saved to `docs/superpowers/plans/2026-04-11-issue-18-standalone-command-execution-api.md`**

Two execution options:

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

**Which approach?**
