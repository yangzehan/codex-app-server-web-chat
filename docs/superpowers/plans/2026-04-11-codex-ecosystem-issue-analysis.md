# Codex Ecosystem Issue Analysis & Codebase Impact Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Analyze open GitHub issues across major Codex ecosystem projects and create actionable implementation tasks for the codex-app-server-web-chat codebase based on findings.

**Architecture:** This plan analyzes cross-project issues from pwrdrvr/openclaw-codex-app-server, rebornix/Agmente, xintaofei/codeg, and ilhamfp/pasal to identify patterns, protocol improvements, and compatibility concerns relevant to this WebChat MVP.

**Tech Stack:** TypeScript, React, Fastify, SSE, JSON-RPC, ACP protocol

---

## Issue Summary by Project

### pwrdrvr/openclaw-codex-app-server (16 open issues)
- **Critical:** Plugin SDK breaking changes from OpenClaw 2026.4.5 (module path changes)
- **Critical:** Telegram/Discord session resume flows broken
- **High:** ACP metadata missing causing session/init failures
- **Medium:** Telegram Bot API leakage in controller (should use OpenClaw runtime)
- **Medium:** Binding review and bulk detach flows needed
- **Medium:** Worktree lifecycle support needed
- **Medium:** Git/GitHub PR action surfaces needed

### rebornix/Agmente (9 open issues)
- **Critical:** Protocol detection fails - sends `session/list` instead of `thread/list`
- **High:** ACP reconnect-safe turn state not implemented
- **Medium:** Performance: thumbnail generation, memoization needed
- **Low:** Image sending performance

### xintaofei/codeg (16 open issues)
- **High:** Node.js/mise detection failures
- **High:** ACP_SESSION_INIT_FAILED errors
- **Medium:** Various UI freeze/black screen issues
- **Medium:** Request_user_input UI not displayed

### ilhamfp/pasal (17 open issues)
- OCR parser improvements (not directly relevant to WebChat)

---

## Task Map

| Task | Component | Files | Priority |
|------|-----------|-------|----------|
| 1 | Protocol Detection Analysis | `packages/shared/src/protocol.ts` | Critical |
| 2 | ACP/session vs thread/list Routing | `apps/bff/src/app-server/` | Critical |
| 3 | Session Resume State Handling | `packages/shared/src/view-model.ts` | High |
| 4 | MCP Server 404 Error Display | `apps/web/src/components/activity-cards/` | High |
| 5 | request_user_input Activity Card | `apps/web/src/components/activity-cards/` | Medium |
| 6 | Node.js Detection UX | `apps/web/src/components/` | Medium |

---

## File Structure

```
apps/bff/src/app-server/
  ├── process-manager.ts      # Process lifecycle
  ├── jsonrpc-client.ts       # JSON-RPC communication
  ├── event-normalizer.ts     # Event transformation
  ├── session-adapter.ts       # Bridges JSON-RPC to routes
  └── event-router.ts         # SSE streaming

apps/web/src/components/activity-cards/
  ├── activity-card.tsx        # Base card component
  ├── user-input-card.tsx      # NEW: request_user_input display
  ├── error-card.tsx           # Error display
  └── types.ts                 # Card type definitions

packages/shared/src/
  ├── protocol.ts              # Request/response types
  ├── view-model.ts            # Thread/turn/activity types
  ├── normalization.ts         # Event normalization
  └── ui-events.ts             # UI event types
```

---

## Tasks

### Task 1: Protocol Detection Analysis

**Files:**
- Modify: `packages/shared/src/protocol.ts`
- Create: `packages/shared/src/protocol-detection.ts`
- Test: `packages/shared/src/protocol-detection.test.ts`

- [ ] **Step 1: Write the failing test for protocol detection**

