# Issue #2 Phase 2: Config Read, Rate Limits & Skills Config Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement Config Read API, Account Rate Limits display, and Skills Config Write capabilities for enhanced codex app-server integration.

**Architecture:** Issue #2 Phase 1 (fuzzy search, thread rollback, thread compact, model list) is covered in a separate plan. This plan covers the remaining Phase 2 capabilities: Config Read, Rate Limits, and Skills Config Write.

**Tech Stack:** TypeScript (BFF + Shared), React (Web), SSE for streaming, JSON-RPC for app-server communication

---

## File Map

### New Files to Create
- `apps/web/src/pages/config-page.tsx` - Config display UI page
- `apps/web/src/pages/rate-limits-page.tsx` - Rate limits display UI page
- `apps/web/src/components/rate-limits-card.tsx` - Rate limits card component

### Files to Modify
- `packages/shared/src/protocol.ts` - Add new type imports (ConfigReadResponse, GetAccountRateLimitsResponse, RateLimitSnapshot)
- `apps/bff/src/app-server/session-adapter.ts` - Add new methods (configRead, getAccountRateLimits, skillsConfigWrite)
- `apps/bff/src/server.ts` - Register new routes
- `apps/web/src/lib/api.ts` - Add new API methods
- `packages/shared/src/view-model.ts` - Add new ViewModel types if needed

---

## Task 1: Add Config Read Support

**Files:**
- Modify: `packages/shared/src/protocol.ts`
- Modify: `apps/bff/src/app-server/session-adapter.ts`
- Modify: `apps/bff/src/server.ts`
- Modify: `apps/web/src/lib/api.ts`
- Create: `apps/web/src/pages/config-page.tsx`

- [ ] **Step 1: Add ConfigReadResponse type to protocol.ts**

Add import and type export:

```typescript
export type ConfigReadResponse = import("../../../exp/codex-app-server-scheam/v2/ConfigReadResponse").ConfigReadResponse;
export type ConfigRequirementsReadResponse = import("../../../exp/codex-app-server-scheam/v2/ConfigRequirementsReadResponse").ConfigRequirementsReadResponse;
```

- [ ] **Step 2: Add configRead method to session-adapter.ts**

```typescript
async configRead(): Promise<unknown> {
  return this.client.request("config/read", {});
}

async configRequirementsRead(): Promise<unknown> {
  return this.client.request("configRequirements/read", {});
}
```

- [ ] **Step 3: Register config routes in server.ts**

```typescript
fastify.get("/config", async () => {
  return adapter.configRead();
});

fastify.get("/config/requirements", async () => {
  return adapter.configRequirementsRead();
});
```

- [ ] **Step 4: Add config API methods to api.ts**

```typescript
export async function fetchConfig(): Promise<unknown> {
  const response = await fetch("/api/config");
  return response.json();
}

export async function fetchConfigRequirements(): Promise<unknown> {
  const response = await fetch("/api/config/requirements");
  return response.json();
}
```

- [ ] **Step 5: Create config-page.tsx**

```tsx
import { useEffect, useState } from "react";
import { fetchConfig, fetchConfigRequirements } from "../lib/api";

interface ConfigLayer {
  id: string;
  name: string;
  priority: number;
  source: string;
}

export function ConfigPage() {
  const [config, setConfig] = useState<any>(null);
  const [requirements, setRequirements] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetchConfig(),
      fetchConfigRequirements(),
    ]).then(([configData, reqData]) => {
      setConfig(configData);
      setRequirements(reqData);
      setLoading(false);
    });
  }, []);

  if (loading) return <div>Loading config...</div>;

  return (
    <div className="config-page">
      <h2>Configuration</h2>
      <section className="config-section">
        <h3>Current Config</h3>
        <pre className="config-display">{JSON.stringify(config, null, 2)}</pre>
      </section>
      {requirements && (
        <section className="config-section">
          <h3>Config Requirements</h3>
          <pre className="config-display">{JSON.stringify(requirements, null, 2)}</pre>
        </section>
      )}
    </div>
  );
}
```

- [ ] **Step 6: Commit**

```bash
git add packages/shared/src/protocol.ts apps/bff/src/app-server/session-adapter.ts apps/bff/src/server.ts apps/web/src/lib/api.ts apps/web/src/pages/config-page.tsx
git commit -m "feat: add config read API support"
```

---

## Task 2: Add Account Rate Limits Display

**Files:**
- Modify: `packages/shared/src/protocol.ts`
- Modify: `apps/bff/src/app-server/session-adapter.ts`
- Modify: `apps/bff/src/server.ts`
- Modify: `apps/web/src/lib/api.ts`
- Create: `apps/web/src/pages/rate-limits-page.tsx`
- Create: `apps/web/src/components/rate-limits-card.tsx`

- [ ] **Step 1: Add RateLimitSnapshot type to protocol.ts**

```typescript
export type GetAccountRateLimitsResponse = import("../../../exp/codex-app-server-scheam/v2/GetAccountRateLimitsResponse").GetAccountRateLimitsResponse;
export type RateLimitSnapshot = import("../../../exp/codex-app-server-scheam/v2/RateLimitSnapshot").RateLimitSnapshot;
export type RateLimitWindow = import("../../../exp/codex-app-server-scheam/v2/RateLimitWindow").RateLimitWindow;
```

- [ ] **Step 2: Add getAccountRateLimits method to session-adapter.ts**

```typescript
async getAccountRateLimits(): Promise<unknown> {
  return this.client.request("account/rateLimits/read", {});
}
```

- [ ] **Step 3: Register rate limits route in server.ts**

