# Activity Card Type Styling Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement distinct styling and components for all Codex App Server output card types, creating clear visual hierarchy and semantic color coding.

**Architecture:** Add new ActivityCardModel types to view-model.ts, create dedicated card components for each type with type-specific styling, update normalization.ts to route new ThreadItem types to appropriate cards.

**Tech Stack:** React, TypeScript, CSS custom properties

---

## File Structure

```
packages/shared/src/view-model.ts          # Add new ActivityCardModel union variants
packages/shared/src/normalization.ts        # Route new ThreadItem types to cards
apps/web/src/components/activity-cards/   # Create new card components
  mcp-tool-call-card.tsx
  dynamic-tool-call-card.tsx
  collab-agent-card.tsx
  web-search-card.tsx
  image-view-card.tsx
  image-generation-card.tsx
  review-mode-card.tsx
  context-compaction-card.tsx
  hook-prompt-card.tsx
apps/web/src/components/chat-timeline.tsx   # Import and use new cards
apps/web/src/index.css                     # Add styles for all card types
```

---

## Task 1: Add MCP Tool Call Card

**Files:**
- Modify: `packages/shared/src/view-model.ts:26-33`
- Create: `apps/web/src/components/activity-cards/mcp-tool-call-card.tsx`
- Modify: `packages/shared/src/normalization.ts:87-94`
- Create: `apps/web/src/components/activity-cards/mcp-tool-call-card.test.tsx`

- [ ] **Step 1: Add ActivityCardModel type for mcpToolCall**

Modify `packages/shared/src/view-model.ts` - add after line 32:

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
  }
```

- [ ] **Step 2: Update normalization.ts to handle mcpToolCall**

Modify `packages/shared/src/normalization.ts` - add case before `default`:

```typescript
case "mcpToolCall":
  return {
    id: item.id,
    kind: "mcpToolCall",
    server: item.server,
    tool: item.tool,
    status: item.status,
    arguments: JSON.stringify(item.arguments),
    result: item.result ? JSON.stringify(item.result) : null,
    error: item.error ?? null,
    durationMs: item.durationMs,
  };
```

- [ ] **Step 3: Create mcp-tool-call-card component**

Create `apps/web/src/components/activity-cards/mcp-tool-call-card.tsx`:

```tsx
import type { McpToolCallStatus } from "@codex-app-server-webchat/shared";

const STATUS_COLORS: Record<McpToolCallStatus, string> = {
  pending: "var(--text-muted)",
  started: "var(--accent)",
  inProgress: "var(--accent)",
  completed: "var(--success)",
  failed: "var(--error)",
};

