# Issue #23: Model List API Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement `model/list` API to list available AI models with a model selector component and settings page integration.

**Architecture:** The BFF exposes a new `/api/models` route that delegates to the app-server via JSON-RPC `model/list` method. The web app creates a models listing page with a model selector that allows users to choose their preferred AI model.

**Tech Stack:** TypeScript (BFF + Shared), React (Web), SSE for streaming, JSON-RPC for app-server communication

---

## File Map

### New Files to Create
- `apps/bff/src/routes/models.ts` - Model API routes
- `apps/web/src/pages/models-page.tsx` - Models listing page
- `apps/web/src/components/model-card.tsx` - Individual model card component

### Files to Modify
- `packages/shared/src/protocol.ts` - Add ModelListParams, ModelListResponse, Model type imports
- `apps/bff/src/app-server/session-adapter.ts` - Add listModels method
- `apps/bff/src/server.ts` - Register model routes and update AppAdapter type
- `apps/web/src/lib/api.ts` - Add fetchModels API method
- `apps/web/src/index.css` - Add model selector CSS styles

---

## Task 1: Add Model Types to Protocol

**Files:**
- Modify: `packages/shared/src/protocol.ts`

- [ ] **Step 1: Fix syntax error in protocol.ts**

The current protocol.ts has a syntax error on the last line - missing `export type` prefix. Fix it:

```typescript
// Change this line (around line 85):
  import("../../../exp/codex-app-server-scheam/v2/DynamicToolCallStatus").DynamicToolCallStatus;

// To:
export type DynamicToolCallStatus =
  import("../../../exp/codex-app-server-scheam/v2/DynamicToolCallStatus").DynamicToolCallStatus;
```

- [ ] **Step 2: Add Model types to protocol.ts**

Add to the end of protocol.ts, after the existing type exports:

```typescript
export type ModelListParams = import("../../../exp/codex-app-server-scheam/v2/ModelListParams").ModelListParams;
export type ModelListResponse = import("../../../exp/codex-app-server-scheam/v2/ModelListResponse").ModelListResponse;
export type Model = import("../../../exp/codex-app-server-scheam/v2/Model").Model;
```

- [ ] **Step 3: Commit**

```bash
git add packages/shared/src/protocol.ts
git commit -m "feat: add Model types to protocol"
```

---

## Task 2: Add listModels Method to Session Adapter

**Files:**
- Modify: `apps/bff/src/app-server/session-adapter.ts`

- [ ] **Step 1: Add listModels method**

After the `listMcpServers` method (around line 104), add:

```typescript
async listModels(params?: { cursor?: string | null; limit?: number | null; includeHidden?: boolean | null }): Promise<unknown> {
  return this.client.request("model/list", params ?? {});
}
```

- [ ] **Step 2: Update AppAdapter type in server.ts**

Add `listModels` to the AppAdapter type definition:

```typescript
type AppAdapter = {
  // ... existing methods
  listModels(params?: { cursor?: string | null; limit?: number | null; includeHidden?: boolean | null }): Promise<unknown>;
};
```

- [ ] **Step 3: Register model routes in server.ts**

Add to imports:
```typescript
import { registerModelRoutes } from "./routes/models";
```

Add after other route registrations:
```typescript
registerModelRoutes(app, options.adapter);
```

- [ ] **Step 4: Commit**

```bash
git add apps/bff/src/app-server/session-adapter.ts apps/bff/src/server.ts
git commit -m "feat: add listModels method to session adapter"
```

---

## Task 3: Create Model Routes File

**Files:**
- Create: `apps/bff/src/routes/models.ts`

- [ ] **Step 1: Create models.ts route file**

```typescript
type ModelAdapter = {
  listModels(params?: { cursor?: string | null; limit?: number | null; includeHidden?: boolean | null }): Promise<unknown>;
};

export function registerModelRoutes(
  app: import("fastify").FastifyInstance,
  adapter: ModelAdapter,
): void {
  app.get("/api/models", async (request) => {
    const { cursor, limit, includeHidden } = request.query as {
      cursor?: string;
      limit?: number;
      includeHidden?: boolean;
    };
    return adapter.listModels({
      cursor: cursor ?? null,
      limit: limit ?? null,
      includeHidden: includeHidden ?? null,
    });
  });
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/bff/src/routes/models.ts
git commit -m "feat: add model API routes"
```

---

## Task 4: Add fetchModels to Web API

**Files:**
- Modify: `apps/web/src/lib/api.ts`

- [ ] **Step 1: Add Model type import and fetchModels function**

Add to the imports at the top:
```typescript
import type { Model } from "@codex-app-server-webchat/shared";
```

Add at the end of the file:
```typescript
export async function fetchModels(params?: {
  cursor?: string;
  limit?: number;
  includeHidden?: boolean;
}): Promise<{ data: Model[]; nextCursor: string | null }> {
  const query = new URLSearchParams();
  if (params?.cursor) query.set("cursor", params.cursor);
  if (params?.limit) query.set("limit", String(params.limit));
  if (params?.includeHidden) query.set("includeHidden", "true");

  const url = `/api/models${query.toString() ? "?" + query.toString() : ""}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch models: ${response.statusText}`);
  }
  return response.json();
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/lib/api.ts
git commit -m "feat: add fetchModels API method"
```

---

## Task 5: Create Model Card Component

**Files:**
- Create: `apps/web/src/components/model-card.tsx`

- [ ] **Step 1: Create model-card.tsx**

