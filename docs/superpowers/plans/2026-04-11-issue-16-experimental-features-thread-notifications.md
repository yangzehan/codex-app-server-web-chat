# Issue #16: ExperimentalFeature API & Thread Lifecycle Notifications Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement ExperimentalFeature API support and thread lifecycle notification handling for enhanced codex app-server integration.

**Architecture:** This plan covers two distinct subsystems: (1) ExperimentalFeature API - a new set of endpoints to list and toggle experimental features, and (2) Thread lifecycle notifications - handling thread status/name/archived notifications in the event normalizer. Each subsystem is designed to be self-contained and independently testable.

**Tech Stack:** TypeScript (BFF + Shared), React (Web), SSE for streaming, JSON-RPC for app-server communication

---

## File Map

### New Files to Create
- `apps/web/src/pages/experimental-features-page.tsx` - Experimental features management UI
- `apps/web/src/components/experimental-feature-card.tsx` - Individual feature toggle card

### Files to Modify
- `packages/shared/src/protocol.ts` - Add ExperimentalFeature types
- `packages/shared/src/view-model.ts` - Add new ActivityCardModel variants
- `packages/shared/src/ui-events.ts` - Add new UiEvent types
- `apps/bff/src/app-server/session-adapter.ts` - Add listExperimentalFeatures, setExperimentalFeatureEnablement methods
- `apps/bff/src/app-server/event-normalizer.ts` - Handle thread lifecycle notifications
- `apps/bff/src/server.ts` - Register new routes
- `apps/bff/src/routes/experimental-features.ts` - New route file for experimental features
- `apps/web/src/lib/api.ts` - Add API methods

---

## Task 1: Add ExperimentalFeature Types to Protocol

**Files:**
- Modify: `packages/shared/src/protocol.ts`

- [ ] **Step 1: Add ExperimentalFeature types to protocol.ts**

Add to the end of protocol.ts, after the existing type exports:

```typescript
export type ExperimentalFeatureListResponse = import("../../../exp/codex-app-server-scheam/v2/ExperimentalFeatureListResponse").ExperimentalFeatureListResponse;
export type ExperimentalFeatureEnablementSetParams = import("../../../exp/codex-app-server-scheam/v2/ExperimentalFeatureEnablementSetParams").ExperimentalFeatureEnablementSetParams;
export type ExperimentalFeatureEnablementSetResponse = import("../../../exp/codex-app-server-scheam/v2/ExperimentalFeatureEnablementSetResponse").ExperimentalFeatureEnablementSetResponse;
export type ExperimentalFeature = import("../../../exp/codex-app-server-scheam/v2/ExperimentalFeature").ExperimentalFeature;
export type ExperimentalFeatureStage = import("../../../exp/codex-app-server-scheam/v2/ExperimentalFeatureStage").ExperimentalFeatureStage;
```

- [ ] **Step 2: Commit**

```bash
git add packages/shared/src/protocol.ts
git commit -m "feat: add ExperimentalFeature types to protocol"
```

---

## Task 2: Add ExperimentalFeature API to Session Adapter

**Files:**
- Modify: `apps/bff/src/app-server/session-adapter.ts`

- [ ] **Step 1: Add listExperimentalFeatures method to session-adapter.ts**

After the existing `listMcpServers` method, add:

```typescript
async listExperimentalFeatures(): Promise<unknown> {
  return this.client.request("experimentalFeatures/list", {});
}

async setExperimentalFeatureEnablement(params: { enablement: Record<string, boolean> }): Promise<unknown> {
  return this.client.request("experimentalFeatures/enablement/set", params);
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/bff/src/app-server/session-adapter.ts
git commit -m "feat: add ExperimentalFeature API methods to session adapter"
```

---

## Task 3: Register ExperimentalFeatures Routes

**Files:**
- Create: `apps/bff/src/routes/experimental-features.ts`
- Modify: `apps/bff/src/server.ts`

- [ ] **Step 1: Create experimental-features.ts route file**

```typescript
type ExperimentalFeaturesAdapter = {
  listExperimentalFeatures(): Promise<unknown>;
  setExperimentalFeatureEnablement(params: { enablement: Record<string, boolean> }): Promise<unknown>;
};

export function registerExperimentalFeaturesRoutes(
  app: import("fastify").FastifyInstance,
  adapter: ExperimentalFeaturesAdapter,
): void {
  app.get("/api/experimental-features", async () => {
    return adapter.listExperimentalFeatures();
  });

  app.post<{ Body: { enablement: Record<string, boolean> } }>(
    "/api/experimental-features/enablement",
    async (request) => {
      return adapter.setExperimentalFeatureEnablement({ enablement: request.body.enablement });
    }
  );
}
```

- [ ] **Step 2: Register routes in server.ts**

Add to the imports at the top:

```typescript
import { registerExperimentalFeaturesRoutes } from "./routes/experimental-features";
```

Add after the other route registrations in `buildServer`:

```typescript
registerExperimentalFeaturesRoutes(app, options.adapter);
```

- [ ] **Step 3: Commit**

```bash
git add apps/bff/src/routes/experimental-features.ts apps/bff/src/server.ts
git commit -m "feat: add experimental features API routes"
```

---

## Task 4: Add ExperimentalFeature API Methods to Web API

**Files:**
- Modify: `apps/web/src/lib/api.ts`

- [ ] **Step 1: Add ExperimentalFeature API methods to api.ts**

Add at the end of the file:

```typescript
export async function listExperimentalFeatures(): Promise<unknown> {
  const response = await fetch("/api/experimental-features");
  return response.json();
}

export async function setExperimentalFeatureEnablement(
  enablement: Record<string, boolean>
): Promise<unknown> {
  const response = await fetch("/api/experimental-features/enablement", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ enablement }),
  });
  return response.json();
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/lib/api.ts
git commit -m "feat: add ExperimentalFeature API methods to web api"
```

---

## Task 5: Create Experimental Features Page

**Files:**
- Create: `apps/web/src/components/experimental-feature-card.tsx`
- Create: `apps/web/src/pages/experimental-features-page.tsx`

- [ ] **Step 1: Create experimental-feature-card.tsx**

```tsx
interface ExperimentalFeatureCardProps {
  name: string;
  displayName: string | null;
  description: string | null;
  stage: string;
  enabled: boolean;
  defaultEnabled: boolean;
  onToggle: (name: string, enabled: boolean) => void;
}

export function ExperimentalFeatureCard({
  name,
  displayName,
  description,
  stage,
  enabled,
  defaultEnabled,
  onToggle,
}: ExperimentalFeatureCardProps) {
  return (
    <div className="experimental-feature-card">
      <div className="experimental-feature-header">
        <span className="experimental-feature-name">{displayName ?? name}</span>
        <span className={`experimental-feature-stage stage--${stage.toLowerCase()}`}>
          {stage}
        </span>
      </div>
      {description && (
        <div className="experimental-feature-description">{description}</div>
      )}
      <div className="experimental-feature-footer">
        <label className="experimental-feature-toggle">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => onToggle(name, e.target.checked)}
          />
          <span>Enabled</span>
        </label>
        {enabled !== defaultEnabled && (
          <span className="experimental-feature-modified">Modified</span>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create experimental-features-page.tsx**

```tsx
import { useEffect, useState } from "react";
import { listExperimentalFeatures, setExperimentalFeatureEnablement } from "../lib/api";
import { ExperimentalFeatureCard } from "../components/experimental-feature-card";

interface ExperimentalFeature {
  name: string;
  displayName: string | null;
  description: string | null;
  stage: string;
  enabled: boolean;
  defaultEnabled: boolean;
}