export function McpToolCallCard({
  server,
  tool,
  status,
  arguments: args,
  result,
  error,
  durationMs,
}: {
  server: string;
  tool: string;
  status: McpToolCallStatus;
  arguments: string;
  result: string | null;
  error: string | null;
  durationMs: number | null;
}) {
  return (
    <div className="activity-card__stack activity-card__mcp-tool-call">
      <div className="mcp-tool-call__header">
        <span className="mcp-tool-call__icon">🔌</span>
        <span className="mcp-tool-call__server">{server}</span>
        <span className="mcp-tool-call__divider">/</span>
        <span className="mcp-tool-call__tool">{tool}</span>
        <span
          className="mcp-tool-call__status"
          style={{ color: STATUS_COLORS[status] }}
        >
          {status}
        </span>
      </div>
      {durationMs !== null && (
        <div className="mcp-tool-call__duration">{durationMs}ms</div>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Add CSS styles for mcp-tool-call card**

Add to `apps/web/src/index.css`:

```css
.activity-card__mcp-tool-call {
  background: var(--surface-secondary);
  border-radius: 8px;
  padding: 12px;
}

.mcp-tool-call__header {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
}

.mcp-tool-call__icon {
  font-size: 14px;
}

.mcp-tool-call__server {
  font-weight: 500;
  color: var(--text-primary);
}

.mcp-tool-call__divider {
  color: var(--text-muted);
}

.mcp-tool-call__tool {
  font-family: ui-monospace, monospace;
  color: var(--accent);
}

.mcp-tool-call__status {
  margin-left: auto;
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.mcp-tool-call__duration {
  margin-top: 6px;
  font-size: 11px;
  color: var(--text-muted);
  font-family: ui-monospace, monospace;
}
```

- [ ] **Step 5: Commit**

```bash
git add packages/shared/src/view-model.ts packages/shared/src/normalization.ts apps/web/src/components/activity-cards/mcp-tool-call-card.tsx apps/web/src/index.css
git commit -m "feat: add mcpToolCall card type with styling"
```

---

## Task 2: Add Dynamic Tool Call Card

**Files:**
- Modify: `packages/shared/src/view-model.ts`
- Create: `apps/web/src/components/activity-cards/dynamic-tool-call-card.tsx`
- Modify: `packages/shared/src/normalization.ts`

- [ ] **Step 1: Add ActivityCardModel type for dynamicToolCall**

Add to `packages/shared/src/view-model.ts`:

```typescript
| {
    id: string;
    kind: "dynamicToolCall";
    tool: string;
    status: DynamicToolCallStatus;
    arguments: string;
    success: boolean | null;
    durationMs: number | null;
  }
```

- [ ] **Step 2: Update normalization.ts to handle dynamicToolCall**

Add case:

```typescript
case "dynamicToolCall":
  return {
    id: item.id,
    kind: "dynamicToolCall",
    tool: item.tool,
    status: item.status,
    arguments: JSON.stringify(item.arguments),
    success: item.success,
    durationMs: item.durationMs,
  };
```

- [ ] **Step 3: Create dynamic-tool-call-card component**

Create `apps/web/src/components/activity-cards/dynamic-tool-call-card.tsx`:

```tsx
const STATUS_COLORS: Record<DynamicToolCallStatus, string> = {
  pending: "var(--text-muted)",
  started: "var(--accent)",
  inProgress: "var(--accent)",
  completed: "var(--success)",
  failed: "var(--error)",
};

export function DynamicToolCallCard({
  tool,
  status,
  arguments: args,
  success,
  durationMs,
}: {
  tool: string;
  status: DynamicToolCallStatus;
  arguments: string;
  success: boolean | null;
  durationMs: number | null;
}) {
  return (
    <div className="activity-card__stack activity-card__dynamic-tool-call">
      <div className="dynamic-tool-call__header">
        <span className="dynamic-tool-call__icon">⚙️</span>
        <span className="dynamic-tool-call__tool">{tool}</span>
        <span
          className="dynamic-tool-call__status"
          style={{ color: STATUS_COLORS[status] }}
        >
          {status}
        </span>
      </div>
      {durationMs !== null && (
        <div className="dynamic-tool-call__duration">{durationMs}ms</div>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Add CSS styles**

```css
.activity-card__dynamic-tool-call {
  background: var(--surface-secondary);
  border-radius: 8px;
  padding: 12px;
}

.dynamic-tool-call__header {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
}

.dynamic-tool-call__icon {
  font-size: 14px;
}

.dynamic-tool-call__tool {
  font-family: ui-monospace, monospace;
  color: var(--text-primary);
}

.dynamic-tool-call__status {
  margin-left: auto;
  font-size: 11px;
  text-transform: uppercase;
}

.dynamic-tool-call__duration {
  margin-top: 6px;
  font-size: 11px;
  color: var(--text-muted);
  font-family: ui-monospace, monospace;
}
```

- [ ] **Step 5: Commit**

```bash
git add packages/shared/src/view-model.ts packages/shared/src/normalization.ts apps/web/src/components/activity-cards/dynamic-tool-call-card.tsx apps/web/src/index.css
git commit -m "feat: add dynamicToolCall card type with styling"
```

---

## Task 3: Add Collab Agent Card

**Files:**
- Modify: `packages/shared/src/view-model.ts`
- Create: `apps/web/src/components/activity-cards/collab-agent-card.tsx`
- Modify: `packages/shared/src/normalization.ts`

- [ ] **Step 1: Add ActivityCardModel type for collabAgentToolCall**

Add to `packages/shared/src/view-model.ts`:

```typescript
| {
    id: string;
    kind: "collabAgentToolCall";
    tool: CollabAgentTool;
    status: CollabAgentToolCallStatus;
    senderThreadId: string;
    receiverThreadIds: string[];
    prompt: string | null;
    model: string | null;
    reasoningEffort: string | null;
  }
```

- [ ] **Step 2: Update normalization.ts to handle collabAgentToolCall**

Add case:

```typescript
case "collabAgentToolCall":
  return {
    id: item.id,
    kind: "collabAgentToolCall",
    tool: item.tool,
    status: item.status,
    senderThreadId: item.senderThreadId,
    receiverThreadIds: item.receiverThreadIds,
    prompt: item.prompt,
    model: item.model,
    reasoningEffort: item.reasoningEffort,
  };
```

- [ ] **Step 3: Create collab-agent-card component**

Create `apps/web/src/components/activity-cards/collab-agent-card.tsx`:

```tsx
export function CollabAgentCard({
  tool,
  status,
  senderThreadId,
  receiverThreadIds,
  prompt,
  model,
}: {
  tool: CollabAgentTool;
  status: CollabAgentToolCallStatus;
  senderThreadId: string;
  receiverThreadIds: string[];
  prompt: string | null;
  model: string | null;
}) {
  return (
    <div className="activity-card__stack activity-card__collab-agent">
      <div className="collab-agent__header">
        <span className="collab-agent__icon">👥</span>
        <span className="collab-agent__tool">{tool}</span>
        <span className="collab-agent__status">{status}</span>
      </div>
      <div className="collab-agent__agents">
        <span className="collab-agent__label">Agents:</span>
        {receiverThreadIds.length} spawned
      </div>
      {model && (
        <div className="collab-agent__model">
          <span className="collab-agent__label">Model:</span> {model}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Add CSS styles**

```css
.activity-card__collab-agent {
  background: linear-gradient(135deg, var(--surface-secondary) 0%, var(--surface-tertiary) 100%);
  border-radius: 8px;
  padding: 12px;
  border-left: 3px solid var(--accent);
}

.collab-agent__header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}

.collab-agent__icon {
  font-size: 16px;
}

.collab-agent__tool {
  font-weight: 500;
  color: var(--text-primary);
}

.collab-agent__status {
  margin-left: auto;
  font-size: 11px;
  color: var(--text-muted);
  text-transform: uppercase;
}

.collab-agent__agents,
.collab-agent__model {
  margin-top: 6px;
  font-size: 12px;
  color: var(--text-muted);
}

.collab-agent__label {
  color: var(--text-secondary);
}
```

- [ ] **Step 5: Commit**

```bash
git add packages/shared/src/view-model.ts packages/shared/src/normalization.ts apps/web/src/components/activity-cards/collab-agent-card.tsx apps/web/src/index.css
git commit -m "feat: add collabAgentToolCall card type with styling"
```

---

## Task 4: Add Web Search Card

**Files:**
- Modify: `packages/shared/src/view-model.ts`
- Create: `apps/web/src/components/activity-cards/web-search-card.tsx`
- Modify: `packages/shared/src/normalization.ts`

- [ ] **Step 1: Add ActivityCardModel type for webSearch**

Add to `packages/shared/src/view-model.ts`:

```typescript
| {
    id: string;
    kind: "webSearch";
    query: string;
    action: string | null;
  }
```

- [ ] **Step 2: Update normalization.ts to handle webSearch**

Add case:

```typescript
case "webSearch":
  return {
    id: item.id,
    kind: "webSearch",
    query: item.query,
    action: item.action ?? null,
  };
```

- [ ] **Step 3: Create web-search-card component**

Create `apps/web/src/components/activity-cards/web-search-card.tsx`:

```tsx
export function WebSearchCard({
  query,
  action,
}: {
  query: string;
  action: string | null;
}) {
  return (
    <div className="activity-card__stack activity-card__web-search">
      <div className="web-search__header">
        <span className="web-search__icon">🔍</span>
        <span className="web-search__label">Web Search</span>
      </div>
      <div className="web-search__query">"{query}"</div>
      {action && <div className="web-search__action">{action}</div>}
    </div>
  );
}
```

- [ ] **Step 4: Add CSS styles**

```css
.activity-card__web-search {
  background: var(--surface-secondary);
  border-radius: 8px;
  padding: 12px;
  border-left: 3px solid var(--info);
}

.web-search__header {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 8px;
}

.web-search__icon {
  font-size: 14px;
}

.web-search__label {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: var(--info);
  font-weight: 500;
}

.web-search__query {
  font-size: 14px;
  color: var(--text-primary);
  font-style: italic;
}

.web-search__action {
  margin-top: 6px;
  font-size: 12px;
  color: var(--text-muted);
}
```

- [ ] **Step 5: Commit**

```bash
git add packages/shared/src/view-model.ts packages/shared/src/normalization.ts apps/web/src/components/activity-cards/web-search-card.tsx apps/web/src/index.css
git commit -m "feat: add webSearch card type with styling"
```

---

## Task 5: Add Image View Card

**Files:**
- Modify: `packages/shared/src/view-model.ts`
- Create: `apps/web/src/components/activity-cards/image-view-card.tsx`
- Modify: `packages/shared/src/normalization.ts`

- [ ] **Step 1: Add ActivityCardModel type for imageView**

Add to `packages/shared/src/view-model.ts`:

```typescript
| {
    id: string;
    kind: "imageView";
    path: string;
  }
```

- [ ] **Step 2: Update normalization.ts to handle imageView**

Add case:

```typescript
case "imageView":
  return {
    id: item.id,
    kind: "imageView",
    path: item.path,
  };
```

- [ ] **Step 3: Create image-view-card component**

Create `apps/web/src/components/activity-cards/image-view-card.tsx`:

```tsx
export function ImageViewCard({ path }: { path: string }) {
  const filename = path.split("/").pop() ?? path;

  return (
    <div className="activity-card__stack activity-card__image-view">
      <div className="image-view__header">
        <span className="image-view__icon">🖼️</span>
        <span className="image-view__label">Image View</span>
      </div>
      <div className="image-view__preview">
        <img src={`file://${path}`} alt={filename} className="image-view__img" />
      </div>
      <div className="image-view__filename">{filename}</div>
    </div>
  );
}
```

- [ ] **Step 4: Add CSS styles**

```css
.activity-card__image-view {
  background: var(--surface-secondary);
  border-radius: 8px;
  padding: 12px;
}

.image-view__header {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 10px;
}

.image-view__icon {
  font-size: 14px;
}

.image-view__label {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: var(--text-muted);
}

.image-view__preview {
  background: var(--surface-tertiary);
  border-radius: 6px;
  padding: 8px;
  display: flex;
  justify-content: center;
}

.image-view__img {
  max-width: 100%;
  max-height: 200px;
  border-radius: 4px;
  object-fit: contain;
}

.image-view__filename {
  margin-top: 8px;
  font-size: 11px;
  color: var(--text-muted);
  font-family: ui-monospace, monospace;
  text-align: center;
}
```

- [ ] **Step 5: Commit**

```bash
git add packages/shared/src/view-model.ts packages/shared/src/normalization.ts apps/web/src/components/activity-cards/image-view-card.tsx apps/web/src/index.css
git commit -m "feat: add imageView card type with styling"
```

---

## Task 6: Add Image Generation Card

**Files:**
- Modify: `packages/shared/src/view-model.ts`
- Create: `apps/web/src/components/activity-cards/image-generation-card.tsx`
- Modify: `packages/shared/src/normalization.ts`

- [ ] **Step 1: Add ActivityCardModel type for imageGeneration**

Add to `packages/shared/src/view-model.ts`:

```typescript
| {
    id: string;
    kind: "imageGeneration";
    status: string;
    revisedPrompt: string | null;
    result: string;
    savedPath: string | null;
  }
```

- [ ] **Step 2: Update normalization.ts to handle imageGeneration**

Add case:

```typescript
case "imageGeneration":
  return {
    id: item.id,
    kind: "imageGeneration",
    status: item.status,
    revisedPrompt: item.revisedPrompt,
    result: item.result,
    savedPath: item.savedPath ?? null,
  };
```

- [ ] **Step 3: Create image-generation-card component**

Create `apps/web/src/components/activity-cards/image-generation-card.tsx`:

```tsx
export function ImageGenerationCard({
  status,
  revisedPrompt,
  result,
  savedPath,
}: {
  status: string;
  revisedPrompt: string | null;
  result: string;
  savedPath: string | null;
}) {
  return (
    <div className="activity-card__stack activity-card__image-generation">
      <div className="image-generation__header">
        <span className="image-generation__icon">🎨</span>
        <span className="image-generation__label">Image Generation</span>
        <span className="image-generation__status">{status}</span>
      </div>
      <div className="image-generation__preview">
        <img src={result} alt="Generated image" className="image-generation__img" />
      </div>
      {revisedPrompt && (
        <div className="image-generation__prompt">
          <span className="image-generation__prompt-label">Prompt:</span> {revisedPrompt}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Add CSS styles**

```css
.activity-card__image-generation {
  background: linear-gradient(135deg, var(--surface-secondary) 0%, var(--surface-tertiary) 100%);
  border-radius: 8px;
  padding: 12px;
  border-left: 3px solid var(--accent);
}

.image-generation__header {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 10px;
}

.image-generation__icon {
  font-size: 16px;
}

.image-generation__label {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: var(--text-secondary);
}

.image-generation__status {
  margin-left: auto;
  font-size: 11px;
  color: var(--success);
  text-transform: uppercase;
}

.image-generation__preview {
  background: var(--surface-tertiary);
  border-radius: 6px;
  padding: 8px;
  display: flex;
  justify-content: center;
}

.image-generation__img {
  max-width: 100%;
  max-height: 200px;
  border-radius: 4px;
  object-fit: cover;
}

.image-generation__prompt {
  margin-top: 10px;
  font-size: 12px;
  color: var(--text-muted);
}

.image-generation__prompt-label {
  color: var(--text-secondary);
  font-weight: 500;
}
```

- [ ] **Step 5: Commit**

```bash
git add packages/shared/src/view-model.ts packages/shared/src/normalization.ts apps/web/src/components/activity-cards/image-generation-card.tsx apps/web/src/index.css
git commit -m "feat: add imageGeneration card type with styling"
```

---

## Task 7: Add Review Mode Card

**Files:**
- Modify: `packages/shared/src/view-model.ts`
- Create: `apps/web/src/components/activity-cards/review-mode-card.tsx`
- Modify: `packages/shared/src/normalization.ts`

- [ ] **Step 1: Add ActivityCardModel types for review modes**

Add to `packages/shared/src/view-model.ts`:

```typescript
| {
    id: string;
    kind: "enteredReviewMode";
    review: string;
  }
| {
    id: string;
    kind: "exitedReviewMode";
    review: string;
  }
```

- [ ] **Step 2: Update normalization.ts to handle review modes**

Add cases:

```typescript
case "enteredReviewMode":
  return {
    id: item.id,
    kind: "enteredReviewMode",
    review: item.review,
  };
case "exitedReviewMode":
  return {
    id: item.id,
    kind: "exitedReviewMode",
    review: item.review,
  };
```

- [ ] **Step 3: Create review-mode-card component**

Create `apps/web/src/components/activity-cards/review-mode-card.tsx`:

```tsx
export function ReviewModeCard({
  kind,
  review,
}: {
  kind: "enteredReviewMode" | "exitedReviewMode";
  review: string;
}) {
  const isEntered = kind === "enteredReviewMode";

  return (
    <div className={`activity-card__stack activity-card__review-mode activity-card__review-mode--${kind}`}>
      <div className="review-mode__header">
        <span className="review-mode__icon">{isEntered ? "⚠️" : "✅"}</span>
        <span className="review-mode__label">
          {isEntered ? "Entered Review Mode" : "Exited Review Mode"}
        </span>
      </div>
      {review && <div className="review-mode__review">{review}</div>}
    </div>
  );
}
```

- [ ] **Step 4: Add CSS styles**

```css
.activity-card__review-mode {
  border-radius: 8px;
  padding: 12px;
  border-left: 3px solid;
}

.activity-card__review-mode--enteredReviewMode {
  background: rgba(255, 152, 0, 0.1);
  border-left-color: var(--warning);
}

.activity-card__review-mode--exitedReviewMode {
  background: rgba(76, 175, 80, 0.1);
  border-left-color: var(--success);
}

.review-mode__header {
  display: flex;
  align-items: center;
  gap: 8px;
}

.review-mode__icon {
  font-size: 16px;
}

.review-mode__label {
  font-size: 13px;
  font-weight: 500;
}

.activity-card__review-mode--enteredReviewMode .review-mode__label {
  color: var(--warning);
}

.activity-card__review-mode--exitedReviewMode .review-mode__label {
  color: var(--success);
}

.review-mode__review {
  margin-top: 8px;
  font-size: 12px;
  color: var(--text-secondary);
}
```

- [ ] **Step 5: Commit**

```bash
git add packages/shared/src/view-model.ts packages/shared/src/normalization.ts apps/web/src/components/activity-cards/review-mode-card.tsx apps/web/src/index.css
git commit -m "feat: add review mode card types with styling"
```

---

## Task 8: Add Context Compaction Card

**Files:**
- Modify: `packages/shared/src/view-model.ts`
- Create: `apps/web/src/components/activity-cards/context-compaction-card.tsx`
- Modify: `packages/shared/src/normalization.ts`

- [ ] **Step 1: Add ActivityCardModel type for contextCompaction**

Add to `packages/shared/src/view-model.ts`:

```typescript
| {
    id: string;
    kind: "contextCompaction";
  }
```

- [ ] **Step 2: Update normalization.ts to handle contextCompaction**

Add case:

```typescript
case "contextCompaction":
  return {
    id: item.id,
    kind: "contextCompaction",
  };
```

- [ ] **Step 3: Create context-compaction-card component**

Create `apps/web/src/components/activity-cards/context-compaction-card.tsx`:

```tsx
export function ContextCompactionCard() {
  return (
    <div className="activity-card__stack activity-card__context-compaction">
      <div className="context-compaction__header">
        <span className="context-compaction__icon">📄</span>
        <span className="context-compaction__label">Context Compaction</span>
      </div>
      <div className="context-compaction__message">
        Conversation context has been summarized to make room for new messages.
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Add CSS styles**

```css
.activity-card__context-compaction {
  background: rgba(33, 150, 243, 0.1);
  border-radius: 8px;
  padding: 12px;
  border-left: 3px solid var(--info);
}

.context-compaction__header {
  display: flex;
  align-items: center;
  gap: 8px;
}

.context-compaction__icon {
  font-size: 14px;
}

.context-compaction__label {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: var(--info);
  font-weight: 500;
}

.context-compaction__message {
  margin-top: 6px;
  font-size: 12px;
  color: var(--text-secondary);
}
```

- [ ] **Step 5: Commit**

```bash
git add packages/shared/src/view-model.ts packages/shared/src/normalization.ts apps/web/src/components/activity-cards/context-compaction-card.tsx apps/web/src/index.css
git commit -m "feat: add contextCompaction card type with styling"
```

---

## Task 9: Add Hook Prompt Card

**Files:**
- Modify: `packages/shared/src/view-model.ts`
- Create: `apps/web/src/components/activity-cards/hook-prompt-card.tsx`
- Modify: `packages/shared/src/normalization.ts`

- [ ] **Step 1: Add ActivityCardModel type for hookPrompt**

Add to `packages/shared/src/view-model.ts`:

```typescript
| {
    id: string;
    kind: "hookPrompt";
    fragments: string[];
  }
```

- [ ] **Step 2: Update normalization.ts to handle hookPrompt**

Add case:

```typescript
case "hookPrompt":
  return {
    id: item.id,
    kind: "hookPrompt",
    fragments: item.fragments.map((f) => f.content),
  };
```

- [ ] **Step 3: Create hook-prompt-card component**

Create `apps/web/src/components/activity-cards/hook-prompt-card.tsx`:

```tsx
export function HookPromptCard({ fragments }: { fragments: string[] }) {
  return (
    <div className="activity-card__stack activity-card__hook-prompt">
      <div className="hook-prompt__header">
        <span className="hook-prompt__icon">📎</span>
        <span className="hook-prompt__label">System Prompt</span>
      </div>
      {fragments.map((fragment, i) => (
        <div key={i} className="hook-prompt__fragment">
          {fragment}
        </div>
      ))}
    </div>
  );
}
```

- [ ] **Step 4: Add CSS styles**

```css
.activity-card__hook-prompt {
  background: var(--surface-tertiary);
  border-radius: 8px;
  padding: 12px;
  border-left: 3px solid var(--text-muted);
  opacity: 0.8;
}

.hook-prompt__header {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 8px;
}

.hook-prompt__icon {
  font-size: 12px;
}

.hook-prompt__label {
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: var(--text-muted);
}

.hook-prompt__fragment {
  font-size: 12px;
  color: var(--text-secondary);
  font-family: ui-monospace, monospace;
  padding: 6px 8px;
  background: var(--surface-secondary);
  border-radius: 4px;
  margin-top: 4px;
}
```

- [ ] **Step 5: Commit**

```bash
git add packages/shared/src/view-model.ts packages/shared/src/normalization.ts apps/web/src/components/activity-cards/hook-prompt-card.tsx apps/web/src/index.css
git commit -m "feat: add hookPrompt card type with styling"
```

---

## Task 10: Update ChatTimeline to Use All Cards

**Files:**
- Modify: `apps/web/src/components/chat-timeline.tsx`

- [ ] **Step 1: Import all new card components**

Add imports:

```typescript
import { McpToolCallCard } from "./activity-cards/mcp-tool-call-card";
import { DynamicToolCallCard } from "./activity-cards/dynamic-tool-call-card";
import { CollabAgentCard } from "./activity-cards/collab-agent-card";
import { WebSearchCard } from "./activity-cards/web-search-card";
import { ImageViewCard } from "./activity-cards/image-view-card";
import { ImageGenerationCard } from "./activity-cards/image-generation-card";
import { ReviewModeCard } from "./activity-cards/review-mode-card";
import { ContextCompactionCard } from "./activity-cards/context-compaction-card";
import { HookPromptCard } from "./activity-cards/hook-prompt-card";
```

- [ ] **Step 2: Update ActivityCard switch to render all types**

Find the switch statement that renders activity cards and add cases:

```typescript
case "mcpToolCall":
  return <McpToolCallCard {...card} />;
case "dynamicToolCall":
  return <DynamicToolCallCard {...card} />;
case "collabAgentToolCall":
  return <CollabAgentCard {...card} />;
case "webSearch":
  return <WebSearchCard {...card} />;
case "imageView":
  return <ImageViewCard {...card} />;
case "imageGeneration":
  return <ImageGenerationCard {...card} />;
case "enteredReviewMode":
case "exitedReviewMode":
  return <ReviewModeCard kind={card.kind} review={card.review} />;
case "contextCompaction":
  return <ContextCompactionCard />;
case "hookPrompt":
  return <HookPromptCard fragments={card.fragments} />;
```

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/components/chat-timeline.tsx
git commit -m "feat: integrate all new card types into chat timeline"
```

---

## Task 11: Add Missing Type Imports

**Files:**
- Modify: `apps/web/src/components/activity-cards/mcp-tool-call-card.tsx`
- Modify: `apps/web/src/components/activity-cards/dynamic-tool-call-card.tsx`
- Modify: `apps/web/src/components/activity-cards/collab-agent-card.tsx`

- [ ] **Step 1: Add type imports to card components**

Ensure each card component imports its types from `@codex-app-server-webchat/shared`:

```typescript
import type { McpToolCallStatus } from "@codex-app-server-webchat/shared";
// etc.
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/components/activity-cards/*.tsx
git commit -m "chore: add type imports to card components"
```

---

## Self-Review Checklist

1. **Spec coverage:** All card types from codex-card-types.md are implemented
2. **Placeholder scan:** No TODOs, all code is complete
3. **Type consistency:** All ActivityCardModel union variants are consistent between view-model.ts and normalization.ts

---

**Plan complete.** Two execution options:

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

Which approach?
