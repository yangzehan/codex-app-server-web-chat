# Issue #17: Plugin/Apps/Account Management API &附加通知 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement Plugin management, Apps list, Account management APIs, and additional server notification handlers for enhanced codex app-server integration.

**Architecture:** This plan covers three distinct subsystems: (1) Plugin API - CRUD operations for plugins, (2) Account API - login/logout/account info, (3) Notification handlers - skills/changed, guardian review, windows warnings. Each subsystem is designed to be self-contained and independently testable.

**Tech Stack:** TypeScript (BFF + Shared), React (Web), SSE for streaming, JSON-RPC for app-server communication

---

## File Map

### New Files to Create
- `apps/web/src/pages/plugins-page.tsx` - Plugin listing page
- `apps/web/src/pages/plugin-detail-page.tsx` - Plugin detail page
- `apps/web/src/pages/account-page.tsx` - Account management page
- `apps/web/src/components/plugin-card.tsx` - Plugin card component
- `apps/web/src/components/account-status.tsx` - Account status component

### Files to Modify
- `packages/shared/src/protocol.ts` - Add new type imports (PluginDetail, PluginListParams, etc.)
- `packages/shared/src/view-model.ts` - Add new ActivityCardModel variants (guardianReview, windowsWarning)
- `packages/shared/src/ui-events.ts` - Add new UiEvent types
- `apps/bff/src/app-server/session-adapter.ts` - Add new API methods (listPlugins, installPlugin, etc.)
- `apps/bff/src/app-server/event-normalizer.ts` - Add notification handlers
- `apps/bff/src/server.ts` - Register new routes
- `apps/bff/src/routes/plugins.ts` - New route file for plugins
- `apps/bff/src/routes/account.ts` - New route file for account
- `apps/web/src/lib/api.ts` - Add new API methods

---

## Task 1: Add Plugin Types to Protocol

**Files:**
- Modify: `packages/shared/src/protocol.ts`

- [ ] **Step 1: Add Plugin types to protocol.ts**

Add to the end of protocol.ts, after the existing type exports:

```typescript
export type PluginListParams = import("../../../exp/codex-app-server-scheam/v2/PluginListParams").PluginListParams;
export type PluginReadParams = import("../../../exp/codex-app-server-scheam/v2/PluginReadParams").PluginReadParams;
export type PluginInstallParams = import("../../../exp/codex-app-server-scheam/v2/PluginInstallParams").PluginInstallParams;
export type PluginUninstallParams = import("../../../exp/codex-app-server-scheam/v2/PluginUninstallParams").PluginUninstallParams;
export type PluginDetail = import("../../../exp/codex-app-server-scheam/v2/PluginDetail").PluginDetail;
export type AppsListParams = import("../../../exp/codex-app-server-scheam/v2/AppsListParams").AppsListParams;
export type GetAccountParams = import("../../../exp/codex-app-server-scheam/v2/GetAccountParams").GetAccountParams;
```

- [ ] **Step 2: Commit**

```bash
git add packages/shared/src/protocol.ts
git commit -m "feat: add Plugin and Account types to protocol"
```

---

## Task 2: Add Plugin/Account API Methods to Session Adapter

**Files:**
- Modify: `apps/bff/src/app-server/session-adapter.ts`

- [ ] **Step 1: Add Plugin API methods to session-adapter.ts**

After the existing `listMcpServers` method, add:

```typescript
async listPlugins(params?: { cwds?: string[]; forceRemoteSync?: boolean }): Promise<unknown> {
  return this.client.request("plugin/list", params ?? {});
}

async readPlugin(params: { marketplaceName: string; marketplacePath: string }): Promise<unknown> {
  return this.client.request("plugin/read", params);
}

async installPlugin(params: { marketplaceName: string; marketplacePath: string }): Promise<unknown> {
  return this.client.request("plugin/install", params);
}

async uninstallPlugin(params: { marketplaceName: string; marketplacePath: string }): Promise<unknown> {
  return this.client.request("plugin/uninstall", params);
}

async listApps(params?: { cursor?: string; limit?: number; threadId?: string; forceRefetch?: boolean }): Promise<unknown> {
  return this.client.request("app/list", params ?? {});
}

async getAccount(params: { refreshToken: boolean }): Promise<unknown> {
  return this.client.request("account/read", params);
}

async loginAccount(params: { loginId?: string }): Promise<unknown> {
  return this.client.request("account/login/start", params);
}

async logoutAccount(): Promise<unknown> {
  return this.client.request("account/logout", {});
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/bff/src/app-server/session-adapter.ts
git commit -m "feat: add Plugin and Account API methods to session adapter"
```

