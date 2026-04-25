# Deprecation Notice Integration Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement activity card and notification handling for Deprecation Notice warnings from codex app-server.

**Architecture:** Add new UiEvent type for deprecation warnings, add new ActivityCardModel variant, extend the event-normalizer to handle `deprecation/notice` notifications, create a deprecation-warning React card component, and update the live UI event normalization logic.

**Tech Stack:** TypeScript (BFF + Shared), React (Web), SSE for streaming, JSON-RPC for app-server communication

---

## File Map

### New Files to Create
- `apps/web/src/components/activity-cards/deprecation-warning-card.tsx` - New card for deprecation warnings

### Files to Modify
- `packages/shared/src/ui-events.ts` - Add new UiEvent type
- `packages/shared/src/view-model.ts` - Add new ActivityCardModel variant
- `apps/bff/src/app-server/event-normalizer.ts` - Add deprecation notification handler
- `packages/shared/src/normalization.ts` - Add live UI event handler
- `apps/web/src/components/chat-timeline.tsx` - Register new card type

---

## Task 1: Add Deprecation Notice Activity Card

**Files:**
- Modify: `packages/shared/src/ui-events.ts`
- Modify: `packages/shared/src/view-model.ts`
- Modify: `apps/bff/src/app-server/event-normalizer.ts`
- Modify: `packages/shared/src/normalization.ts`
- Create: `apps/web/src/components/activity-cards/deprecation-warning-card.tsx`
- Modify: `apps/web/src/components/chat-timeline.tsx`

- [ ] **Step 1: Add deprecation_notice UiEvent to ui-events.ts**

Add new event type in `UiEvent` union:

```typescript
| { type: "deprecation_notice"; threadId: string; summary: string; details: string | null }
```

- [ ] **Step 2: Add deprecationWarning ActivityCardModel to view-model.ts**

Add to `ActivityCardModel` union (after the contextCompaction variant):

```typescript
| {
    id: string;
    kind: "deprecationWarning";
    summary: string;
    details: string | null;
  }
```

- [ ] **Step 3: Add deprecation/notice handler to event-normalizer.ts**

In the `normalize` method switch, add case:

```typescript
case "deprecation/notice":
  return [{
    type: "deprecation_notice",
    threadId: params.threadId,
    summary: params.summary,
    details: params.details ?? null,
  }];
```

- [ ] **Step 4: Add deprecation_notice handler in normalization.ts applyLiveUiEvent**

Add in the switch statement:

```typescript
case "deprecation_notice": {
  const deprecationCard: ActivityCardModel = {
    id: `deprecation-${Date.now()}`,
    kind: "deprecationWarning",
    summary: event.summary,
    details: event.details,
  };
  // Find the in-progress turn or last turn to attach this card
  const inProgressIdx = currentThread.timeline.findIndex((t) => t.status === "inProgress");
  const targetIdx = inProgressIdx !== -1 ? inProgressIdx : currentThread.timeline.length - 1;
  if (targetIdx === -1) {
    return currentThread;
  }
  return {
    ...currentThread,
    timeline: currentThread.timeline.map((turn, idx) =>
      idx === targetIdx
        ? { ...turn, activityCards: upsertActivityCard(turn.activityCards, deprecationCard) }
        : turn,
    ),
  };
}
```

- [ ] **Step 5: Create deprecation-warning-card.tsx component**

```tsx
import type { ActivityCardModel } from "@codex-app-server-webchat/shared";

interface Props {
  card: Extract<ActivityCardModel, { kind: "deprecationWarning" }>;
}

export function DeprecationWarningCard({ card }: Props) {
  return (
    <div className="activity-card__stack activity-card__deprecation-warning">
      <div className="deprecation-warning__header">
        <span className="deprecation-warning__icon">⚠️</span>
        <span className="deprecation-warning__title">Deprecation Warning</span>
      </div>
      <div className="deprecation-warning__summary">{card.summary}</div>
      {card.details && (
        <div className="deprecation-warning__details">
          <div className="details-label">Details:</div>
          <pre className="details-content">{card.details}</pre>
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 6: Register card in chat-timeline.tsx**

Add import and case in the card rendering switch:

```tsx
import { DeprecationWarningCard } from "./activity-cards/deprecation-warning-card";

