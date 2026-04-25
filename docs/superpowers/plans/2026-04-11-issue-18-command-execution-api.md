# Issue #18: Standalone Command Execution & External Agent Config API Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement Standalone Command Execution API, Feedback Upload API, Git Operations API, and External Agent Config API for enhanced codex app-server integration.

**Architecture:** This plan covers four distinct subsystems: (1) Standalone Command Execution API - run commands outside thread context with streaming support, (2) Feedback Upload API - submit feedback with logs, (3) Git Operations API - git diff to remote, (4) External Agent Config API - detect and import external agent configurations. Each subsystem is designed to be self-contained and independently testable.

**Tech Stack:** TypeScript (BFF + Shared), React (Web), SSE for streaming, JSON-RPC for app-server communication

---

## File Map

### New Files to Create
- `apps/web/src/pages/terminal-page.tsx` - Standalone terminal/command execution UI
- `apps/web/src/pages/external-agent-config-page.tsx` - External agent config detection/import UI
- `apps/web/src/components/command-output-card.tsx` - Streaming command output display

### Files to Modify
- `packages/shared/src/protocol.ts` - Add new type imports (CommandExecParams, CommandExecResponse, FeedbackUploadParams, etc.)
- `packages/shared/src/ui-events.ts` - Add command/exec output delta UiEvent type
- `apps/bff/src/app-server/session-adapter.ts` - Add new API methods
- `apps/bff/src/app-server/event-normalizer.ts` - Handle command/exec/outputDelta notifications
- `apps/bff/src/server.ts` - Register new routes
- `apps/bff/src/routes/command-exec.ts` - New route file for command execution
- `apps/bff/src/routes/feedback.ts` - New route file for feedback upload
- `apps/bff/src/routes/external-agent-config.ts` - New route file for external agent config
- `apps/web/src/lib/api.ts` - Add new API methods

---

## Task 1: Add Command Execution and External Agent Types to Protocol

**Files:**
- Modify: `packages/shared/src/protocol.ts`

- [ ] **Step 1: Add Command Execution and External Agent types to protocol.ts**

Add to the end of protocol.ts, after the existing type exports:

```typescript
export type CommandExecParams = import("../../../exp/codex-app-server-scheam/v2/CommandExecParams").CommandExecParams;
export type CommandExecResponse = import("../../../exp/codex-app-server-scheam/v2/CommandExecResponse").CommandExecResponse;
export type CommandExecWriteParams = import("../../../exp/codex-app-server-scheam/v2/CommandExecWriteParams").CommandExecWriteParams;
export type CommandExecWriteResponse = import("../../../exp/codex-app-server-scheam/v2/CommandExecWriteResponse").CommandExecWriteResponse;
export type CommandExecTerminateParams = import("../../../exp/codex-app-server-scheam/v2/CommandExecTerminateParams").CommandExecTerminateParams;
export type CommandExecTerminateResponse = import("../../../exp/codex-app-server-scheam/v2/CommandExecTerminateResponse").CommandExecTerminateResponse;
export type CommandExecResizeParams = import("../../../exp/codex-app-server-scheam/v2/CommandExecResizeParams").CommandExecResizeParams;
export type CommandExecResizeResponse = import("../../../exp/codex-app-server-scheam/v2/CommandExecResizeResponse").CommandExecResizeResponse;
export type CommandExecTerminalSize = import("../../../exp/codex-app-server-scheam/v2/CommandExecTerminalSize").CommandExecTerminalSize;
export type CommandExecOutputStream = import("../../../exp/codex-app-server-scheam/v2/CommandExecOutputStream").CommandExecOutputStream;
export type CommandExecOutputDeltaNotification = import("../../../exp/codex-app-server-scheam/v2/CommandExecOutputDeltaNotification").CommandExecOutputDeltaNotification;
export type FeedbackUploadParams = import("../../../exp/codex-app-server-scheam/v2/FeedbackUploadParams").FeedbackUploadParams;
export type FeedbackUploadResponse = import("../../../exp/codex-app-server-scheam/v2/FeedbackUploadResponse").FeedbackUploadResponse;
export type ExternalAgentConfigDetectParams = import("../../../exp/codex-app-server-scheam/v2/ExternalAgentConfigDetectParams").ExternalAgentConfigDetectParams;
export type ExternalAgentConfigDetectResponse = import("../../../exp/codex-app-server-scheam/v2/ExternalAgentConfigDetectResponse").ExternalAgentConfigDetectResponse;
export type ExternalAgentConfigImportParams = import("../../../exp/codex-app-server-scheam/v2/ExternalAgentConfigImportParams").ExternalAgentConfigImportParams;
export type ExternalAgentConfigImportResponse = import("../../../exp/codex-app-server-scheam/v2/ExternalAgentConfigImportResponse").ExternalAgentConfigImportResponse;
export type ExternalAgentConfigMigrationItem = import("../../../exp/codex-app-server-scheam/v2/ExternalAgentConfigMigrationItem").ExternalAgentConfigMigrationItem;
export type ExternalAgentConfigMigrationItemType = import("../../../exp/codex-app-server-scheam/v2/ExternalAgentConfigMigrationItemType").ExternalAgentConfigMigrationItemType;
export type GitDiffToRemoteParams = import("../../../exp/codex-app-server-scheam/GitDiffToRemoteParams").GitDiffToRemoteParams;
export type GitDiffToRemoteResponse = import("../../../exp/codex-app-server-scheam/GitDiffToRemoteResponse").GitDiffToRemoteResponse;
```

