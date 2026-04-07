# MCP 功能实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在 WebChat 中集成 codex app-server 的 MCP 功能，提供 MCP 服务器管理页面、命令联想和 `/mcp` 消息处理

**Architecture:** 后端 BFF 添加 MCP 路由，前端扩展 session-store 添加 MCP 状态，创建 MCP 页面和详情页，在 Composer 中实现命令联想，处理 `/mcp` 命令消息并在 timeline 中展示 MCP 列表卡片

**Tech Stack:** React + Zustand + Fastify + TypeScript

---

## 文件结构

### 后端 (BFF)
- Create: `apps/bff/src/routes/mcp.ts` - MCP 路由
- Modify: `apps/bff/src/app-server/session-adapter.ts` - 添加 MCP 方法调用

### Shared Types
- Create: `packages/shared/src/mcp.ts` - MCP 类型定义
- Modify: `packages/shared/src/index.ts` - 重新导出 MCP 类型

### 前端 (Web)
- Create: `apps/web/src/lib/commands.ts` - 命令模块
- Modify: `apps/web/src/store/session-store.ts` - 添加 MCP 状态
- Create: `apps/web/src/components/mcp-menu.tsx` - MCP 菜单按钮
- Create: `apps/web/src/pages/mcp-page.tsx` - MCP 列表页面
- Create: `apps/web/src/pages/mcp-detail-page.tsx` - MCP 详情页面
- Create: `apps/web/src/components/activity-cards/mcp-list-card.tsx` - MCP 列表卡片
- Modify: `apps/web/src/components/composer.tsx` - 添加命令联想
- Modify: `apps/web/src/App.tsx` - 添加 MCP 路由和状态

---

## Task 1: 后端 MCP 路由

**Files:**
- Create: `apps/bff/src/routes/mcp.ts`
- Modify: `apps/bff/src/app-server/session-adapter.ts:100`

- [ ] **Step 1: 创建 MCP 路由文件**

```typescript
// apps/bff/src/routes/mcp.ts
import { type FastifyInstance } from "fastify";

type McpAdapter = {
  listMcpServers(): Promise<unknown>;
};

export function registerMcpRoutes(app: FastifyInstance, adapter: McpAdapter): void {
  app.get("/api/mcp", async () => {
    return adapter.listMcpServers();
  });
}
```

- [ ] **Step 2: 在 session-adapter.ts 中添加 MCP 方法调用**

在 `session-adapter.ts` 的请求方法中添加:

```typescript
async listMcpServers() {
  return this.client.request("mcpServerStatus/list", {});
}
```

- [ ] **Step 3: 注册 MCP 路由**

在 BFF 入口文件中注册路由，找到注册 skills 路由的位置添加:

```typescript
import { registerMcpRoutes } from "./routes/mcp";
// ...
registerMcpRoutes(app, sessionAdapter);
```

- [ ] **Step 4: 提交**

```bash
git add apps/bff/src/routes/mcp.ts apps/bff/src/app-server/session-adapter.ts
git commit -m "feat(bff): add MCP routes for listing servers"
```

---

## Task 2: Shared MCP 类型

**Files:**
- Create: `packages/shared/src/mcp.ts`
- Modify: `packages/shared/src/index.ts`

- [ ] **Step 1: 创建 MCP 类型文件**

```typescript
// packages/shared/src/mcp.ts
export type McpAuthStatus = "unauthenticated" | "authenticating" | "authenticated" | "error";

export interface Tool {
  name: string;
  description?: string;
  inputSchema?: Record<string, unknown>;
}

export interface Resource {
  uri: string;
  name?: string;
  description?: string;
  mimeType?: string;
}

export interface ResourceTemplate {
  uriTemplate: string;
  name?: string;
  description?: string;
  mimeType?: string;
}

export interface McpServerStatus {
  name: string;
  tools: Record<string, Tool>;
  resources: Resource[];
  resourceTemplates: ResourceTemplate[];
  authStatus: McpAuthStatus;
}
```