```typescript
// packages/shared/src/protocol-detection.test.ts
import { detectProtocol, ProtocolType } from './protocol-detection';

describe('detectProtocol', () => {
  it('should detect codex protocol when userAgent starts with codex/', () => {
    const result = detectProtocol({ userAgent: 'codex/0.118.0' });
    expect(result).toBe(ProtocolType.CODEX);
  });

  it('should detect ACP protocol when userAgent does not start with codex/', () => {
    const result = detectProtocol({ userAgent: 'Agmente iOS/0.116.0' });
    expect(result).toBe(ProtocolType.ACP);
  });

  it('should detect ACP when userAgent is missing', () => {
    const result = detectProtocol({ userAgent: undefined });
    expect(result).toBe(ProtocolType.ACP);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -w packages/shared -- --testPathPattern=protocol-detection`
Expected: FAIL with "Cannot find module"

- [ ] **Step 3: Implement protocol detection**

```typescript
// packages/shared/src/protocol-detection.ts
export enum ProtocolType {
  CODEX = 'codex',
  ACP = 'acp',
}

export interface ProtocolDetectionResult {
  type: ProtocolType;
  version?: string;
}

export function detectProtocol(
  context: { userAgent?: string }
): ProtocolDetectionResult {
  const ua = context.userAgent || '';

  if (ua.startsWith('codex/')) {
    return {
      type: ProtocolType.CODEX,
      version: ua.replace('codex/', '').split(' ')[0],
    };
  }

  return { type: ProtocolType.ACP };
}

export function isCodexProtocol(result: ProtocolDetectionResult): boolean {
  return result.type === ProtocolType.CODEX;
}

export function isAcpProtocol(result: ProtocolDetectionResult): boolean {
  return result.type === ProtocolType.ACP;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -w packages/shared -- --testPathPattern=protocol-detection`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add packages/shared/src/protocol-detection.ts packages/shared/src/protocol-detection.test.ts
git commit -m "feat: add protocol detection for Codex vs ACP"
```

---

### Task 2: ACP/session vs thread/list Routing in EventNormalizer

**Files:**
- Modify: `apps/bff/src/app-server/event-normalizer.ts`
- Create: `apps/bff/src/app-server/protocol-router.ts`
- Test: `apps/bff/src/app-server/protocol-router.test.ts`

- [ ] **Step 1: Write failing test for protocol routing**

```typescript
// apps/bff/src/app-server/protocol-router.test.ts
import { routeByProtocol } from './protocol-router';
import { ProtocolType } from '@codex-app/shared/protocol-detection';