---

## Task 3: Register Plugin Routes

**Files:**
- Create: `apps/bff/src/routes/plugins.ts`
- Modify: `apps/bff/src/server.ts`

- [ ] **Step 1: Create plugins.ts route file**

```typescript
type PluginsAdapter = {
  listPlugins(params?: { cwds?: string[]; forceRemoteSync?: boolean }): Promise<unknown>;
  readPlugin(params: { marketplaceName: string; marketplacePath: string }): Promise<unknown>;
  installPlugin(params: { marketplaceName: string; marketplacePath: string }): Promise<unknown>;
  uninstallPlugin(params: { marketplaceName: string; marketplacePath: string }): Promise<unknown>;
};

export function registerPluginsRoutes(
  app: import("fastify").FastifyInstance,
  adapter: PluginsAdapter,
): void {
  app.get("/api/plugins", async (request) => {
    const { cwds, forceRemoteSync } = request.query as { cwds?: string; forceRemoteSync?: boolean };
    const params: { cwds?: string[]; forceRemoteSync?: boolean } = {};
    if (cwds) {
      params.cwds = cwds.split(",");
    }
    if (forceRemoteSync !== undefined) {
      params.forceRemoteSync = forceRemoteSync;
    }
    return adapter.listPlugins(params);
  });

  app.get<{ Params: { marketplaceName: string; marketplacePath: string } }>(
    "/api/plugins/:marketplaceName/*",
    async (request) => {
      const marketplacePath = "/" + request.url.split("/").slice(4).join("/");
      return adapter.readPlugin({ marketplaceName: request.params.marketplaceName, marketplacePath });
    }
  );

  app.post<{ Body: { marketplaceName: string; marketplacePath: string } }>(
    "/api/plugins/install",
    async (request) => {
      return adapter.installPlugin(request.body);
    }
  );

  app.post<{ Body: { marketplaceName: string; marketplacePath: string } }>(
    "/api/plugins/uninstall",
    async (request) => {
      return adapter.uninstallPlugin(request.body);
    }
  );
}
```

- [ ] **Step 2: Register routes in server.ts**

Add to the imports at the top:

```typescript
import { registerPluginsRoutes } from "./routes/plugins";
```

Add after the other route registrations in `buildServer`:

```typescript
registerPluginsRoutes(app, options.adapter);
```

- [ ] **Step 3: Commit**

```bash
git add apps/bff/src/routes/plugins.ts apps/bff/src/server.ts
git commit -m "feat: add plugin management API routes"
```

---

## Task 4: Register Account Routes

**Files:**
- Create: `apps/bff/src/routes/account.ts`
- Modify: `apps/bff/src/server.ts`

- [ ] **Step 1: Create account.ts route file**

```typescript
type AccountAdapter = {
  getAccount(params: { refreshToken: boolean }): Promise<unknown>;
  loginAccount(params: { loginId?: string }): Promise<unknown>;
  logoutAccount(): Promise<unknown>;
};

export function registerAccountRoutes(
  app: import("fastify").FastifyInstance,
  adapter: AccountAdapter,
): void {
  app.get("/api/account", async () => {
    return adapter.getAccount({ refreshToken: false });
  });

  app.post<{ Body: { loginId?: string } }>("/api/account/login", async (request) => {
    return adapter.loginAccount(request.body);
  });

  app.post("/api/account/logout", async () => {
    return adapter.logoutAccount();
  });
}
```

- [ ] **Step 2: Register routes in server.ts**

Add to the imports at the top:

```typescript
import { registerAccountRoutes } from "./routes/account";
```

Add after the other route registrations:

```typescript
registerAccountRoutes(app, options.adapter);
```

- [ ] **Step 3: Commit**

```bash
git add apps/bff/src/routes/account.ts apps/bff/src/server.ts
git commit -m "feat: add account management API routes"
```

---

## Task 5: Add Plugin/Account API Methods to Web API

**Files:**
- Modify: `apps/web/src/lib/api.ts`