- [ ] **Step 2: 在 index.ts 中重新导出**

```typescript
// packages/shared/src/index.ts
export * from "./mcp";
```

- [ ] **Step 3: 提交**

```bash
git add packages/shared/src/mcp.ts packages/shared/src/index.ts
git commit -m "feat(shared): add MCP types"
```

---

## Task 3: 前端 MCP 状态

**Files:**
- Modify: `apps/web/src/store/session-store.ts`

- [ ] **Step 1: 添加 MCP 类型导入和状态**

在 session-store.ts 中添加:

```typescript
import type { McpServerStatus } from "@codex-app-server-webchat/shared";
import { fetchMcpList } from "./lib/api";

// 添加到 SessionState 类型
type SessionState = {
  // ... existing fields
  mcps: McpServerStatus[];
  mcpsLoading: boolean;
  mcpsError: string | null;
  fetchMcps(): Promise<void>;
};
```

- [ ] **Step 2: 添加 MCP 状态初始化**

```typescript
mcps: [],
mcpsLoading: false,
mcpsError: null,
```

- [ ] **Step 3: 实现 fetchMcps 方法**

```typescript
fetchMcps() {
  set({ mcpsLoading: true, mcpsError: null });
  return fetchMcpList()
    .then((mcps) => set({ mcps, mcpsLoading: false }))
    .catch((error) => set({ mcpsError: error.message, mcpsLoading: false }));
}
```

- [ ] **Step 4: 在 api.ts 中添加 fetchMcpList**

```typescript
// apps/web/src/lib/api.ts
export async function fetchMcpList(): Promise<McpServerStatus[]> {
  const response = await fetch("/api/mcp");
  if (!response.ok) {
    throw new Error("Failed to fetch MCP servers");
  }
  return response.json();
}
```

- [ ] **Step 5: 提交**

```bash
git add apps/web/src/store/session-store.ts apps/web/src/lib/api.ts
git commit -m "feat(web): add MCP state to session store"
```

---

## Task 4: MCP 菜单按钮

**Files:**
- Create: `apps/web/src/components/mcp-menu.tsx`

- [ ] **Step 1: 创建 McpMenu 组件**

```typescript
// apps/web/src/components/mcp-menu.tsx
interface McpMenuProps {
  onNavigate?: (path: string) => void;
}

export function McpMenu({ onNavigate }: McpMenuProps) {
  const handleNavigateToMcpPage = () => {
    if (onNavigate) {
      onNavigate("/mcp");
    } else {
      window.history.pushState(null, "", "/mcp");
      window.dispatchEvent(new PopStateEvent("popstate"));
    }
  };

  return (
    <div className="mcp-menu">
      <button
        className="mcp-menu__trigger"
        onClick={handleNavigateToMcpPage}
        aria-label="MCP menu"
      >
        <span className="icon">🔌</span>
        <span className="label">MCP</span>
      </button>
    </div>
  );
}
```

- [ ] **Step 2: 添加样式**

在全局 CSS 中添加样式（参考 skills-menu）:

```css
.mcp-menu {
  display: inline-flex;
}

.mcp-menu__trigger {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  color: var(--text);
  font-size: 14px;
  cursor: pointer;
  transition: background 0.2s;
}

.mcp-menu__trigger:hover {
  background: var(--surface-hover);
}
```

- [ ] **Step 3: 提交**

```bash
git add apps/web/src/components/mcp-menu.tsx
git commit -m "feat(web): add MCP menu button component"
```

---

## Task 5: MCP 列表页面

**Files:**
- Create: `apps/web/src/pages/mcp-page.tsx`
- Create: `apps/web/src/styles/mcp-page.css` (或添加到现有样式文件)

- [ ] **Step 1: 创建 MCP 列表页面**