export function ExperimentalFeaturesPage() {
  const [features, setFeatures] = useState<ExperimentalFeature[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    listExperimentalFeatures().then((response: any) => {
      setFeatures(response.data ?? []);
      setLoading(false);
    });
  }, []);

  const handleToggle = async (name: string, enabled: boolean) => {
    setSaving(true);
    const newEnablement = { [name]: enabled };
    await setExperimentalFeatureEnablement(newEnablement);
    setFeatures((prev) =>
      prev.map((f) => (f.name === name ? { ...f, enabled } : f))
    );
    setSaving(false);
  };

  if (loading) return <div>Loading experimental features...</div>;

  return (
    <div className="experimental-features-page">
      <h2>Experimental Features</h2>
      <p className="experimental-features-description">
        Manage experimental features for your codex app-server.
      </p>
      <div className="experimental-features-grid">
        {features.map((feature) => (
          <ExperimentalFeatureCard
            key={feature.name}
            {...feature}
            onToggle={handleToggle}
          />
        ))}
      </div>
      {saving && <div className="saving-indicator">Saving...</div>}
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/components/experimental-feature-card.tsx apps/web/src/pages/experimental-features-page.tsx
git commit -m "feat: add experimental features page UI"
```

---

## Task 6: Add ExperimentalFeatureStage Type to ViewModel

**Files:**
- Modify: `packages/shared/src/view-model.ts`

- [ ] **Step 1: Add experimentalFeatures field to ThreadViewModel**

Add to the ThreadViewModel type:

```typescript
export type ThreadViewModel = {
  threadId: string;
  timeline: TurnBlockModel[];
  runtime: ThreadRuntimeState;
  draftInput: string | null;
  retryableInput: string | null;
  experimentalFeatures?: ExperimentalFeature[];
};
```

- [ ] **Step 2: Commit**

```bash
git add packages/shared/src/view-model.ts
git commit -m "feat: add experimentalFeatures field to ThreadViewModel"
```

---

## Task 7: Add Thread Lifecycle Notification UiEvents

**Files:**
- Modify: `packages/shared/src/ui-events.ts`

- [ ] **Step 1: Add thread lifecycle UiEvent types**

Add new event types to the UiEvent union:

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
  | { type: "thread_status_changed"; threadId: string; status: string }
  | { type: "thread_name_updated"; threadId: string; name: string | null }
  | { type: "thread_archived"; threadId: string }
  | { type: "thread_unarchived"; threadId: string }
  | { type: "thread_closed"; threadId: string };
```

- [ ] **Step 2: Commit**

```bash
git add packages/shared/src/ui-events.ts
git commit -m "feat: add thread lifecycle UiEvent types"
```

---

## Task 8: Handle Thread Lifecycle Notifications in Event Normalizer

**Files:**
- Modify: `apps/bff/src/app-server/event-normalizer.ts`

- [ ] **Step 1: Add thread lifecycle notification handlers**

In the `normalize` method, add cases for the new notification types. Add before the `default:` case:

```typescript
case "thread/status/changed":
  return [
    {
      type: "thread_status_changed",
      threadId: params.threadId,
      status: params.status,
    },
  ];
case "thread/name/updated":
  return [
    {
      type: "thread_name_updated",
      threadId: params.threadId,
      name: params.threadName ?? null,
    },
  ];
case "thread/archived":
  return [
    {
      type: "thread_archived",
      threadId: params.threadId,
    },
  ];
case "thread/unarchived":
  return [
    {
      type: "thread_unarchived",
      threadId: params.threadId,
    },
  ];
case "thread/closed":
  return [
    {
      type: "thread_closed",
      threadId: params.threadId,
    },
  ];
```

- [ ] **Step 2: Commit**

```bash
git add apps/bff/src/app-server/event-normalizer.ts
git commit -m "feat: handle thread lifecycle notifications in event normalizer"
```

---

## Task 9: Add CSS Styles for Experimental Features Page

**Files:**
- Modify: `apps/web/src/index.css`

- [ ] **Step 1: Add CSS styles**

Add at the end of index.css:

```css
/* Experimental Features Page */
.experimental-features-page {
  padding: 20px;
}

.experimental-features-page h2 {
  margin-bottom: 8px;
}

.experimental-features-description {
  color: var(--text-muted);
  margin-bottom: 24px;
}

.experimental-features-grid {
  display: grid;
  gap: 16px;
}

.experimental-feature-card {
  background: var(--surface-secondary);
  border-radius: 8px;
  padding: 16px;
  border: 1px solid var(--border);
}

.experimental-feature-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.experimental-feature-name {
  font-weight: 500;
  font-size: 15px;
}

.experimental-feature-stage {
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  padding: 2px 6px;
  border-radius: 4px;
  background: var(--surface-tertiary);
}

.experimental-feature-stage.stage--alpha {
  background: rgba(156, 39, 176, 0.2);
  color: #ce93d8;
}

.experimental-feature-stage.stage--beta {
  background: rgba(33, 150, 243, 0.2);
  color: #90caf9;
}

.experimental-feature-stage.stage--ga {
  background: rgba(76, 175, 80, 0.2);
  color: #a5d6a7;
}

.experimental-feature-description {
  font-size: 13px;
  color: var(--text-secondary);
  margin-bottom: 12px;
}

.experimental-feature-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.experimental-feature-toggle {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}

.experimental-feature-toggle input {
  cursor: pointer;
}

.experimental-feature-modified {
  font-size: 11px;
  color: var(--warning);
}

.saving-indicator {
  position: fixed;
  bottom: 20px;
  right: 20px;
  background: var(--surface-secondary);
  padding: 8px 16px;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/index.css
git commit -m "feat: add CSS styles for experimental features page"
```

---

## Self-Review Checklist

1. **Spec coverage:** Issue #16 capabilities addressed
   - ExperimentalFeature API (list + enablement/set): Task 1-6 ✓
   - Thread lifecycle notifications: Task 7-8 ✓
   - Experimental features UI page: Task 5, 9 ✓

2. **Placeholder scan:** No "TBD", "TODO", or placeholder code found

3. **Type consistency:** All type names match schema definitions
   - `ExperimentalFeatureListResponse` matches schema
   - `ExperimentalFeatureEnablementSetParams` matches schema
   - `ThreadStatusChangedNotification` fields match schema

4. **File paths:** All paths use exact format from codebase

5. **No duplicates:** These capabilities are not covered in other issues (#2-#5)

---

**Plan complete and saved to `docs/superpowers/plans/2026-04-11-issue-16-experimental-features-thread-notifications.md`**

Two execution options:

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

**Which approach?**