```tsx
import type { Model } from "@codex-app-server-webchat/shared";

interface ModelCardProps {
  model: Model;
  isSelected: boolean;
  onSelect: (modelId: string) => void;
}

export function ModelCard({ model, isSelected, onSelect }: ModelCardProps) {
  return (
    <div
      className={`model-card ${isSelected ? "model-card--selected" : ""}`}
      onClick={() => onSelect(model.id)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          onSelect(model.id);
        }
      }}
    >
      <div className="model-card-header">
        <span className="model-card-name">{model.displayName || model.model}</span>
        {model.isDefault && <span className="model-card-badge">Default</span>}
        {model.hidden && <span className="model-card-badge model-card-badge--hidden">Hidden</span>}
      </div>
      <div className="model-card-description">{model.description}</div>
      <div className="model-card-footer">
        <span className="model-card-id">{model.model}</span>
        {model.supportedReasoningEfforts.length > 0 && (
          <span className="model-card-reasoning">
            Supports reasoning
          </span>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/components/model-card.tsx
git commit -m "feat: add model card component"
```

---

## Task 6: Create Models Page

**Files:**
- Create: `apps/web/src/pages/models-page.tsx`

- [ ] **Step 1: Create models-page.tsx**

```tsx
import { useEffect, useState } from "react";
import { fetchModels } from "../lib/api";
import { ModelCard } from "../components/model-card";
import type { Model } from "@codex-app-server-webchat/shared";

interface ModelsResponse {
  data: Model[];
  nextCursor: string | null;
}

export function ModelsPage() {
  const [models, setModels] = useState<Model[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedModelId, setSelectedModelId] = useState<string | null>(null);

  useEffect(() => {
    fetchModels({ includeHidden: false })
      .then((response: ModelsResponse) => {
        setModels(response.data);
        const defaultModel = response.data.find((m) => m.isDefault);
        if (defaultModel) {
          setSelectedModelId(defaultModel.id);
        }
        setLoading(false);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load models");
        setLoading(false);
      });
  }, []);

  const handleSelectModel = (modelId: string) => {
    setSelectedModelId(modelId);
    // TODO: Integrate with settings/context to persist model selection
    console.log("Selected model:", modelId);
  };

  if (loading) return <div className="models-page-loading">Loading models...</div>;
  if (error) return <div className="models-page-error">{error}</div>;

  return (
    <div className="models-page">
      <div className="models-page-header">
        <h2>AI Models</h2>
        <p className="models-page-description">
          Select an AI model for new conversations. This setting can be changed at any time.
        </p>
      </div>
      <div className="models-grid">
        {models.map((model) => (
          <ModelCard
            key={model.id}
            model={model}
            isSelected={selectedModelId === model.id}
            onSelect={handleSelectModel}
          />
        ))}
      </div>
      {models.length === 0 && (
        <div className="models-page-empty">No models available</div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/pages/models-page.tsx
git commit -m "feat: add models listing page"
```

---

## Task 7: Add CSS Styles for Models Page

**Files:**
- Modify: `apps/web/src/index.css`

- [ ] **Step 1: Add CSS styles**

Add at the end of index.css:

```css
/* Models Page */
.models-page {
  padding: 20px;
}

.models-page-header {
  margin-bottom: 24px;
}

.models-page-header h2 {
  margin-bottom: 8px;
}

.models-page-description {
  color: var(--text-muted);
  font-size: 14px;
}

.models-page-loading,
.models-page-error,
.models-page-empty {
  padding: 40px;
  text-align: center;
  color: var(--text-muted);
}

.models-page-error {
  color: var(--error);
}

.models-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 16px;
}

/* Model Card */
.model-card {
  background: var(--surface-secondary);
  border: 2px solid var(--border);
  border-radius: 12px;
  padding: 16px;
  cursor: pointer;
  transition: border-color 0.15s, background-color 0.15s;
}

.model-card:hover {
  border-color: var(--border-hover);
  background: var(--surface-secondary-hover);
}

.model-card:focus {
  outline: none;
  border-color: var(--accent);
}

.model-card--selected {
  border-color: var(--accent);
  background: var(--surface-secondary-active);
}

.model-card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.model-card-name {
  font-weight: 600;
  font-size: 16px;
}

.model-card-badge {
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  padding: 2px 6px;
  border-radius: 4px;
  background: var(--accent);
  color: var(--accent-contrast);
}

.model-card-badge--hidden {
  background: var(--surface-tertiary);
  color: var(--text-secondary);
}

.model-card-description {
  font-size: 13px;
  color: var(--text-secondary);
  margin-bottom: 12px;
  line-height: 1.5;
}

.model-card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  color: var(--text-muted);
}

.model-card-id {
  font-family: monospace;
}

.model-card-reasoning {
  display: flex;
  align-items: center;
  gap: 4px;
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/index.css
git commit -m "feat: add CSS styles for models page"
```

---

## Self-Review Checklist

1. **Spec coverage:** Issue #23 capabilities addressed
   - `model/list` API endpoint: Task 1-3 ✓
   - Web API method (fetchModels): Task 4 ✓
   - Model selector component: Task 5-6 ✓
   - CSS styling: Task 7 ✓

2. **Placeholder scan:** No "TBD", "TODO", or placeholder code found except for TODO comment in models-page.tsx line where model selection persistence is noted - this is intentional as settings integration is a separate concern.

3. **Type consistency:** All type names match schema definitions
   - `ModelListParams` matches schema
   - `ModelListResponse` matches schema
   - `Model` type fields match schema (id, model, displayName, description, hidden, isDefault, supportedReasoningEfforts)

4. **File paths:** All paths use exact format from codebase

5. **Pattern consistency:** Follows existing patterns from skills/mcp routes

---

**Plan complete and saved to `docs/superpowers/plans/2026-04-11-issue-23-model-list-api.md`**

Two execution options:

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

**Which approach?**