```typescript
// apps/web/src/pages/mcp-page.tsx
import { useEffect, useState, useMemo } from "react";
import { useSessionStore } from "../store/session-store";
import type { McpServerStatus } from "@codex-app-server-webchat/shared";

export function McpPage() {
  const mcps = useSessionStore((state) => state.mcps);
  const mcpsLoading = useSessionStore((state) => state.mcpsLoading);
  const mcpsError = useSessionStore((state) => state.mcpsError);
  const fetchMcps = useSessionStore((state) => state.fetchMcps);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    fetchMcps();
  }, [fetchMcps]);

  const handleBack = () => {
    window.history.pushState(null, "", "/");
    window.dispatchEvent(new PopStateEvent("popstate", { state: null }));
  };

  const navigateToMcpDetail = (serverName: string) => {
    const path = `/mcp/${encodeURIComponent(serverName)}`;
    window.history.pushState(null, "", path);
    window.dispatchEvent(new PopStateEvent("popstate", { state: null }));
  };

  const getAuthStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      authenticated: "已连接",
      authenticating: "认证中",
      unauthenticated: "未连接",
      error: "错误",
    };
    return labels[status] || status;
  };

  const getAuthStatusClass = (status: string) => {
    return `mcp-card__status--${status}`;
  };

  // Filter MCPs based on search query
  const filteredMcps = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return mcps;
    return mcps.filter((mcp) => mcp.name.toLowerCase().includes(query));
  }, [mcps, searchQuery]);

  if (mcpsLoading) {
    return (
      <div className="mcp-page">
        <div className="mcp-page__loading">
          <div className="mcp-page__spinner"></div>
          <span>加载 MCP 服务器中...</span>
        </div>
      </div>
    );
  }

  if (mcpsError) {
    return (
      <div className="mcp-page">
        <div className="mcp-page__error">{mcpsError}</div>
      </div>
    );
  }

  return (
    <div className="mcp-page">
      <header className="mcp-page__header">
        <button className="back-button" onClick={handleBack}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
          返回
        </button>
        <h1>MCP 服务器</h1>
      </header>

      <div className="mcp-page__search">
        <div className="mcp-page__search-wrapper">
          <svg className="mcp-page__search-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <path d="M21 21l-4.35-4.35" />
          </svg>
          <input
            type="text"
            className="mcp-page__search-input"
            placeholder="搜索 MCP 服务器..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            autoFocus
          />
        </div>
      </div>

      <div className="mcp-page__content">
        {filteredMcps.length === 0 ? (
          <div className="mcp-page__empty">
            <span className="mcp-page__empty-icon">🔌</span>
            <p>暂无可用 MCP 服务器</p>
          </div>
        ) : (
          <div className="mcp-page__grid">
            {filteredMcps.map((mcp, index) => (
              <button
                key={mcp.name}
                className="mcp-card"
                onClick={() => navigateToMcpDetail(mcp.name)}
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <div className="mcp-card__icon">🔌</div>
                <div className="mcp-card__content">
                  <div className="mcp-card__name">{mcp.name}</div>
                  <div className={`mcp-card__status ${getAuthStatusClass(mcp.authStatus)}`}>
                    <span className="mcp-card__status-dot"></span>
                    {getAuthStatusLabel(mcp.authStatus)}
                  </div>
                  <div className="mcp-card__meta">
                    <span className="mcp-card__badge">{Object.keys(mcp.tools).length} tools</span>
                    <span className="mcp-card__badge">{mcp.resources.length} resources</span>
                  </div>
                </div>
                <div className="mcp-card__arrow">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M9 18l6-6-6-6" />
                  </svg>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: 添加 MCP 页面样式**

```css
.mcp-page {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--bg);
}

.mcp-page__header {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px 24px;
  border-bottom: 1px solid var(--border);
}

.mcp-page__header h1 {
  font-size: 20px;
  font-weight: 600;
  margin: 0;
}