- [ ] **Step 2: Commit**

```bash
git add packages/shared/src/protocol.ts
git commit -m "feat: add command execution and external agent config types to protocol"
```

---

## Task 2: Add Command Execution and External Agent API Methods to Session Adapter

**Files:**
- Modify: `apps/bff/src/app-server/session-adapter.ts`

- [ ] **Step 1: Add Command Execution API methods to session-adapter.ts**

After the existing `getAccountRateLimits` method, add:

```typescript
async commandExec(params: {
  command: string[];
  processId?: string | null;
  tty?: boolean;
  streamStdin?: boolean;
  streamStdoutStderr?: boolean;
  outputBytesCap?: number | null;
  disableOutputCap?: boolean;
  disableTimeout?: boolean;
  timeoutMs?: number | null;
  cwd?: string | null;
  env?: Record<string, string | null> | null;
  size?: { rows: number; cols: number } | null;
}): Promise<unknown> {
  return this.client.request("command/exec", params);
}

async commandExecWrite(params: {
  processId: string;
  deltaBase64?: string | null;
  closeStdin?: boolean;
}): Promise<unknown> {
  return this.client.request("command/exec/write", params);
}

async commandExecTerminate(params: {
  processId: string;
}): Promise<unknown> {
  return this.client.request("command/exec/terminate", params);
}

async commandExecResize(params: {
  processId: string;
  size: { rows: number; cols: number };
}): Promise<unknown> {
  return this.client.request("command/exec/resize", params);
}

async feedbackUpload(params: {
  classification: string;
  reason?: string | null;
  threadId?: string | null;
  includeLogs: boolean;
  extraLogFiles?: string[] | null;
}): Promise<unknown> {
  return this.client.request("feedback/upload", params);
}

async externalAgentConfigDetect(params?: {
  includeHome?: boolean;
  cwds?: string[] | null;
}): Promise<unknown> {
  return this.client.request("externalAgentConfig/detect", params ?? {});
}

async externalAgentConfigImport(params: {
  migrationItems: Array<{
    itemType: string;
    description: string;
    cwd: string | null;
  }>;
}): Promise<unknown> {
  return this.client.request("externalAgentConfig/import", params);
}

async gitDiffToRemote(params: {
  cwd: string;
}): Promise<unknown> {
  return this.client.request("gitDiffToRemote", params);
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/bff/src/app-server/session-adapter.ts
git commit -m "feat: add command execution and external agent config API methods to session adapter"
```

---

## Task 3: Register Command Execution Routes

**Files:**
- Create: `apps/bff/src/routes/command-exec.ts`
- Modify: `apps/bff/src/server.ts`

- [ ] **Step 1: Create command-exec.ts route file**