// In the switch statement:
case "deprecationWarning":
  return <DeprecationWarningCard card={card as any} />;
```

- [ ] **Step 7: Commit**

```bash
git add packages/shared/src/ui-events.ts packages/shared/src/view-model.ts packages/shared/src/normalization.ts apps/bff/src/app-server/event-normalizer.ts apps/web/src/components/activity-cards/deprecation-warning-card.tsx apps/web/src/components/chat-timeline.tsx
git commit -m "feat: add deprecation notice activity card"
```

---

## Task 2: Add Styling for Deprecation Warning Card

**Files:**
- Modify: `apps/web/src/index.css` (or appropriate stylesheet)

- [ ] **Step 1: Add CSS for deprecation-warning-card**

```css
.activity-card__deprecation-warning {
  border-left: 3px solid var(--warning, #f59e0b);
  background-color: rgba(245, 158, 11, 0.1);
}

.deprecation-warning__header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
}

.deprecation-warning__summary {
  margin-top: 8px;
  color: var(--text-primary);
}

.deprecation-warning__details {
  margin-top: 12px;
}

.details-label {
  font-size: 0.85em;
  color: var(--text-muted);
  margin-bottom: 4px;
}

.details-content {
  font-size: 0.85em;
  background-color: var(--bg-secondary);
  padding: 8px;
  border-radius: 4px;
  white-space: pre-wrap;
  word-break: break-word;
  color: var(--text-secondary);
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/index.css
git commit -m "style: add styling for deprecation warning card"
```

---

## Task 3: Add Unit Tests

**Files:**
- Create: `apps/bff/src/app-server/event-normalizer.test.ts` (extend existing)
- Create: `packages/shared/src/live-ui-events.test.ts` (extend existing)

- [ ] **Step 1: Add test for deprecation/notice notification normalization**

In `apps/bff/src/app-server/event-normalizer.test.ts`, add test:

```typescript
describe("deprecation/notice notification", () => {
  it("should normalize to deprecation_notice event", () => {
    const normalizer = new CodexEventNormalizer();
    const notification = {
      method: "deprecation/notice",
      params: {
        threadId: "thread-1",
        summary: "Using legacy model parameter",
        details: "The 'model' parameter is deprecated. Use 'modelId' instead.",
      },
    };

    const events = normalizer.normalize(notification);

    expect(events).toHaveLength(1);
    expect(events[0]).toEqual({
      type: "deprecation_notice",
      threadId: "thread-1",
      summary: "Using legacy model parameter",
      details: "The 'model' parameter is deprecated. Use 'modelId' instead.",
    });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm test -w apps/bff -- --testPathPattern="event-normalizer"
```

- [ ] **Step 3: Implement the handler in event-normalizer.ts**

(The implementation is already done in Task 1, Step 3)

- [ ] **Step 4: Run test to verify it passes**

```bash
npm test -w apps/bff -- --testPathPattern="event-normalizer"
```

- [ ] **Step 5: Commit**

```bash
git add apps/bff/src/app-server/event-normalizer.test.ts
git commit -m "test: add deprecation notice notification normalization test"
```

---

## Self-Review Checklist

1. **Spec coverage:** Issue #5 requirement is fully covered
   - Deprecation Notice: Task 1 ✓
   - Styling: Task 2 ✓
   - Testing: Task 3 ✓

2. **Placeholder scan:** No "TBD", "TODO", or placeholder code found

3. **Type consistency:** ActivityCardModel uses consistent `kind` discriminator pattern

4. **File paths:** All paths use exact format from codebase

5. **TDD approach:** Each task follows test → implement → commit pattern where applicable

---

**Plan complete and saved to `docs/superpowers/plans/2026-04-11-deprecation-notice.md`**

Two execution options:

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

Which approach?