.mcp-page__search {
  padding: 16px 24px;
  border-bottom: 1px solid var(--border);
}

.mcp-page__search-wrapper {
  position: relative;
  display: flex;
  align-items: center;
}

.mcp-page__search-icon {
  position: absolute;
  left: 12px;
  color: var(--text-secondary);
}

.mcp-page__search-input {
  width: 100%;
  padding: 10px 12px 10px 40px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  font-size: 14px;
}

.mcp-page__content {
  flex: 1;
  overflow-y: auto;
  padding: 24px;
}

.mcp-page__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
}

.mcp-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  cursor: pointer;
  transition: all 0.2s;
  text-align: left;
}

.mcp-card:hover {
  border-color: var(--accent);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.mcp-card__icon {
  font-size: 24px;
}

.mcp-card__content {
  flex: 1;
  min-width: 0;
}

.mcp-card__name {
  font-weight: 500;
  margin-bottom: 4px;
}

.mcp-card__status {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--text-secondary);
  margin-bottom: 8px;
}

.mcp-card__status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--text-secondary);
}

.mcp-card__status--authenticated .mcp-card__status-dot {
  background: #22c55e;
}

.mcp-card__status--authenticating .mcp-card__status-dot {
  background: #eab308;
}

.mcp-card__status--error .mcp-card__status-dot {
  background: #ef4444;
}

.mcp-card__meta {
  display: flex;
  gap: 8px;
}

.mcp-card__badge {
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 12px;
  background: var(--bg-secondary);
  color: var(--text-secondary);
}

.mcp-card__arrow {
  color: var(--text-secondary);
}

.mcp-page__loading,
.mcp-page__empty,
.mcp-page__error {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  gap: 12px;
  color: var(--text-secondary);
}
```

- [ ] **Step 3: 提交**

```bash
git add apps/web/src/pages/mcp-page.tsx
git commit -m "feat(web): add MCP list page"
```

---

## Task 6: MCP 详情页面

**Files:**
- Create: `apps/web/src/pages/mcp-detail-page.tsx`

- [ ] **Step 1: 创建 MCP 详情页面**

```typescript
// apps/web/src/pages/mcp-detail-page.tsx
import { useEffect, useMemo } from "react";
import { useSessionStore } from "../store/session-store";

interface McpDetailPageProps {
  serverName: string;
}