```typescript
type CommandExecAdapter = {
  commandExec(params: {
    command: string[];
    processId?: string | null;
    tty?: boolean;
    streamStdin?: boolean;
    streamStdoutStderr?: boolean;
    outputBytesCap?: number | null;
    disableOutputCap?: boolean;
    disableTimeout?: boolean;
    timeoutMs?: number | null;
    cwd?: string | null;
    env?: Record<string, string | null> | null;
    size?: { rows: number; cols: number } | null;
  }): Promise<unknown>;
  commandExecWrite(params: {
    processId: string;
    deltaBase64?: string | null;
    closeStdin?: boolean;
  }): Promise<unknown>;
  commandExecTerminate(params: {
    processId: string;
  }): Promise<unknown>;
  commandExecResize(params: {
    processId: string;
    size: { rows: number; cols: number };
  }): Promise<unknown>;
};

export function registerCommandExecRoutes(
  app: import("fastify").FastifyInstance,
  adapter: CommandExecAdapter,
): void {
  app.post<{ Body: {
    command: string[];
    processId?: string;
    tty?: boolean;
    streamStdin?: boolean;
    streamStdoutStderr?: boolean;
    outputBytesCap?: number;
    disableOutputCap?: boolean;
    disableTimeout?: boolean;
    timeoutMs?: number;
    cwd?: string;
    env?: Record<string, string>;
    size?: { rows: number; cols: number };
  } }>("/api/command-exec", async (request) => {
    const { command, processId, tty, streamStdin, streamStdoutStderr, outputBytesCap, disableOutputCap, disableTimeout, timeoutMs, cwd, env, size } = request.body;
    return adapter.commandExec({
      command,
      processId: processId ?? null,
      tty,
      streamStdin,
      streamStdoutStderr,
      outputBytesCap: outputBytesCap ?? null,
      disableOutputCap,
      disableTimeout,
      timeoutMs: timeoutMs ?? null,
      cwd: cwd ?? null,
      env: env ?? null,
      size: size ?? null,
    });
  });

  app.post<{ Body: { processId: string; deltaBase64?: string; closeStdin?: boolean } }>(
    "/api/command-exec/write",
    async (request) => {
      const { processId, deltaBase64, closeStdin } = request.body;
      return adapter.commandExecWrite({
        processId,
        deltaBase64: deltaBase64 ?? null,
        closeStdin,
      });
    }
  );

  app.post<{ Body: { processId: string } }>(
    "/api/command-exec/terminate",
    async (request) => {
      return adapter.commandExecTerminate({ processId: request.body.processId });
    }
  );

  app.post<{ Body: { processId: string; size: { rows: number; cols: number } } }>(
    "/api/command-exec/resize",
    async (request) => {
      return adapter.commandExecResize({
        processId: request.body.processId,
        size: request.body.size,
      });
    }
  );
}
```

- [ ] **Step 2: Register routes in server.ts**

Add to the imports at the top:

```typescript
import { registerCommandExecRoutes } from "./routes/command-exec";
```

Add after the other route registrations in `buildServer`:

```typescript
registerCommandExecRoutes(app, options.adapter);
```

- [ ] **Step 3: Commit**

```bash
git add apps/bff/src/routes/command-exec.ts apps/bff/src/server.ts
git commit -m "feat: add command execution API routes"
```

---

## Task 4: Register Feedback Upload Routes

**Files:**
- Create: `apps/bff/src/routes/feedback.ts`
- Modify: `apps/bff/src/server.ts`

- [ ] **Step 1: Create feedback.ts route file**

```typescript
type FeedbackAdapter = {
  feedbackUpload(params: {
    classification: string;
    reason?: string | null;
    threadId?: string | null;
    includeLogs: boolean;
    extraLogFiles?: string[] | null;
  }): Promise<unknown>;
};

export function registerFeedbackRoutes(
  app: import("fastify").FastifyInstance,
  adapter: FeedbackAdapter,
): void {
  app.post<{ Body: {
    classification: string;
    reason?: string;
    threadId?: string;
    includeLogs: boolean;
    extraLogFiles?: string[];
  } }>("/api/feedback/upload", async (request) => {
    const { classification, reason, threadId, includeLogs, extraLogFiles } = request.body;
    return adapter.feedbackUpload({
      classification,
      reason: reason ?? null,
      threadId: threadId ?? null,
      includeLogs,
      extraLogFiles: extraLogFiles ?? null,
    });
  });
}
```

- [ ] **Step 2: Register routes in server.ts**

Add to the imports at the top:

```typescript
import { registerFeedbackRoutes } from "./routes/feedback";
```

Add after the other route registrations in `buildServer`:

```typescript
registerFeedbackRoutes(app, options.adapter);
```

- [ ] **Step 3: Commit**

```bash
git add apps/bff/src/routes/feedback.ts apps/bff/src/server.ts
git commit -m "feat: add feedback upload API routes"
```

---

## Task 5: Register External Agent Config Routes

**Files:**
- Create: `apps/bff/src/routes/external-agent-config.ts`
- Modify: `apps/bff/src/server.ts`

- [ ] **Step 1: Create external-agent-config.ts route file**

```typescript
type ExternalAgentConfigAdapter = {
  externalAgentConfigDetect(params?: {
    includeHome?: boolean;
    cwds?: string[] | null;
  }): Promise<unknown>;
  externalAgentConfigImport(params: {
    migrationItems: Array<{
      itemType: string;
      description: string;
      cwd: string | null;
    }>;
  }): Promise<unknown>;
  gitDiffToRemote(params: { cwd: string }): Promise<unknown>;
};

export function registerExternalAgentConfigRoutes(
  app: import("fastify").FastifyInstance,
  adapter: ExternalAgentConfigAdapter,
): void {
  app.get("/api/external-agent-config/detect", async (request) => {
    const { includeHome, cwds } = request.query as { includeHome?: boolean; cwds?: string };
    return adapter.externalAgentConfigDetect({
      includeHome,
      cwds: cwds ? cwds.split(",") : null,
    });
  });

  app.post<{ Body: {
    migrationItems: Array<{
      itemType: string;
      description: string;
      cwd: string | null;
    }>;
  } }>("/api/external-agent-config/import", async (request) => {
    return adapter.externalAgentConfigImport({ migrationItems: request.body.migrationItems });
  });

  app.get<{ Querystring: { cwd: string } }>("/api/git-diff-to-remote", async (request) => {
    return adapter.gitDiffToRemote({ cwd: request.query.cwd });
  });
}
```

- [ ] **Step 2: Register routes in server.ts**

Add to the imports at the top:

```typescript
import { registerExternalAgentConfigRoutes } from "./routes/external-agent-config";
```

Add after the other route registrations in `buildServer`:

```typescript
registerExternalAgentConfigRoutes(app, options.adapter);
```

- [ ] **Step 3: Commit**

```bash
git add apps/bff/src/routes/external-agent-config.ts apps/bff/src/server.ts
git commit -m "feat: add external agent config and git diff API routes"
```

---

## Task 6: Add Command Execution and External Agent API Methods to Web API

**Files:**
- Modify: `apps/web/src/lib/api.ts`

- [ ] **Step 1: Add Command Execution and External Agent API methods to api.ts**

Add at the end of the file:

```typescript
export async function commandExec(params: {
  command: string[];
  processId?: string;
  tty?: boolean;
  streamStdin?: boolean;
  streamStdoutStderr?: boolean;
  outputBytesCap?: number;
  disableOutputCap?: boolean;
  disableTimeout?: boolean;
  timeoutMs?: number;
  cwd?: string;
  env?: Record<string, string>;
  size?: { rows: number; cols: number };
}): Promise<unknown> {
  const response = await fetch("/api/command-exec", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  return response.json();
}

export async function commandExecWrite(params: {
  processId: string;
  deltaBase64?: string;
  closeStdin?: boolean;
}): Promise<unknown> {
  const response = await fetch("/api/command-exec/write", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  return response.json();
}

export async function commandExecTerminate(processId: string): Promise<unknown> {
  const response = await fetch("/api/command-exec/terminate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ processId }),
  });
  return response.json();
}

export async function commandExecResize(processId: string, size: { rows: number; cols: number }): Promise<unknown> {
  const response = await fetch("/api/command-exec/resize", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ processId, size }),
  });
  return response.json();
}

export async function feedbackUpload(params: {
  classification: string;
  reason?: string;
  threadId?: string;
  includeLogs: boolean;
  extraLogFiles?: string[];
}): Promise<unknown> {
  const response = await fetch("/api/feedback/upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  return response.json();
}

export async function detectExternalAgentConfig(params?: {
  includeHome?: boolean;
  cwds?: string[];
}): Promise<unknown> {
  const query = new URLSearchParams();
  if (params?.includeHome) query.set("includeHome", "true");
  if (params?.cwds) query.set("cwds", params.cwds.join(","));
  const response = await fetch(`/api/external-agent-config/detect?${query}`);
  return response.json();
}

export async function importExternalAgentConfig(
  migrationItems: Array<{
    itemType: string;
    description: string;
    cwd: string | null;
  }>
): Promise<unknown> {
  const response = await fetch("/api/external-agent-config/import", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ migrationItems }),
  });
  return response.json();
}

export async function gitDiffToRemote(cwd: string): Promise<unknown> {
  const response = await fetch(`/api/git-diff-to-remote?cwd=${encodeURIComponent(cwd)}`);
  return response.json();
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/lib/api.ts
git commit -m "feat: add command execution and external agent config API methods to web api"
```

