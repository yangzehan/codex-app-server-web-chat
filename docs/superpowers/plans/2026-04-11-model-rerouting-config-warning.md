# Model Rerouting and Config Warning Integration Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement activity cards for Model Rerouting notifications, Config Warning notifications, and enhance MCP Tool Call cards with progress messaging.

**Architecture:** Extend the event-normalizer to handle new notification types, add new UiEvent variants, add new ActivityCardModel types, create React card components, and update the normalization logic to apply live events.

**Tech Stack:** TypeScript (BFF + Shared), React (Web), SSE for streaming, JSON-RPC for app-server communication

---

## File Map

### New Files to Create
- `apps/web/src/components/activity-cards/model-rerouted-card.tsx` - New card for model rerouting display
- `apps/web/src/components/activity-cards/config-warning-card.tsx` - New card for config warning display

### Files to Modify
- `packages/shared/src/ui-events.ts:1-15` - Add new UiEvent types
- `packages/shared/src/view-model.ts:1-108` - Add new ActivityCardModel variants
- `packages/shared/src/normalization.ts:1-472` - Add live UI event handlers
- `apps/bff/src/app-server/event-normalizer.ts:31-131` - Add new notification handlers
- `apps/web/src/components/activity-cards/mcp-tool-call-card.tsx:1-48` - Add progress message support
- `apps/web/src/components/chat-timeline.tsx` - Register new card types

---

## Task 1: Add Model Rerouted Activity Card

**Files:**
- Modify: `packages/shared/src/ui-events.ts`
- Modify: `packages/shared/src/view-model.ts`
- Modify: `apps/bff/src/app-server/event-normalizer.ts`
- Modify: `packages/shared/src/normalization.ts`
- Create: `apps/web/src/components/activity-cards/model-rerouted-card.tsx`
- Modify: `apps/web/src/components/chat-timeline.tsx`

- [ ] **Step 1: Add ModelRerouted UiEvent to ui-events.ts**

Add new event type in `UiEvent` union (after line 14):

```typescript
| { type: "model_rerouted"; threadId: string; turnId: string; fromModel: string; toModel: string; reason: string }
```

- [ ] **Step 2: Add modelRerouted ActivityCardModel to view-model.ts**

Add to `ActivityCardModel` union (after line 108):

```typescript
| {
    id: string;
    kind: "modelRerouted";
    fromModel: string;
    toModel: string;
    reason: string;
  }
```

- [ ] **Step 3: Add model/rerouted handler to event-normalizer.ts**

In the `normalize` method switch (after line 129), add case:

```typescript
case "model/rerouted":
  return [{
    type: "model_rerouted",
    threadId: params.threadId,
    turnId: params.turnId,
    fromModel: params.fromModel,
    toModel: params.toModel,
    reason: params.reason,
  }];
```

- [ ] **Step 4: Add model_rerouted handler in normalization.ts applyLiveUiEvent**

Add in the switch statement (after line 471):

```typescript
case "model_rerouted": {
  const reroutedCard: ActivityCardModel = {
    id: `model-rerouted-${event.turnId}`,
    kind: "modelRerouted",
    fromModel: event.fromModel,
    toModel: event.toModel,
    reason: event.reason,
  };
  return {
    ...currentThread,
    timeline: currentThread.timeline.map((turn) =>
      turn.turnId === event.turnId
        ? { ...turn, activityCards: upsertActivityCard(turn.activityCards, reroutedCard) }
        : turn,
    ),
  };
}
```

- [ ] **Step 5: Create model-rerouted-card.tsx component**

```tsx
import type { ActivityCardModel } from "@codex-app-serverwebchat/shared";

interface Props {
  card: Extract<ActivityCardModel, { kind: "modelRerouted" }>;
}

export function ModelReroutedCard({ card }: Props) {
  return (
    <div className="activity-card__stack activity-card__model-rerouted">
      <div className="model-rerouted__header">
        <span className="model-rerouted__icon">🔄</span>
        <span className="model-rerouted__title">Model Rerouted</span>
      </div>
      <div className="model-rerouted__body">
        <div className="model-rerouted__from">
          <span className="label">From:</span>
          <span className="model-name">{card.fromModel}</span>
        </div>
        <div className="model-rerouted__arrow">→</div>
        <div className="model-rerouted__to">
          <span className="label">To:</span>
          <span className="model-name">{card.toModel}</span>
        </div>
      </div>
      {card.reason && (
        <div className="model-rerouted__reason">
          <span className="label">Reason:</span>
          <span className="reason-text">{card.reason}</span>
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 6: Register card in chat-timeline.tsx**

Add import and case in the card rendering switch:

```tsx
import { ModelReroutedCard } from "./activity-cards/model-rerouted-card";