export function McpDetailPage({ serverName }: McpDetailPageProps) {
  const mcps = useSessionStore((state) => state.mcps);
  const fetchMcps = useSessionStore((state) => state.fetchMcps);

  useEffect(() => {
    if (mcps.length === 0) {
      fetchMcps();
    }
  }, [mcps.length, fetchMcps]);

  const mcp = useMemo(() => {
    return mcps.find((m) => m.name === serverName);
  }, [mcps, serverName]);

  const handleBack = () => {
    window.history.pushState(null, "", "/mcp");
    window.dispatchEvent(new PopStateEvent("popstate", { state: null }));
  };

  if (!mcp) {
    return (
      <div className="mcp-detail-page">
        <div className="mcp-detail-page__loading">加载中...</div>
      </div>
    );
  }

  const getAuthStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      authenticated: "已连接",
      authenticating: "认证中",
      unauthenticated: "未连接",
      error: "错误",
    };
    return labels[status] || status;
  };

  return (
    <div className="mcp-detail-page">
      <header className="mcp-detail-page__header">
        <button className="back-button" onClick={handleBack}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
          返回
        </button>
        <h1>{mcp.name}</h1>
        <span className={`mcp-detail-page__status mcp-detail-page__status--${mcp.authStatus}`}>
          {getAuthStatusLabel(mcp.authStatus)}
        </span>
      </header>

      <div className="mcp-detail-page__content">
        <section className="mcp-detail-page__section">
          <h2>Tools ({Object.keys(mcp.tools).length})</h2>
          <div className="mcp-detail-page__list">
            {Object.entries(mcp.tools).map(([name, tool]) => (
              <div key={name} className="mcp-detail-page__item">
                <div className="mcp-detail-page__item-name">{name}</div>
                <div className="mcp-detail-page__item-desc">{tool.description || "No description"}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="mcp-detail-page__section">
          <h2>Resources ({mcp.resources.length})</h2>
          <div className="mcp-detail-page__list">
            {mcp.resources.map((resource) => (
              <div key={resource.uri} className="mcp-detail-page__item">
                <div className="mcp-detail-page__item-name">{resource.name || resource.uri}</div>
                <div className="mcp-detail-page__item-desc">{resource.description || "No description"}</div>
                <div className="mcp-detail-page__item-meta">{resource.uri}</div>
              </div>
            ))}
          </div>
        </section>

        {mcp.resourceTemplates.length > 0 && (
          <section className="mcp-detail-page__section">
            <h2>Resource Templates ({mcp.resourceTemplates.length})</h2>
            <div className="mcp-detail-page__list">
              {mcp.resourceTemplates.map((template, index) => (
                <div key={index} className="mcp-detail-page__item">
                  <div className="mcp-detail-page__item-name">{template.name || template.uriTemplate}</div>
                  <div className="mcp-detail-page__item-desc">{template.description || "No description"}</div>
                  <div className="mcp-detail-page__item-meta">{template.uriTemplate}</div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: 添加详情页样式**

```css
.mcp-detail-page {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--bg);
}

.mcp-detail-page__header {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px 24px;
  border-bottom: 1px solid var(--border);
}

.mcp-detail-page__header h1 {
  font-size: 20px;
  font-weight: 600;
  margin: 0;
  flex: 1;
}

.mcp-detail-page__status {
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
}

.mcp-detail-page__status--authenticated {
  background: #dcfce7;
  color: #166534;
}

.mcp-detail-page__status--authenticating {
  background: #fef9c3;
  color: #854d0e;
}

.mcp-detail-page__status--unauthenticated {
  background: #f3f4f6;
  color: #6b7280;
}

.mcp-detail-page__status--error {
  background: #fee2e2;
  color: #991b1b;
}

.mcp-detail-page__content {
  flex: 1;
  overflow-y: auto;
  padding: 24px;
}

.mcp-detail-page__section {
  margin-bottom: 32px;
}

.mcp-detail-page__section h2 {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 16px;
  color: var(--text);
}

.mcp-detail-page__list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.mcp-detail-page__item {
  padding: 12px 16px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
}

.mcp-detail-page__item-name {
  font-weight: 500;
  margin-bottom: 4px;
  font-family: monospace;
}

.mcp-detail-page__item-desc {
  font-size: 14px;
  color: var(--text-secondary);
  margin-bottom: 4px;
}

.mcp-detail-page__item-meta {
  font-size: 12px;
  color: var(--text-secondary);
  font-family: monospace;
}
```

- [ ] **Step 3: 提交**

```bash
git add apps/web/src/pages/mcp-detail-page.tsx
git commit -m "feat(web): add MCP detail page"
```

---

## Task 7: 命令模块和 Composer 联想

**Files:**
- Create: `apps/web/src/lib/commands.ts`
- Modify: `apps/web/src/components/composer.tsx`

- [ ] **Step 1: 创建命令模块**

```typescript
// apps/web/src/lib/commands.ts
export interface Command {
  name: string;
  description: string;
}

export const commands: Command[] = [
  { name: "mcp", description: "Show MCP servers list" },
  { name: "config", description: "Open configuration" },
];

export function filterCommands(query: string): Command[] {
  const lowerQuery = query.toLowerCase();
  return commands.filter((cmd) => cmd.name.toLowerCase().startsWith(lowerQuery));
}
```

- [ ] **Step 2: 修改 Composer 组件添加命令联想**

在 composer.tsx 中添加命令联想功能:

```typescript
import { useState, useRef, useEffect } from "react";
import { commands, filterCommands, type Command } from "../lib/commands";

export function Composer({ value, disabled, onChange, onSubmit }: ComposerProps) {
  const [showCommands, setShowCommands] = useState(false);
  const [commandQuery, setCommandQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const filteredCommands = useMemo(() => filterCommands(commandQuery), [commandQuery]);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Detect command trigger
  useEffect(() => {
    if (value.startsWith("/")) {
      const query = value.slice(1);
      setCommandQuery(query);
      setShowCommands(true);
      setSelectedIndex(0);
    } else {
      setShowCommands(false);
    }
  }, [value]);

  // Keyboard navigation
  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (showCommands) {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setSelectedIndex((i) => Math.min(i + 1, filteredCommands.length - 1));
        return;
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        setSelectedIndex((i) => Math.max(i - 1, 0));
        return;
      }
      if (event.key === "Enter" && filteredCommands.length > 0) {
        event.preventDefault();
        selectCommand(filteredCommands[selectedIndex]);
        return;
      }
      if (event.key === "Escape") {
        setShowCommands(false);
        return;
      }
    }

    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      onSubmit();
    }
  }

  function selectCommand(cmd: Command) {
    onChange(`/${cmd.name} `);
    setShowCommands(false);
  }

  return (
    <div className="composer">
      <textarea
        ref={inputRef}
        aria-label="Message input"
        className="composer__input"
        disabled={disabled}
        placeholder="Send a message to the active thread"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
      />
      {showCommands && filteredCommands.length > 0 && (
        <div className="composer__commands">
          {filteredCommands.map((cmd, index) => (
            <button
              key={cmd.name}
              className={`composer__command ${index === selectedIndex ? "composer__command--selected" : ""}`}
              onClick={() => selectCommand(cmd)}
            >
              <span className="composer__command-name">/{cmd.name}</span>
              <span className="composer__command-desc">{cmd.description}</span>
            </button>
          ))}
        </div>
      )}
      <div className="composer__footer">
        <p className="composer__hint">Enter to send. Shift + Enter for a new line.</p>
        <button className="composer__submit" type="button" disabled={disabled || !value.trim()} onClick={onSubmit}>
          Send
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: 添加命令联想样式**

```css
.composer__commands {
  position: absolute;
  bottom: 100%;
  left: 0;
  right: 0;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  margin-bottom: 8px;
  max-height: 200px;
  overflow-y: auto;
  z-index: 100;
}

.composer__command {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 10px 16px;
  border: none;
  background: transparent;
  cursor: pointer;
  text-align: left;
}

.composer__command:hover,
.composer__command--selected {
  background: var(--surface-hover);
}

.composer__command-name {
  font-weight: 500;
  font-family: monospace;
}

.composer__command-desc {
  color: var(--text-secondary);
  font-size: 14px;
}
```

- [ ] **Step 4: 提交**

```bash
git add apps/web/src/lib/commands.ts apps/web/src/components/composer.tsx
git commit -m "feat(web): add command autocomplete to composer"
```

---

## Task 8: MCP 列表卡片和消息处理

**Files:**
- Create: `apps/web/src/components/activity-cards/mcp-list-card.tsx`
- Modify: `apps/web/src/App.tsx`
- Modify: `packages/shared/src/view-model.ts`

- [ ] **Step 1: 创建 MCP 列表卡片组件**

```typescript
// apps/web/src/components/activity-cards/mcp-list-card.tsx
import type { McpServerStatus } from "@codex-app-server-webchat/shared";

interface McpListCardProps {
  mcps: McpServerStatus[];
}

export function McpListCard({ mcps }: McpListCardProps) {
  const getAuthStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      authenticated: "已连接",
      authenticating: "认证中",
      unauthenticated: "未连接",
      error: "错误",
    };
    return labels[status] || status;
  };

  return (
    <div className="mcp-list-card">
      <div className="mcp-list-card__header">
        <span className="mcp-list-card__icon">🔌</span>
        <span className="mcp-list-card__title">MCP Servers</span>
      </div>
      <div className="mcp-list-card__content">
        {mcps.map((mcp) => (
          <div key={mcp.name} className="mcp-list-card__item">
            <span className="mcp-list-card__item-name">{mcp.name}</span>
            <span className={`mcp-list-card__item-status mcp-list-card__item-status--${mcp.authStatus}`}>
              {getAuthStatusLabel(mcp.authStatus)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: 添加卡片样式**

```css
.mcp-list-card {
  padding: 12px 16px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

.mcp-list-card__header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.mcp-list-card__icon {
  font-size: 16px;
}

.mcp-list-card__title {
  font-weight: 500;
}

.mcp-list-card__content {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.mcp-list-card__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background: var(--bg-secondary);
  border-radius: var(--radius-sm);
}

.mcp-list-card__item-name {
  font-family: monospace;
  font-size: 14px;
}

.mcp-list-card__item-status {
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 8px;
}

.mcp-list-card__item-status--authenticated {
  background: #dcfce7;
  color: #166534;
}

.mcp-list-card__item-status--authenticating {
  background: #fef9c3;
  color: #854d0e;
}

.mcp-list-card__item-status--unauthenticated {
  background: #f3f4f6;
  color: #6b7280;
}

.mcp-list-card__item-status--error {
  background: #fee2e2;
  color: #991b1b;
}
```

- [ ] **Step 3: 修改 App.tsx 添加 `/mcp` 命令处理**

在 submitInput 函数中添加:

```typescript
async function submitInput(inputText: string) {
  const trimmed = inputText.trim();
  if (!trimmed) {
    return;
  }

  // Handle /mcp command
  if (trimmed === "/mcp") {
    try {
      const mcps = await fetchMcpList();
      // Add MCP list card to timeline
      if (activeThreadId) {
        applyEvent({
          type: "mcp_list",
          threadId: activeThreadId,
          mcps,
        });
        updateComposerText("");
      }
    } catch (error) {
      setLastError(error instanceof Error ? error.message : "Failed to fetch MCP servers");
    }
    return;
  }

  // ... existing code for normal message submission
}
```

- [ ] **Step 4: 在 view-model.ts 中添加 McpList 类型**

```typescript
// packages/shared/src/view-model.ts
export type ThreadItem =
  | { type: "userMessage"; id: string; text: string }
  | { type: "assistantMessage"; id: string; text: string }
  | { type: "plan"; id: string; plan: PlanSummary }
  | { type: "reasoning"; id: string; text: string }
  | { type: "toolUse"; id: string; toolCall: ToolCallSummary }
  | { type: "mcpList"; id: string; mcps: McpServerStatus[] };  // 新增
```

- [ ] **Step 5: 提交**

```bash
git add apps/web/src/components/activity-cards/mcp-list-card.tsx apps/web/src/App.tsx packages/shared/src/view-model.ts
git commit -m "feat(web): add MCP list card and /mcp command handling"
```

---

## Task 9: 路由集成

**Files:**
- Modify: `apps/web/src/App.tsx`

- [ ] **Step 1: 添加 MCP 路由和状态**

在 App.tsx 中添加:

```typescript
import { McpMenu } from "./components/mcp-menu";
import { McpPage } from "./pages/mcp-page";
import { McpDetailPage } from "./pages/mcp-detail-page";

type Route = 
  | { type: "home" }
  | { type: "logs" }
  | { type: "skills" }
  | { type: "skillDetail"; skillName: string; cwd: string }
  | { type: "mcp" }
  | { type: "mcpDetail"; serverName: string };
```

- [ ] **Step 2: 更新路由解析**

```typescript
const [route, setRoute] = useState<Route>(() => {
  const path = window.location.pathname;
  if (path === "/logs") return { type: "logs" };
  if (path === "/skills") return { type: "skills" };
  if (path === "/mcp") return { type: "mcp" };
  const skillsMatch = path.match(/^\/skills\/(.+)\/(.+)$/);
  if (skillsMatch) {
    return { type: "skillDetail", cwd: decodeURIComponent(skillsMatch[1]), skillName: decodeURIComponent(skillsMatch[2]) };
  }
  const mcpMatch = path.match(/^\/mcp\/(.+)$/);
  if (mcpMatch) {
    return { type: "mcpDetail", serverName: decodeURIComponent(mcpMatch[1]) };
  }
  return { type: "home" };
});
```

- [ ] **Step 3: 更新 popstate 监听**

```typescript
const handleRoute = () => {
  const path = window.location.pathname;
  if (path === "/logs") {
    setRoute({ type: "logs" });
  } else if (path === "/skills") {
    setRoute({ type: "skills" });
  } else if (path === "/mcp") {
    setRoute({ type: "mcp" });
  } else {
    const skillsMatch = path.match(/^\/skills\/(.+)\/(.+)$/);
    if (skillsMatch) {
      setRoute({ type: "skillDetail", cwd: decodeURIComponent(skillsMatch[1]), skillName: decodeURIComponent(skillsMatch[2]) });
      return;
    }
    const mcpMatch = path.match(/^\/mcp\/(.+)$/);
    if (mcpMatch) {
      setRoute({ type: "mcpDetail", serverName: decodeURIComponent(mcpMatch[1]) });
      return;
    }
    setRoute({ type: "home" });
  }
};
```

- [ ] **Step 4: 更新 navigate 函数**

```typescript
const navigate = (path: string) => {
  setRoute((prev) => {
    if (path === "/logs") return { type: "logs" };
    if (path === "/skills") return { type: "skills" };
    if (path === "/mcp") return { type: "mcp" };
    const skillsMatch = path.match(/^\/skills\/(.+)\/(.+)$/);
    if (skillsMatch) return { type: "skillDetail", cwd: decodeURIComponent(skillsMatch[1]), skillName: decodeURIComponent(skillsMatch[2]) };
    const mcpMatch = path.match(/^\/mcp\/(.+)$/);
    if (mcpMatch) return { type: "mcpDetail", serverName: decodeURIComponent(mcpMatch[1]) };
    return { type: "home" };
  });
  window.history.pushState(null, "", path);
};
```

- [ ] **Step 5: 更新路由渲染**

```typescript
if (route.type === "mcp") {
  return <McpPage />;
}

if (route.type === "mcpDetail") {
  return <McpDetailPage serverName={route.serverName} />;
}
```

- [ ] **Step 6: 在 header-actions 中添加 McpMenu**

```typescript
<div className="header-actions">
  <McpMenu onNavigate={navigate} />
  <SkillsMenu onNavigate={navigate} />
</div>
```

- [ ] **Step 7: 提交**

```bash
git add apps/web/src/App.tsx
git commit -m "feat(web): integrate MCP routes and navigation"
```

---

## Task 10: 验证和测试

**Files:**
- Test: All implemented features

- [ ] **Step 1: 启动开发服务器**

```bash
npm run dev
```

- [ ] **Step 2: 验证 MCP 按钮显示**

检查页面头部是否显示 MCP 按钮

- [ ] **Step 3: 验证 MCP 页面**

点击 MCP 按钮，验证能否正常显示 MCP 服务器列表

- [ ] **Step 4: 验证命令联想**

在 Composer 中输入 `/`，验证命令联想下拉菜单显示

- [ ] **Step 5: 验证 /mcp 命令**

输入 `/mcp` 并发送，验证 MCP 列表卡片显示

- [ ] **Step 6: 提交最终变更**

```bash
git add .
git commit -m "feat: complete MCP integration"
```

---

**计划完成。** 保存到 `docs/superpowers/plans/2026-04-07-mcp-support-implementation.md`