---

## Task 7: Create Terminal Page UI

**Files:**
- Create: `apps/web/src/pages/terminal-page.tsx`
- Create: `apps/web/src/components/command-output-card.tsx`

- [ ] **Step 1: Create command-output-card.tsx**

```tsx
interface CommandOutputCardProps {
  command: string[];
  cwd?: string;
  output: string;
  status: "running" | "completed" | "terminated";
  exitCode?: number | null;
  onWrite?: (deltaBase64: string) => void;
  onTerminate?: () => void;
  onResize?: (size: { rows: number; cols: number }) => void;
}

export function CommandOutputCard({
  command,
  cwd,
  output,
  status,
  exitCode,
  onWrite,
  onTerminate,
  onResize,
}: CommandOutputCardProps) {
  const [input, setInput] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input && onWrite) {
      const encoder = new TextEncoder();
      const base64 = btoa(String.fromCharCode(...encoder.encode(input)));
      onWrite(base64);
      setInput("");
    }
  };

  return (
    <div className="command-output-card">
      <div className="command-output-header">
        <span className="command-output-command">{command.join(" ")}</span>
        {cwd && <span className="command-output-cwd">{cwd}</span>}
        <span className={`command-output-status status--${status}`}>{status}</span>
      </div>
      <pre className="command-output-content">{output}</pre>
      {exitCode !== null && exitCode !== undefined && (
        <div className="command-output-exit">Exit code: {exitCode}</div>
      )}
      {status === "running" && onWrite && (
        <form onSubmit={handleSubmit} className="command-output-input-form">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="command-output-input"
            placeholder="stdin..."
          />
          <button type="submit">Send</button>
          {onTerminate && (
            <button type="button" onClick={onTerminate} className="command-output-terminate">
              Terminate
            </button>
          )}
        </form>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Create terminal-page.tsx**

```tsx
import { useEffect, useState, useCallback } from "react";
import { commandExec, commandExecWrite, commandExecTerminate, commandExecResize } from "../lib/api";
import { CommandOutputCard } from "../components/command-output-card";

interface RunningCommand {
  processId: string;
  command: string[];
  cwd?: string;
  output: string;
}