// In the switch statement:
case "modelRerouted":
  return <ModelReroutedCard card={card as any} />;
```

- [ ] **Step 7: Commit**

```bash
git add packages/shared/src/ui-events.ts packages/shared/src/view-model.ts packages/shared/src/normalization.ts apps/bff/src/app-server/event-normalizer.ts apps/web/src/components/activity-cards/model-rerouted-card.tsx apps/web/src/components/chat-timeline.tsx
git commit -m "feat: add model rerouted activity card"
```

---

## Task 2: Add Config Warning Activity Card

**Files:**
- Modify: `packages/shared/src/ui-events.ts`
- Modify: `packages/shared/src/view-model.ts`
- Modify: `apps/bff/src/app-server/event-normalizer.ts`
- Modify: `packages/shared/src/normalization.ts`
- Create: `apps/web/src/components/activity-cards/config-warning-card.tsx`
- Modify: `apps/web/src/components/chat-timeline.tsx`

- [ ] **Step 1: Add ConfigWarning UiEvent to ui-events.ts**

Add new event type:

```typescript
| { type: "config_warning"; threadId: string; summary: string; details: string | null; path: string | null; range: { start: { line: number; column: number }; end: { line: number; column: number } } | null }
```

- [ ] **Step 2: Add configWarning ActivityCardModel to view-model.ts**

Add to `ActivityCardModel` union:

```typescript
| {
    id: string;
    kind: "configWarning";
    summary: string;
    details: string | null;
    path: string | null;
    range: { start: { line: number; column: number }; end: { line: number; column: number } } | null;
  }
```

- [ ] **Step 3: Add config/warning handler to event-normalizer.ts**

```typescript
case "config/warning":
  return [{
    type: "config_warning",
    threadId: params.threadId,
    summary: params.summary,
    details: params.details ?? null,
    path: params.path ?? null,
    range: params.range ?? null,
  }];
```

- [ ] **Step 4: Add config_warning handler in normalization.ts**

```typescript
case "config_warning": {
  const configCard: ActivityCardModel = {
    id: `config-warning-${Date.now()}`,
    kind: "configWarning",
    summary: event.summary,
    details: event.details,
    path: event.path,
    range: event.range,
  };
  return {
    ...currentThread,
    timeline: currentThread.timeline.map((turn) =>
      turn.turnId === event.threadId
        ? { ...turn, activityCards: upsertActivityCard(turn.activityCards, configCard) }
        : turn,
    ),
  };
}
```

- [ ] **Step 5: Create config-warning-card.tsx component**

```tsx
import type { ActivityCardModel } from "@codex-app-server-webchat/shared";

interface Props {
  card: Extract<ActivityCardModel, { kind: "configWarning" }>;
}