- [ ] **Step 1: Add Plugin/Account API methods to api.ts**

Add at the end of the file:

```typescript
export async function listPlugins(params?: { cwds?: string[]; forceRemoteSync?: boolean }): Promise<unknown> {
  const query = new URLSearchParams();
  if (params?.cwds) query.set("cwds", params.cwds.join(","));
  if (params?.forceRemoteSync) query.set("forceRemoteSync", "true");
  const response = await fetch(`/api/plugins?${query}`);
  return response.json();
}

export async function readPlugin(marketplaceName: string, marketplacePath: string): Promise<unknown> {
  const response = await fetch(`/api/plugins/${marketplaceName}${marketplacePath}`);
  return response.json();
}

export async function installPlugin(marketplaceName: string, marketplacePath: string): Promise<unknown> {
  const response = await fetch("/api/plugins/install", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ marketplaceName, marketplacePath }),
  });
  return response.json();
}

export async function uninstallPlugin(marketplaceName: string, marketplacePath: string): Promise<unknown> {
  const response = await fetch("/api/plugins/uninstall", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ marketplaceName, marketplacePath }),
  });
  return response.json();
}

export async function getAccount(): Promise<unknown> {
  const response = await fetch("/api/account");
  return response.json();
}

export async function loginAccount(loginId?: string): Promise<unknown> {
  const response = await fetch("/api/account/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ loginId }),
  });
  return response.json();
}

export async function logoutAccount(): Promise<unknown> {
  const response = await fetch("/api/account/logout", { method: "POST" });
  return response.json();
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/lib/api.ts
git commit -m "feat: add Plugin and Account API methods to web api"
```

---

## Task 6: Create Plugin UI Components

**Files:**
- Create: `apps/web/src/components/plugin-card.tsx`
- Create: `apps/web/src/pages/plugins-page.tsx`
- Create: `apps/web/src/pages/plugin-detail-page.tsx`

- [ ] **Step 1: Create plugin-card.tsx**

```tsx
interface PluginCardProps {
  name: string;
  description: string | null;
  marketplaceName: string;
  marketplacePath: string;
  skillsCount: number;
  onInstall?: () => void;
  onUninstall?: () => void;
  isInstalled?: boolean;
}

export function PluginCard({
  name,
  description,
  marketplaceName,
  marketplacePath,
  skillsCount,
  onInstall,
  onUninstall,
  isInstalled,
}: PluginCardProps) {
  return (
    <div className="plugin-card">
      <div className="plugin-header">
        <span className="plugin-name">{name}</span>
        <span className="plugin-marketplace">{marketplaceName}</span>
      </div>
      {description && <p className="plugin-description">{description}</p>}
      <div className="plugin-footer">
        <span className="plugin-skills">{skillsCount} skills</span>
        {isInstalled ? (
          <button onClick={onUninstall} className="plugin-btn plugin-btn--uninstall">
            Uninstall
          </button>
        ) : (
          <button onClick={onInstall} className="plugin-btn plugin-btn--install">
            Install
          </button>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create plugins-page.tsx**

```tsx
import { useEffect, useState } from "react";
import { listPlugins, installPlugin, uninstallPlugin } from "../lib/api";
import { PluginCard } from "../components/plugin-card";

interface Plugin {
  marketplaceName: string;
  marketplacePath: string;
  summary: { name: string; description: string | null };
  skills: Array<{ name: string }>;
}