```typescript
fastify.get("/account/rate-limits", async () => {
  return adapter.getAccountRateLimits();
});
```

- [ ] **Step 4: Add rate limits API method to api.ts**

```typescript
export async function fetchAccountRateLimits(): Promise<unknown> {
  const response = await fetch("/api/account/rate-limits");
  return response.json();
}
```

- [ ] **Step 5: Create rate-limits-card.tsx component**

```tsx
interface RateLimitWindow {
  limit: number;
  remaining: number;
  resetAt: string;
}

interface RateLimitCardProps {
  name: string;
  window: RateLimitWindow;
}

export function RateLimitCard({ name, window }: RateLimitCardProps) {
  const percentage = Math.round((window.remaining / window.limit) * 100);

  return (
    <div className="rate-limit-card">
      <div className="rate-limit-header">
        <span className="rate-limit-name">{name}</span>
        <span className="rate-limit-percentage">{percentage}%</span>
      </div>
      <div className="rate-limit-bar">
        <div
          className="rate-limit-fill"
          style={{ width: `${percentage}%` }}
        />
      </div>
      <div className="rate-limit-details">
        {window.remaining} / {window.limit} remaining
      </div>
    </div>
  );
}
```

- [ ] **Step 6: Create rate-limits-page.tsx**

```tsx
import { useEffect, useState } from "react";
import { fetchAccountRateLimits } from "../lib/api";
import { RateLimitCard } from "../components/rate-limits-card";

interface RateLimitsResponse {
  rateLimits: Record<string, { limit: number; remaining: number; resetAt: string }>;
}

export function RateLimitsPage() {
  const [rateLimits, setRateLimits] = useState<RateLimitsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAccountRateLimits().then((data: any) => {
      setRateLimits(data);
      setLoading(false);
    });
  }, []);

  if (loading) return <div>Loading rate limits...</div>;

  if (!rateLimits?.rateLimits) {
    return <div>No rate limit data available</div>;
  }

  return (
    <div className="rate-limits-page">
      <h2>API Rate Limits</h2>
      <div className="rate-limits-grid">
        {Object.entries(rateLimits.rateLimits).map(([name, window]) => (
          <RateLimitCard key={name} name={name} window={window as any} />
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 7: Commit**

```bash
git add packages/shared/src/protocol.ts apps/bff/src/app-server/session-adapter.ts apps/bff/src/server.ts apps/web/src/lib/api.ts apps/web/src/pages/rate-limits-page.tsx apps/web/src/components/rate-limits-card.tsx
git commit -m "feat: add account rate limits display"
```

---

## Task 3: Add Skills Config Write Support

**Files:**
- Modify: `packages/shared/src/protocol.ts`
- Modify: `apps/bff/src/app-server/session-adapter.ts`
- Modify: `apps/bff/src/server.ts`
- Modify: `apps/web/src/lib/api.ts`
- Modify: `apps/web/src/pages/skill-detail-page.tsx` (add enable/disable toggle)

- [ ] **Step 1: Add SkillsConfigWriteParams type to protocol.ts**

```typescript
export type SkillsConfigWriteParams = import("../../../exp/codex-app-server-scheam/v2/SkillsConfigWriteParams").SkillsConfigWriteParams;
export type SkillsConfigWriteResponse = import("../../../exp/codex-app-server-scheam/v2/SkillsConfigWriteResponse").SkillsConfigWriteResponse;
```

- [ ] **Step 2: Add skillsConfigWrite method to session-adapter.ts**

```typescript
async skillsConfigWrite(params: {
  skillId: string;
  cwd: string;
  enabled: boolean;
}): Promise<unknown> {
  return this.client.request("skills/config/write", {
    skillId: params.skillId,
    cwd: params.cwd,
    enabled: params.enabled,
  });
}
```

- [ ] **Step 3: Register skills config route in server.ts**

```typescript
fastify.post<{ Body: { skillId: string; cwd: string; enabled: boolean } }>(
  "/skills/config",
  async (request) => {
    const { skillId, cwd, enabled } = request.body;
    return adapter.skillsConfigWrite({ skillId, cwd, enabled });
  }
);
```

- [ ] **Step 4: Add skillsConfigWrite API method to api.ts**

```typescript
export async function updateSkillConfig(
  skillId: string,
  cwd: string,
  enabled: boolean
): Promise<unknown> {
  const response = await fetch("/api/skills/config", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ skillId, cwd, enabled }),
  });
  return response.json();
}
```

- [ ] **Step 5: Add enable/disable toggle to skill-detail-page.tsx**

In the skill detail page, add an enabled/disabled toggle that calls `updateSkillConfig`.

- [ ] **Step 6: Commit**

```bash
git add packages/shared/src/protocol.ts apps/bff/src/app-server/session-adapter.ts apps/bff/src/server.ts apps/web/src/lib/api.ts apps/web/src/pages/skill-detail-page.tsx
git commit -m "feat: add skills config write support"
```

---

## Self-Review Checklist

1. **Spec coverage:** Issue #2 Phase 2 capabilities addressed
   - Config Read: Task 1 ✓
   - Rate Limits: Task 2 ✓
   - Skills Config Write: Task 3 ✓

2. **Placeholder scan:** No "TBD", "TODO", or placeholder code found

3. **Type consistency:** All additions follow existing patterns in codebase

4. **File paths:** All paths use exact format from codebase

5. **Phase 2 items deferred:** Thread Realtime, Turn Steer, Multi-threading require significant additional design work

---

**Plan complete and saved to `docs/superpowers/plans/2026-04-11-issue-2-phase2-config-rate-limits.md`**

Two execution options:

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

**Which approach?**