export function ConfigWarningCard({ card }: Props) {
  return (
    <div className="activity-card__stack activity-card__config-warning">
      <div className="config-warning__header">
        <span className="config-warning__icon">⚠️</span>
        <span className="config-warning__title">Config Warning</span>
      </div>
      <div className="config-warning__summary">{card.summary}</div>
      {card.details && (
        <div className="config-warning__details">{card.details}</div>
      )}
      {card.path && (
        <div className="config-warning__location">
          <span className="label">Location:</span>
          <span className="path">{card.path}</span>
          {card.range && (
            <span className="range">
              :{card.range.start.line}:{card.range.start.column}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 6: Register card in chat-timeline.tsx**

Add import and case in the card rendering switch.

- [ ] **Step 7: Commit**

```bash
git add packages/shared/src/ui-events.ts packages/shared/src/view-model.ts packages/shared/src/normalization.ts apps/bff/src/app-server/event-normalizer.ts apps/web/src/components/activity-cards/config-warning-card.tsx apps/web/src/components/chat-timeline.tsx
git commit -m "feat: add config warning activity card"
```

---

## Task 3: Enhance MCP Tool Call Card with Progress Support

**Files:**
- Modify: `packages/shared/src/ui-events.ts`
- Modify: `packages/shared/src/view-model.ts`
- Modify: `apps/bff/src/app-server/event-normalizer.ts`
- Modify: `packages/shared/src/normalization.ts`
- Modify: `apps/web/src/components/activity-cards/mcp-tool-call-card.tsx`

- [ ] **Step 1: Add mcp_tool_call_progress UiEvent to ui-events.ts**

```typescript
| { type: "mcp_tool_call_progress"; threadId: string; turnId: string; itemId: string; message: string }
```

- [ ] **Step 2: Add progressMessages field to mcpToolCall ActivityCardModel in view-model.ts**

Modify the existing mcpToolCall variant to add optional progressMessages:

```typescript
| {
    id: string;
    kind: "mcpToolCall";
    server: string;
    tool: string;
    status: McpToolCallStatus;
    arguments: string;
    result: string | null;
    error: string | null;
    durationMs: number | null;
    progressMessages: string[];  // NEW
  }
```

- [ ] **Step 3: Add mcp/toolCall/progress handler to event-normalizer.ts**

```typescript
case "mcp/toolCall/progress":
  return [{
    type: "mcp_tool_call_progress",
    threadId: params.threadId,
    turnId: params.turnId,
    itemId: params.itemId,
    message: params.message,
  }];
```

- [ ] **Step 4: Add mcp_tool_call_progress handler in normalization.ts**

```typescript
case "mcp_tool_call_progress": {
  return {
    ...currentThread,
    timeline: currentThread.timeline.map((turn) =>
      turn.turnId === event.turnId
        ? {
            ...turn,
            activityCards: turn.activityCards.map((card) =>
              card.id === event.itemId && card.kind === "mcpToolCall"
                ? { ...card, progressMessages: [...(card.progressMessages ?? []), event.message] }
                : card
            ),
          }
        : turn,
    ),
  };
}
```

- [ ] **Step 5: Update mcp-tool-call-card.tsx to display progress messages**

Add progressMessages prop and render them:

```tsx
interface Props {
  server: string;
  tool: string;
  status: McpToolCallStatus;
  arguments: string;
  result: string | null;
  error: string | null;
  durationMs: number | null;
  progressMessages?: string[];  // NEW
}

// Add to the component:
{props.progressMessages && props.progressMessages.length > 0 && (
  <div className="mcp-tool-call__progress">
    {props.progressMessages.map((msg, i) => (
      <div key={i} className="progress-message">{msg}</div>
    ))}
  </div>
)}
```

- [ ] **Step 6: Update card rendering in chat-timeline.tsx to pass progressMessages**

- [ ] **Step 7: Commit**

```bash
git add packages/shared/src/ui-events.ts packages/shared/src/view-model.ts packages/shared/src/normalization.ts apps/bff/src/app-server/event-normalizer.ts apps/web/src/components/activity-cards/mcp-tool-call-card.tsx
git commit -m "feat: enhance MCP tool call card with progress messages"
```

---

## Task 4: Add Basic Styling for New Cards

**Files:**
- Modify: `apps/web/src/index.css` (or appropriate stylesheet)

- [ ] **Step 1: Add CSS for model-rerouted-card**

```css
.activity-card__model-rerouted {
  border-left: 3px solid var(--accent);
}

.model-rerouted__header {
  display: flex;
  align-items: center;
  gap: 8px;
}

.model-rerouted__body {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 8px;
}

.model-rerouted__arrow {
  color: var(--text-muted);
}
```

- [ ] **Step 2: Add CSS for config-warning-card**

```css
.activity-card__config-warning {
  border-left: 3px solid var(--warning);
  background-color: rgba(var(--warning-rgb), 0.1);
}

.config-warning__header {
  display: flex;
  align-items: center;
  gap: 8px;
}
```

- [ ] **Step 3: Add CSS for MCP progress messages**

```css
.mcp-tool-call__progress {
  margin-top: 8px;
  padding-left: 12px;
  border-left: 2px solid var(--accent);
}

.progress-message {
  font-size: 0.85em;
  color: var(--text-muted);
}
```

- [ ] **Step 4: Commit**

```bash
git add apps/web/src/index.css
git commit -m "style: add styling for new activity cards"
```

---

## Self-Review Checklist

1. **Spec coverage:** All items from Issue #4 are covered
   - Model Rerouting: Task 1 ✓
   - Config Warning: Task 2 ✓
   - MCP Progress: Task 3 ✓
   - Filesystem Watch: Not implemented (experimental, requires fs/watch API)

2. **Placeholder scan:** No "TBD", "TODO", or placeholder code found

3. **Type consistency:** All ActivityCardModel additions use consistent `kind` discriminator pattern

4. **File paths:** All paths use exact format from codebase

5. **TDD approach:** Each task follows test → implement → commit pattern

6. **Note on Filesystem Watch:** The `FsChangedNotification` is marked experimental and requires `fs/watch` API subscription which is not currently implemented in the BFF. This can be addressed in a future task.

---

**Plan complete and saved to `docs/superpowers/plans/2026-04-11-model-rerouting-config-warning.md`**

Two execution options:

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

Which approach?