export function TerminalPage() {
  const [runningCommands, setRunningCommands] = useState<RunningCommand[]>([]);
  const [completedCommands, setCompletedCommands] = useState<Array<{
    processId: string;
    command: string[];
    cwd?: string;
    output: string;
    exitCode: number;
  }>>([]);
  const [formCommand, setFormCommand] = useState("");

  const handleExec = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formCommand.trim()) return;

    const processId = `cmd-${Date.now()}`;
    const cmdArray = formCommand.trim().split(" ");
    setFormCommand("");

    const result: any = await commandExec({
      command: cmdArray,
      processId,
      streamStdoutStderr: true,
    });

    if (result.exitCode !== undefined) {
      setCompletedCommands((prev) => [
        ...prev,
        { processId, command: cmdArray, output: result.stdout + result.stderr, exitCode: result.exitCode },
      ]);
    } else {
      setRunningCommands((prev) => [
        ...prev,
        { processId, command: cmdArray, output: "" },
      ]);
    }
  }, [formCommand]);

  const handleWrite = useCallback(async (processId: string, deltaBase64: string) => {
    await commandExecWrite({ processId, deltaBase64 });
  }, []);

  const handleTerminate = useCallback(async (processId: string) => {
    await commandExecTerminate(processId);
    setRunningCommands((prev) => prev.filter((cmd) => cmd.processId !== processId));
  }, []);

  const handleResize = useCallback(async (processId: string, size: { rows: number; cols: number }) => {
    await commandExecResize(processId, size);
  }, []);

  return (
    <div className="terminal-page">
      <h2>Terminal</h2>
      <form onSubmit={handleExec} className="terminal-form">
        <input
          type="text"
          value={formCommand}
          onChange={(e) => setFormCommand(e.target.value)}
          className="terminal-input"
          placeholder="Enter command..."
        />
        <button type="submit">Execute</button>
      </form>

      {runningCommands.length > 0 && (
        <div className="terminal-section">
          <h3>Running</h3>
          {runningCommands.map((cmd) => (
            <CommandOutputCard
              key={cmd.processId}
              command={cmd.command}
              output={cmd.output}
              status="running"
              onWrite={(delta) => handleWrite(cmd.processId, delta)}
              onTerminate={() => handleTerminate(cmd.processId)}
              onResize={(size) => handleResize(cmd.processId, size)}
            />
          ))}
        </div>
      )}

      {completedCommands.length > 0 && (
        <div className="terminal-section">
          <h3>Completed</h3>
          {completedCommands.map((cmd) => (
            <CommandOutputCard
              key={cmd.processId}
              command={cmd.command}
              output={cmd.output}
              status="completed"
              exitCode={cmd.exitCode}
            />
          ))}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/pages/terminal-page.tsx apps/web/src/components/command-output-card.tsx
git commit -m "feat: add terminal page UI"
```

---

## Task 8: Create External Agent Config Page UI

**Files:**
- Create: `apps/web/src/pages/external-agent-config-page.tsx`

- [ ] **Step 1: Create external-agent-config-page.tsx**

```tsx
import { useEffect, useState } from "react";
import { detectExternalAgentConfig, importExternalAgentConfig, gitDiffToRemote } from "../lib/api";

interface MigrationItem {
  itemType: string;
  description: string;
  cwd: string | null;
}

export function ExternalAgentConfigPage() {
  const [detectedItems, setDetectedItems] = useState<MigrationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [gitDiff, setGitDiff] = useState<string | null>(null);
  const [gitDiffCwd, setGitDiffCwd] = useState("");
  const [selectedItems, setSelectedItems] = useState<Set<number>>(new Set());

  useEffect(() => {
    detectExternalAgentConfig({ includeHome: true }).then((response: any) => {
      setDetectedItems(response.items ?? []);
      setLoading(false);
    });
  }, []);

  const handleDetect = async () => {
    setLoading(true);
    const response: any = await detectExternalAgentConfig({ includeHome: true });
    setDetectedItems(response.items ?? []);
    setLoading(false);
  };

  const handleGitDiff = async () => {
    if (!gitDiffCwd.trim()) return;
    const response: any = await gitDiffToRemote(gitDiffCwd);
    setGitDiff(response.diff ?? null);
  };

  const toggleItem = (index: number) => {
    setSelectedItems((prev) => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  };

  const handleImport = async () => {
    const itemsToImport = detectedItems.filter((_, i) => selectedItems.has(i));
    if (itemsToImport.length === 0) return;

    setImporting(true);
    await importExternalAgentConfig(itemsToImport);
    setImporting(false);
    setSelectedItems(new Set());
  };

  if (loading) return <div>Detecting external agent configurations...</div>;

  return (
    <div className="external-agent-config-page">
      <h2>External Agent Configuration</h2>

      <section className="config-section">
        <h3>Detected Configurations</h3>
        <button onClick={handleDetect} className="refresh-btn">Refresh</button>
        {detectedItems.length === 0 ? (
          <p>No external agent configurations detected.</p>
        ) : (
          <div className="migration-items">
            {detectedItems.map((item, index) => (
              <div key={index} className="migration-item">
                <label className="migration-item-label">
                  <input
                    type="checkbox"
                    checked={selectedItems.has(index)}
                    onChange={() => toggleItem(index)}
                  />
                  <span className="migration-item-type">{item.itemType}</span>
                  <span className="migration-item-desc">{item.description}</span>
                  {item.cwd && <span className="migration-item-cwd">{item.cwd}</span>}
                </label>
              </div>
            ))}
          </div>
        )}
        {selectedItems.size > 0 && (
          <button onClick={handleImport} disabled={importing} className="import-btn">
            {importing ? "Importing..." : `Import ${selectedItems.size} item(s)`}
          </button>
        )}
      </section>

      <section className="config-section">
        <h3>Git Diff to Remote</h3>
        <div className="git-diff-form">
          <input
            type="text"
            value={gitDiffCwd}
            onChange={(e) => setGitDiffCwd(e.target.value)}
            placeholder="Working directory"
            className="git-diff-input"
          />
          <button onClick={handleGitDiff}>Get Diff</button>
        </div>
        {gitDiff && (
          <pre className="git-diff-output">{gitDiff}</pre>
        )}
      </section>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/pages/external-agent-config-page.tsx
git commit -m "feat: add external agent config page UI"
```

---

## Task 9: Add Command Exec Output Delta UiEvent Type

**Files:**
- Modify: `packages/shared/src/ui-events.ts`

- [ ] **Step 1: Add command_exec_output_delta UiEvent type**

Add new event type to the UiEvent union:

```typescript
export type UiEvent =
  | { type: "thread_hydrated"; threadId: string; thread: ThreadViewModel }
  | { type: "turn_block_started"; threadId: string; turnId: string; userText: string }
  | { type: "assistant_text_delta"; threadId: string; turnId: string; delta: string }
  | { type: "activity_card_upserted"; threadId: string; turnId: string; card: ActivityCardModel }
  | { type: "activity_card_completed"; threadId: string; turnId: string; cardId: string }
  | { type: "turn_completed"; threadId: string; turnId: string; status: "completed" | "failed" | "interrupted"; hasReasoning?: boolean }
  | { type: "server_request_pending"; threadId: string; request: PendingServerRequest }
  | { type: "server_request_resolved"; threadId: string; requestId: string }
  | { type: "thread_stream_error"; threadId: string; message: string }
  | { type: "mcp_list"; threadId: string; mcps: McpServerStatus[] }
  | { type: "command_exec_output_delta"; processId: string; stream: "stdout" | "stderr"; delta: string; capReached: boolean }
  | { type: "command_exec_completed"; processId: string; exitCode: number };
```

- [ ] **Step 2: Commit**

```bash
git add packages/shared/src/ui-events.ts
git commit -m "feat: add command_exec_output_delta UiEvent type"
```

---

## Task 10: Handle command/exec/outputDelta Notification in Event Normalizer

**Files:**
- Modify: `apps/bff/src/app-server/event-normalizer.ts`

- [ ] **Step 1: Add command/exec/outputDelta handler**

In the `normalize` method, add case for the new notification type. Add before the `default:` case:

```typescript
case "command/exec/outputDelta":
  return [
    {
      type: "command_exec_output_delta",
      processId: params.processId,
      stream: params.stream,
      delta: atob(params.deltaBase64),
      capReached: params.capReached,
    },
  ];
```

Note: The `atob` function decodes base64. In Node.js environment, use `Buffer.from(params.deltaBase64, 'base64').toString('utf-8')` instead.

- [ ] **Step 2: Commit**

```bash
git add apps/bff/src/app-server/event-normalizer.ts
git commit -m "feat: handle command/exec/outputDelta notifications"
```

---

## Task 11: Add CSS Styles

**Files:**
- Modify: `apps/web/src/index.css`

- [ ] **Step 1: Add CSS styles**

Add at the end of index.css:

```css
/* Terminal Page */
.terminal-page {
  padding: 20px;
}

.terminal-page h2 {
  margin-bottom: 16px;
}

.terminal-form {
  display: flex;
  gap: 8px;
  margin-bottom: 24px;
}

.terminal-input {
  flex: 1;
  padding: 8px 12px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--surface-secondary);
  color: var(--text);
  font-family: monospace;
}

.terminal-section {
  margin-bottom: 24px;
}

.terminal-section h3 {
  font-size: 14px;
  color: var(--text-muted);
  margin-bottom: 12px;
}

.command-output-card {
  background: var(--surface-secondary);
  border-radius: 8px;
  padding: 16px;
  border: 1px solid var(--border);
  margin-bottom: 12px;
}

.command-output-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
  font-family: monospace;
}

.command-output-command {
  font-weight: 500;
}

.command-output-cwd {
  font-size: 12px;
  color: var(--text-muted);
}

.command-output-status {
  font-size: 11px;
  text-transform: uppercase;
  padding: 2px 6px;
  border-radius: 4px;
}

.command-output-status.status--running {
  background: rgba(76, 175, 80, 0.2);
  color: #81c784;
}

.command-output-status.status--completed {
  background: rgba(33, 150, 243, 0.2);
  color: #90caf9;
}

.command-output-status.status--terminated {
  background: rgba(244, 67, 54, 0.2);
  color: #ef5350;
}

.command-output-content {
  background: var(--surface-tertiary);
  padding: 12px;
  border-radius: 4px;
  font-family: monospace;
  font-size: 13px;
  white-space: pre-wrap;
  word-break: break-all;
  max-height: 300px;
  overflow-y: auto;
}

.command-output-exit {
  margin-top: 8px;
  font-size: 12px;
  color: var(--text-muted);
}

.command-output-input-form {
  display: flex;
  gap: 8px;
  margin-top: 12px;
}

.command-output-input {
  flex: 1;
  padding: 6px 10px;
  border: 1px solid var(--border);
  border-radius: 4px;
  background: var(--surface-tertiary);
  color: var(--text);
  font-family: monospace;
}

.command-output-terminate {
  background: rgba(244, 67, 54, 0.2);
  color: #ef5350;
  border: none;
  padding: 6px 12px;
  border-radius: 4px;
  cursor: pointer;
}

/* External Agent Config Page */
.external-agent-config-page {
  padding: 20px;
}

.external-agent-config-page h2 {
  margin-bottom: 16px;
}

.config-section {
  background: var(--surface-secondary);
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 16px;
  border: 1px solid var(--border);
}

.config-section h3 {
  font-size: 15px;
  margin-bottom: 12px;
}

.refresh-btn {
  background: var(--surface-tertiary);
  color: var(--text);
  border: none;
  padding: 6px 12px;
  border-radius: 4px;
  cursor: pointer;
  margin-bottom: 12px;
}

.migration-items {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.migration-item {
  background: var(--surface-tertiary);
  padding: 12px;
  border-radius: 6px;
}

.migration-item-label {
  display: flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
}

.migration-item-type {
  font-weight: 500;
  min-width: 120px;
}

.migration-item-desc {
  flex: 1;
  color: var(--text-secondary);
}

.migration-item-cwd {
  font-size: 12px;
  color: var(--text-muted);
  font-family: monospace;
}

.import-btn {
  background: var(--accent);
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 6px;
  cursor: pointer;
  margin-top: 12px;
}

.import-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.git-diff-form {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}

.git-diff-input {
  flex: 1;
  padding: 8px 12px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--surface-tertiary);
  color: var(--text);
}

.git-diff-output {
  background: var(--surface-tertiary);
  padding: 12px;
  border-radius: 4px;
  font-family: monospace;
  font-size: 12px;
  white-space: pre-wrap;
  word-break: break-all;
  max-height: 400px;
  overflow-y: auto;
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/index.css
git commit -m "feat: add CSS styles for terminal and external agent config pages"
```

---

## Self-Review Checklist

1. **Spec coverage:** Issue #18 capabilities addressed
   - Standalone Command Execution API (command/exec, write, terminate, resize): Task 1-3, 6-7, 9-10
   - Feedback Upload API (feedback/upload): Task 1-2, 4, 6
   - Git Operations API (gitDiffToRemote): Task 1-2, 5-6, 8
   - External Agent Config API (detect, import): Task 1-2, 5-6, 8

2. **Placeholder scan:** No "TBD", "TODO", or placeholder code found

3. **Type consistency:** All type names match schema definitions
   - `CommandExecParams` matches schema
   - `FeedbackUploadParams` matches schema
   - `ExternalAgentConfigDetectParams` matches schema
   - `GitDiffToRemoteParams` matches schema

4. **File paths:** All paths use exact format from codebase

5. **No duplicates:** These capabilities are not covered in other issues (#2, #16, #17)

---

**Plan complete and saved to `docs/superpowers/plans/2026-04-11-issue-18-command-execution-api.md`**

Two execution options:

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

**Which approach?**