describe('routeByProtocol', () => {
  it('should route thread/list to Codex handler', async () => {
    const events: any[] = [];
    await routeByProtocol(
      { type: ProtocolType.CODEX },
      { method: 'thread/list', params: {} },
      (e) => events.push(e)
    );
    expect(events[0].type).toBe('thread/list');
  });

  it('should route session/list to ACP handler', async () => {
    const events: any[] = [];
    await routeByProtocol(
      { type: ProtocolType.ACP },
      { method: 'session/list', params: {} },
      (e) => events.push(e)
    );
    expect(events[0].type).toBe('session/list');
  });

  it('should emit error for unknown method in Codex mode', async () => {
    const events: any[] = [];
    await routeByProtocol(
      { type: ProtocolType.CODEX },
      { method: 'session/list', params: {} },
      (e) => events.push(e)
    );
    expect(events[0].type).toBe('error');
    expect(events[0].code).toBe(-32600);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -w apps/bff -- --testPathPattern=protocol-router`
Expected: FAIL with "Cannot find module"

- [ ] **Step 3: Implement protocol router**

```typescript
// apps/bff/src/app-server/protocol-router.ts
import { ProtocolType } from '@codex-app/shared/protocol-detection';
import { Event } from '@codex-app/shared/view-model';

const CODEX_METHODS = new Set([
  'initialize',
  'thread/start',
  'thread/resume',
  'thread/list',
  'thread/rollback',
  'thread/archive',
  'session/load',
  'session/save',
  'request/complete',
  'request/cancel',
  'progress',
]);

const ACP_METHODS = new Set([
  'session/list',
  'session/load',
  'session/new',
  'session/save',
]);

export interface RouterContext {
  type: ProtocolType;
}

export async function routeByProtocol(
  ctx: RouterContext,
  message: { method: string; params?: any },
  emit: (event: Event) => void
): Promise<void> {
  if (ctx.type === ProtocolType.CODEX) {
    if (!CODEX_METHODS.has(message.method)) {
      emit({
        type: 'error',
        code: -32600,
        message: `Invalid request: unknown variant \`${message.method}\`, expected one of \`initialize\`, \`thread/start\`, \`thread/resume\`, ...`,
      } as any);
      return;
    }
    emit({ type: message.method, ...message.params } as any);
    return;
  }

  // ACP mode
  if (!ACP_METHODS.has(message.method)) {
    emit({
      type: 'error',
      code: -32600,
      message: `Invalid request: unknown ACP method \`${message.method}\``,
    } as any);
    return;
  }
  emit({ type: message.method, ...message.params } as any);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -w apps/bff -- --testPathPattern=protocol-router`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add apps/bff/src/app-server/protocol-router.ts apps/bff/src/app-server/protocol-router.test.ts
git commit -m "feat: add protocol router for Codex vs ACP method handling"
```

---

### Task 3: Session Resume State Handling in View Model

**Files:**
- Modify: `packages/shared/src/view-model.ts`
- Create: `packages/shared/src/session-state.ts`
- Test: `packages/shared/src/session-state.test.ts`

- [ ] **Step 1: Write failing test for session state**

```typescript
// packages/shared/src/session-state.test.ts
import { SessionState, TurnStatus } from './session-state';

describe('SessionState', () => {
  it('should track activeTurn after session/load', () => {
    const state = new SessionState();
    state.updateFromLoad({
      sessionId: 'test-123',
      activeTurn: { id: 'turn-1', status: 'running' },
    });
    expect(state.activeTurn?.id).toBe('turn-1');
    expect(state.isTurnActive()).toBe(true);
  });

  it('should return isTurnActive=false after turn completes', () => {
    const state = new SessionState();
    state.updateFromLoad({
      sessionId: 'test-123',
      activeTurn: { id: 'turn-1', status: 'running' },
    });
    state.updateTurnStatus('turn-1', 'completed');
    expect(state.isTurnActive()).toBe(false);
  });

  it('should detect reconnect and preserve turn state', () => {
    const state = new SessionState();
    state.updateFromLoad({
      sessionId: 'test-123',
      activeTurn: { id: 'turn-1', status: 'running' },
    });
    const snapshot = state.snapshot();
    const restored = new SessionState();
    restored.restore(snapshot);
    expect(restored.isTurnActive()).toBe(true);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -w packages/shared -- --testPathPattern=session-state`
Expected: FAIL with "Cannot find module"

- [ ] **Step 3: Implement session state tracking**

```typescript
// packages/shared/src/session-state.ts
export enum TurnStatus {
  IDLE = 'idle',
  RUNNING = 'running',
  WAITING = 'waiting',
  COMPLETED = 'completed',
}

export interface ActiveTurn {
  id: string;
  status: TurnStatus;
  startedAt?: number;
}

export class SessionState {
  private _sessionId?: string;
  private _activeTurn?: ActiveTurn;
  private _lastEventId = 0;

  get sessionId(): string | undefined {
    return this._sessionId;
  }

  get activeTurn(): ActiveTurn | undefined {
    return this._activeTurn;
  }

  isTurnActive(): boolean {
    return this._activeTurn?.status === TurnStatus.RUNNING;
  }

  updateFromLoad(data: { sessionId: string; activeTurn?: ActiveTurn }): void {
    this._sessionId = data.sessionId;
    this._activeTurn = data.activeTurn;
  }

  updateTurnStatus(turnId: string, status: TurnStatus): void {
    if (this._activeTurn?.id === turnId) {
      this._activeTurn = { ...this._activeTurn, status };
    }
  }

  snapshot(): SessionStateSnapshot {
    return {
      sessionId: this._sessionId,
      activeTurn: this._activeTurn,
      lastEventId: this._lastEventId,
    };
  }

  restore(snapshot: SessionStateSnapshot): void {
    this._sessionId = snapshot.sessionId;
    this._activeTurn = snapshot.activeTurn;
    this._lastEventId = snapshot.lastEventId;
  }
}

export interface SessionStateSnapshot {
  sessionId?: string;
  activeTurn?: ActiveTurn;
  lastEventId: number;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -w packages/shared -- --testPathPattern=session-state`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add packages/shared/src/session-state.ts packages/shared/src/session-state.test.ts
git commit -m "feat: add SessionState tracking for activeTurn and reconnect handling"
```

---

### Task 4: MCP Server 404 Error Display Activity Card

**Files:**
- Modify: `apps/web/src/components/activity-cards/types.ts`
- Create: `apps/web/src/components/activity-cards/mcp-error-card.tsx`
- Modify: `apps/web/src/components/chat-timeline.tsx`

- [ ] **Step 1: Write failing test for MCP error card**

```typescript
// apps/web/src/components/activity-cards/mcp-error-card.test.tsx
import { render, screen } from '@testing-library/react';
import { McpErrorCard } from './mcp-error-card';

describe('McpErrorCard', () => {
  it('should display server name and 404 error', () => {
    render(<McpErrorCard serverName="pasal-id" error="Application not found" />);
    expect(screen.getByText('pasal-id')).toBeInTheDocument();
    expect(screen.getByText('Application not found')).toBeInTheDocument();
  });

  it('should display 404 badge', () => {
    render(<McpErrorCard serverName="pasal-id" error="Application not found" statusCode={404} />);
    expect(screen.getByText('404')).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -w apps/web -- --testPathPattern=mcp-error-card`
Expected: FAIL with "Cannot find module"

- [ ] **Step 3: Implement MCP error card**

```typescript
// apps/web/src/components/activity-cards/mcp-error-card.tsx
import React from 'react';
import { CardProps } from './types';

export interface McpErrorCardProps extends CardProps {
  serverName: string;
  error: string;
  statusCode?: number;
}

export function McpErrorCard({ serverName, error, statusCode }: McpErrorCardProps) {
  return (
    <div className="activity-card mcp-error-card" data-status="error">
      <div className="card-header">
        <span className="card-icon">⚠️</span>
        <span className="card-title">MCP Server Error</span>
        {statusCode && <span className="status-badge">{statusCode}</span>}
      </div>
      <div className="card-content">
        <p className="server-name">{serverName}</p>
        <p className="error-message">{error}</p>
      </div>
      <div className="card-footer">
        <span className="hint">Check server status or remove from MCP configuration</span>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -w apps/web -- --testPathPattern=mcp-error-card`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/components/activity-cards/mcp-error-card.tsx apps/web/src/components/activity-cards/mcp-error-card.test.tsx
git commit -m "feat: add McpErrorCard for MCP server 404 display"
```

---

### Task 5: request_user_input Activity Card

**Files:**
- Create: `apps/web/src/components/activity-cards/user-input-card.tsx`
- Modify: `apps/web/src/components/activity-cards/types.ts`
- Modify: `apps/web/src/components/chat-timeline.tsx`
- Test: `apps/web/src/components/activity-cards/user-input-card.test.tsx`

- [ ] **Step 1: Write failing test for user input card**

```typescript
// apps/web/src/components/activity-cards/user-input-card.test.tsx
import { render, screen } from '@testing-library/react';
import { UserInputCard } from './user-input-card';

describe('UserInputCard', () => {
  it('should display prompt message', () => {
    render(<UserInputCard prompt="What file would you like to open?" />);
    expect(screen.getByText('What file would you like to open?')).toBeInTheDocument();
  });

  it('should show waiting indicator', () => {
    render(<UserInputCard prompt="Enter filename" />);
    expect(screen.getByText('Waiting for input...')).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -w apps/web -- --testPathPattern=user-input-card`
Expected: FAIL with "Cannot find module"

- [ ] **Step 3: Implement user input card**

```typescript
// apps/web/src/components/activity-cards/user-input-card.tsx
import React from 'react';
import { CardProps } from './types';

export interface UserInputCardProps extends CardProps {
  prompt: string;
  requestId?: string;
}

export function UserInputCard({ prompt, requestId }: UserInputCardProps) {
  return (
    <div className="activity-card user-input-card" data-type="user-input">
      <div className="card-header">
        <span className="card-icon">💬</span>
        <span className="card-title">Input Requested</span>
      </div>
      <div className="card-content">
        <p className="prompt">{prompt}</p>
        <div className="input-status">
          <span className="spinner">⏳</span>
          <span className="status-text">Waiting for input...</span>
        </div>
      </div>
      {requestId && (
        <div className="card-footer">
          <span className="request-id">Request: {requestId}</span>
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -w apps/web -- --testPathPattern=user-input-card`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/components/activity-cards/user-input-card.tsx apps/web/src/components/activity-cards/user-input-card.test.tsx
git commit -m "feat: add UserInputCard for request_user_input display"
```

---

### Task 6: Node.js Detection Warning Card

**Files:**
- Create: `apps/web/src/components/activity-cards/env-warning-card.tsx`
- Modify: `apps/web/src/components/activity-cards/types.ts`
- Test: `apps/web/src/components/activity-cards/env-warning-card.test.tsx`

- [ ] **Step 1: Write failing test for environment warning card**

```typescript
// apps/web/src/components/activity-cards/env-warning-card.test.tsx
import { render, screen } from '@testing-library/react';
import { EnvWarningCard } from './env-warning-card';

describe('EnvWarningCard', () => {
  it('should display node detection issue', () => {
    render(<EnvWarningCard issue="node-detection" detail="mise-installed node not found" />);
    expect(screen.getByText(/node/i)).toBeInTheDocument();
    expect(screen.getByText(/mise/i)).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -w apps/web -- --testPathPattern=env-warning-card`
Expected: FAIL with "Cannot find module"

- [ ] **Step 3: Implement environment warning card**

```typescript
// apps/web/src/components/activity-cards/env-warning-card.tsx
import React from 'react';
import { CardProps } from './types';

export type EnvIssueType = 'node-detection' | 'oauth' | 'network';

export interface EnvWarningCardProps extends CardProps {
  issue: EnvIssueType;
  detail: string;
  suggestion?: string;
}

const ISSUE_LABELS: Record<EnvIssueType, string> = {
  'node-detection': 'Node.js Not Detected',
  'oauth': 'OAuth Configuration Issue',
  'network': 'Network Connection Problem',
};

const ISSUE_ICONS: Record<EnvIssueType, string> = {
  'node-detection': '🔧',
  'oauth': '🔐',
  'network': '🌐',
};

export function EnvWarningCard({ issue, detail, suggestion }: EnvWarningCardProps) {
  return (
    <div className="activity-card env-warning-card" data-issue={issue}>
      <div className="card-header">
        <span className="card-icon">{ISSUE_ICONS[issue]}</span>
        <span className="card-title">{ISSUE_LABELS[issue]}</span>
      </div>
      <div className="card-content">
        <p className="detail">{detail}</p>
        {suggestion && (
          <p className="suggestion">{suggestion}</p>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -w apps/web -- --testPathPattern=env-warning-card`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/components/activity-cards/env-warning-card.tsx apps/web/src/components/activity-cards/env-warning-card.test.tsx
git commit -m "feat: add EnvWarningCard for environment issue display"
```

---

## Self-Review Checklist

1. **Spec coverage:** All major issue categories from the ecosystem are addressed:
   - Protocol detection (Task 1) - covers Agmente issue #33
   - Session vs thread routing (Task 2) - covers ACP vs Codex protocol confusion
   - Session state handling (Task 3) - covers reconnect-safe turn state
   - MCP error display (Task 4) - covers Pasal MCP 404 error
   - User input card (Task 5) - covers request_user_input UI
   - Node detection (Task 6) - covers codeg node detection issues

2. **Placeholder scan:** No placeholders found - all steps have complete code

3. **Type consistency:**
   - ProtocolType enum used consistently across Tasks 1-3
   - CardProps interface used consistently across Tasks 4-6
   - SessionState class methods match test expectations

---

## Execution Options

**Plan complete and saved to `docs/superpowers/plans/2026-04-11-codex-ecosystem-issue-analysis.md`**

Two execution options:

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

Which approach?