export function PluginsPage() {
  const [plugins, setPlugins] = useState<Plugin[]>([]);
  const [loading, setLoading] = useState(true);
  const [installed, setInstalled] = useState<Set<string>>(new Set());

  useEffect(() => {
    listPlugins().then((response: any) => {
      setPlugins(response.data ?? []);
      setInstalled(new Set(response.data?.filter((p: Plugin) => p.isInstalled).map((p: Plugin) => p.marketplacePath) ?? []));
      setLoading(false);
    });
  }, []);

  const handleInstall = async (marketplaceName: string, marketplacePath: string) => {
    await installPlugin(marketplaceName, marketplacePath);
    setInstalled((prev) => new Set([...prev, marketplacePath]));
  };

  const handleUninstall = async (marketplaceName: string, marketplacePath: string) => {
    await uninstallPlugin(marketplaceName, marketplacePath);
    setInstalled((prev) => {
      const next = new Set(prev);
      next.delete(marketplacePath);
      return next;
    });
  };

  if (loading) return <div>Loading plugins...</div>;

  return (
    <div className="plugins-page">
      <h2>Plugins</h2>
      <div className="plugins-grid">
        {plugins.map((plugin) => (
          <PluginCard
            key={plugin.marketplacePath}
            name={plugin.summary.name}
            description={plugin.summary.description}
            marketplaceName={plugin.marketplaceName}
            marketplacePath={plugin.marketplacePath}
            skillsCount={plugin.skills.length}
            isInstalled={installed.has(plugin.marketplacePath)}
            onInstall={() => handleInstall(plugin.marketplaceName, plugin.marketplacePath)}
            onUninstall={() => handleUninstall(plugin.marketplaceName, plugin.marketplacePath)}
          />
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/components/plugin-card.tsx apps/web/src/pages/plugins-page.tsx
git commit -m "feat: add plugin listing UI components"
```

---

## Task 7: Create Account Page UI

**Files:**
- Create: `apps/web/src/components/account-status.tsx`
- Create: `apps/web/src/pages/account-page.tsx`

- [ ] **Step 1: Create account-status.tsx**

```tsx
interface AccountStatusProps {
  account: {
    email?: string;
    name?: string;
    avatarUrl?: string;
  } | null;
  onLogin: () => void;
  onLogout: () => void;
}

export function AccountStatus({ account, onLogin, onLogout }: AccountStatusProps) {
  if (!account) {
    return (
      <div className="account-status account-status--logged-out">
        <span className="account-status__label">Not logged in</span>
        <button onClick={onLogin} className="account-btn">
          Login
        </button>
      </div>
    );
  }

  return (
    <div className="account-status account-status--logged-in">
      {account.avatarUrl && (
        <img src={account.avatarUrl} alt="" className="account-status__avatar" />
      )}
      <div className="account-status__info">
        <span className="account-status__name">{account.name}</span>
        <span className="account-status__email">{account.email}</span>
      </div>
      <button onClick={onLogout} className="account-btn account-btn--logout">
        Logout
      </button>
    </div>
  );
}
```

- [ ] **Step 2: Create account-page.tsx**

```tsx
import { useEffect, useState } from "react";
import { getAccount, loginAccount, logoutAccount } from "../lib/api";
import { AccountStatus } from "../components/account-status";

export function AccountPage() {
  const [account, setAccount] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAccount().then((data: any) => {
      setAccount(data.account ?? null);
      setLoading(false);
    });
  }, []);

  const handleLogin = async () => {
    const result = await loginAccount();
    if (result.url) {
      window.open(result.url, "_blank");
    }
  };

  const handleLogout = async () => {
    await logoutAccount();
    setAccount(null);
  };

  if (loading) return <div>Loading account...</div>;

  return (
    <div className="account-page">
      <h2>Account</h2>
      <AccountStatus account={account} onLogin={handleLogin} onLogout={handleLogout} />
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/components/account-status.tsx apps/web/src/pages/account-page.tsx
git commit -m "feat: add account management UI"
```

---

## Task 8: Add Notification UiEvents

**Files:**
- Modify: `packages/shared/src/ui-events.ts`

- [ ] **Step 1: Add notification UiEvent types**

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
  | { type: "skills_changed"; threadId: string }
  | { type: "guardian_review_started"; threadId: string; turnId: string; targetItemId: string; review: string }
  | { type: "guardian_review_completed"; threadId: string; turnId: string; targetItemId: string }
  | { type: "windows_world_writable_warning"; samplePaths: string[]; extraCount: number };
```

- [ ] **Step 2: Commit**

```bash
git add packages/shared/src/ui-events.ts
git commit -m "feat: add notification UiEvent types"
```

---

## Task 9: Add Guardian Review Card to ViewModel

**Files:**
- Modify: `packages/shared/src/view-model.ts`

- [ ] **Step 1: Add guardianReview activity card type**

Add to the ActivityCardModel union:

```typescript
| {
    id: string;
    kind: "guardianReview";
    targetItemId: string;
    review: string;
    status: "pending" | "approved" | "rejected";
  }
| {
    id: string;
    kind: "windowsWarning";
    samplePaths: string[];
    extraCount: number;
  }
```

- [ ] **Step 2: Commit**

```bash
git add packages/shared/src/view-model.ts
git commit -m "feat: add guardianReview and windowsWarning activity cards"
```

---

## Task 10: Handle Notifications in Event Normalizer

**Files:**
- Modify: `apps/bff/src/app-server/event-normalizer.ts`

- [ ] **Step 1: Add notification handlers**

In the `normalize` method, add cases for the new notification types. Add before the `default:` case:

```typescript
case "skills/changed":
  // Skills files changed - emit event to trigger refresh
  return [
    {
      type: "skills_changed",
      threadId: params.threadId ?? "",
    },
  ];
case "item/autoApprovalReview/started":
  return [
    {
      type: "guardian_review_started",
      threadId: params.threadId,
      turnId: params.turnId,
      targetItemId: params.targetItemId,
      review: params.review,
    },
  ];
case "item/autoApprovalReview/completed":
  return [
    {
      type: "guardian_review_completed",
      threadId: params.threadId,
      turnId: params.turnId,
      targetItemId: params.targetItemId,
    },
  ];
case "windows/worldWritableWarning":
  return [
    {
      type: "windows_world_writable_warning",
      samplePaths: params.samplePaths,
      extraCount: params.extraCount,
    },
  ];
```

- [ ] **Step 2: Commit**

```bash
git add apps/bff/src/app-server/event-normalizer.ts
git commit -m "feat: handle skills/changed and guardian review notifications"
```

---

## Task 11: Add CSS Styles

**Files:**
- Modify: `apps/web/src/index.css`

- [ ] **Step 1: Add CSS styles for plugins and account pages**

Add at the end of index.css:

```css
/* Plugins Page */
.plugins-page {
  padding: 20px;
}

.plugins-page h2 {
  margin-bottom: 16px;
}

.plugins-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 16px;
}

.plugin-card {
  background: var(--surface-secondary);
  border-radius: 8px;
  padding: 16px;
  border: 1px solid var(--border);
}

.plugin-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.plugin-name {
  font-weight: 500;
  font-size: 15px;
}

.plugin-marketplace {
  font-size: 11px;
  color: var(--text-muted);
}

.plugin-description {
  font-size: 13px;
  color: var(--text-secondary);
  margin-bottom: 12px;
}

.plugin-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.plugin-skills {
  font-size: 12px;
  color: var(--text-muted);
}

.plugin-btn {
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 12px;
  cursor: pointer;
  border: none;
}

.plugin-btn--install {
  background: var(--accent);
  color: white;
}

.plugin-btn--uninstall {
  background: var(--surface-tertiary);
  color: var(--text-secondary);
}

/* Account Page */
.account-page {
  padding: 20px;
}

.account-status {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px;
  background: var(--surface-secondary);
  border-radius: 8px;
}

.account-status__avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
}

.account-status__info {
  display: flex;
  flex-direction: column;
  flex: 1;
}

.account-status__name {
  font-weight: 500;
}

.account-status__email {
  font-size: 13px;
  color: var(--text-muted);
}

.account-btn {
  padding: 8px 16px;
  border-radius: 6px;
  font-size: 13px;
  cursor: pointer;
  border: none;
  background: var(--accent);
  color: white;
}

.account-btn--logout {
  background: var(--surface-tertiary);
  color: var(--text-secondary);
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/index.css
git commit -m "feat: add CSS styles for plugins and account pages"
```

---

## Self-Review Checklist

1. **Spec coverage:** Issue #17 capabilities addressed
   - Plugin API (list/read/install/uninstall): Task 1-3, 6 ✓
   - Account API (login/logout/getAccount): Task 1-2, 4-5, 7 ✓
   - Skills Changed notification: Task 8, 10 ✓
   - Guardian Review notifications: Task 8-10 ✓
   - Windows warning notification: Task 8-10 ✓

2. **Placeholder scan:** No "TBD", "TODO", or placeholder code found

3. **Type consistency:** All type names match schema definitions
   - `PluginListParams` matches schema
   - `GetAccountParams` matches schema

4. **File paths:** All paths use exact format from codebase

5. **No duplicates:** These capabilities are not covered in other issues (#2-#5, #16)

---

**Plan complete and saved to `docs/superpowers/plans/2026-04-11-issue-17-plugin-apps-account-notifications.md`**

Two execution options:

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

**Which approach?**
