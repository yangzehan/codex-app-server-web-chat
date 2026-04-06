# Skills 支持实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为 WebChat 应用添加 skills 支持，允许用户在 Composer 中通过斜杠命令执行 skills，并在技能管理页面查看所有可用 skills

**Architecture:** 采用分层架构：BFF 层通过 JSON-RPC 与 codex app-server 通信，前端通过 Zustand 管理 skills 状态，使用 React Router 处理页面路由

**Tech Stack:** Fastify (BFF), React + Zustand (Web), JSON-RPC (通信协议)

---

## 文件结构

```
apps/bff/src/
├── app-server/
│   └── session-adapter.ts          # 修改：添加 listSkills() 方法
└── routes/
    └── skills.ts                    # 新建：/api/skills 路由

apps/web/src/
├── components/
│   ├── header.tsx                  # 修改：添加技能菜单按钮
│   ├── skills-menu.tsx             # 新建：技能菜单下拉
│   └── composer.tsx                # 修改：支持 /skill-name 斜杠命令
├── pages/
│   └── skills-page.tsx             # 新建：技能管理页面
├── store/
│   └── session-store.ts           # 修改：添加 skills 状态
└── lib/
    └── api.ts                      # 修改：添加 fetchSkills API

packages/shared/src/
└── protocol.ts                     # 修改：添加 skill 类型导出
```

---

## Task 1: BFF - 添加 Skill 类型导出

**Files:**
- Modify: `packages/shared/src/protocol.ts`

- [ ] **Step 1: 添加 Skill 类型导出**

在 protocol.ts 末尾添加：

```typescript
export type SkillMetadata = import("../../../exp/codex-app-server-scheam/v2/SkillMetadata").SkillMetadata;
export type SkillsListParams = import("../../../exp/codex-app-server-scheam/v2/SkillsListParams").SkillsListParams;
export type SkillsListResponse = import("../../../exp/codex-app-server-scheam/v2/SkillsListResponse").SkillsListResponse;
export type SkillsListEntry = import("../../../exp/codex-app-server-scheam/v2/SkillsListEntry").SkillsListEntry;
export type SkillInterface = import("../../../exp/codex-app-server-scheam/v2/SkillInterface").SkillInterface;
export type SkillScope = import("../../../exp/codex-app-server-scheam/v2/SkillScope").SkillScope;
```

- [ ] **Step 2: Commit**

```bash
git add packages/shared/src/protocol.ts
git commit -m "feat(shared): add skill types export"
```

---

## Task 2: BFF - SessionAdapter 添加 listSkills 方法

**Files:**
- Modify: `apps/bff/src/app-server/session-adapter.ts`

- [ ] **Step 1: 添加 listSkills 方法**

在 CodexSessionAdapter 类中添加方法：

```typescript
async listSkills(params?: { cwds?: string[]; forceReload?: boolean }): Promise<unknown> {
  return this.client.request("skills/list", params ?? {});
}
```

在 AdapterOptions 类型中添加：

```typescript
type AdapterOptions = {
  // ... existing fields
};
```

确保 AppAdapter 类型也包含 listSkills：

```typescript
type AppAdapter = {
  // ... existing fields
  listSkills(params?: { cwds?: string[]; forceReload?: boolean }): Promise<unknown>;
};
```

- [ ] **Step 2: Commit**

```bash
git add apps/bff/src/app-server/session-adapter.ts
git commit -m "feat(bff): add listSkills method to session adapter"
```

---

## Task 3: BFF - 创建 Skills 路由

**Files:**
- Create: `apps/bff/src/routes/skills.ts`
- Modify: `apps/bff/src/server.ts`

- [ ] **Step 1: 创建 skills.ts 路由文件**

```typescript
import { type FastifyInstance } from "fastify";

type SkillsAdapter = {
  listSkills(params?: { cwds?: string[]; forceReload?: boolean }): Promise<unknown>;
};

export function registerSkillsRoutes(app: FastifyInstance, adapter: SkillsAdapter): void {
  app.get("/api/skills", async (request) => {
    const { cwds, forceReload } = request.query as { cwds?: string; forceReload?: boolean };
    const params: { cwds?: string[]; forceReload?: boolean } = {};
    
    if (cwds) {
      params.cwds = cwds.split(",");
    }
    if (forceReload !== undefined) {
      params.forceReload = forceReload;
    }
    
    return adapter.listSkills(params);
  });
}
```

- [ ] **Step 2: 修改 server.ts 注册路由**

在 buildServer 函数中添加：

```typescript
import { registerSkillsRoutes } from "./routes/skills";

export function buildServer(options: BuildServerOptions): FastifyInstance {
  const app = Fastify();

  registerBootstrapRoutes(app, options.adapter);
  registerThreadRoutes(app, options.adapter);
  registerTurnRoutes(app, options.adapter);
  registerServerRequestRoutes(app, options.adapter);
  registerLogRoutes(app, options.logger);
  registerSkillsRoutes(app, options.adapter);  // 添加这行
  // ... rest of the code
}
```

- [ ] **Step 3: Commit**

```bash
git add apps/bff/src/routes/skills.ts apps/bff/src/server.ts
git commit -m "feat(bff): add /api/skills route"
```

---

## Task 4: Web - 添加 fetchSkills API

**Files:**
- Modify: `apps/web/src/lib/api.ts`

- [ ] **Step 1: 添加 fetchSkills 函数**

```typescript
export async function fetchSkills(params?: { cwds?: string[]; forceReload?: boolean }): Promise<unknown> {
  const query = new URLSearchParams();
  if (params?.cwds) {
    query.set("cwds", params.cwds.join(","));
  }
  if (params?.forceReload) {
    query.set("forceReload", "true");
  }
  
  const url = `/api/skills${query.toString() ? "?" + query.toString() : ""}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch skills: ${response.statusText}`);
  }
  return response.json();
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/lib/api.ts
git commit -m "feat(web): add fetchSkills API"
```

---

## Task 5: Web - SessionStore 添加 Skills 状态

**Files:**
- Modify: `apps/web/src/store/session-store.ts`

- [ ] **Step 1: 添加 SkillsState 类型和状态**

首先在文件顶部添加类型导入（如果有的话），然后修改 SessionState：

```typescript
import {
  applyLiveUiEvent,
  type ThreadRuntimeState,
  type ThreadViewModel,
  type UiEvent,
  type SkillsListResponse,  // 添加这行
} from "@codex-app-server-webchat/shared";

type SessionState = {
  // ... existing fields
  skills: SkillsListResponse["data"];
  skillsLoading: boolean;
  skillsError: string | null;
  // ... existing methods
  fetchSkills(): Promise<void>;
};
```

- [ ] **Step 2: 添加初始状态和 methods**

```typescript
export const createSessionStore = () =>
  create<SessionState>((set, get) => ({
    // ... existing state
    skills: [],
    skillsLoading: false,
    skillsError: null,
    // ... existing methods
    async fetchSkills() {
      set({ skillsLoading: true, skillsError: null });
      try {
        const { fetchSkills: apiFetchSkills } = await import("../lib/api");
        const response = await apiFetchSkills();
        const data = (response as { data?: SkillsListResponse["data"] }).data ?? [];
        set({ skills: data, skillsLoading: false });
      } catch (error) {
        set({ 
          skillsError: error instanceof Error ? error.message : "Failed to fetch skills",
          skillsLoading: false 
        });
      }
    },
  }));
```

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/store/session-store.ts
git commit -m "feat(web): add skills state to session store"
```

---

## Task 6: Web - 创建 SkillsMenu 组件

**Files:**
- Create: `apps/web/src/components/skills-menu.tsx`

- [ ] **Step 1: 创建 SkillsMenu 组件**

```typescript
import { useState, useRef, useEffect } from "react";
import { useSessionStore } from "../store/session-store";

export function SkillsMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const navigate = useSessionStore((state) => state.navigate);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleNavigateToSkillsPage = () => {
    window.history.pushState(null, "", "/skills");
    setIsOpen(false);
  };

  return (
    <div className="skills-menu" ref={menuRef}>
      <button
        className="skills-menu__trigger"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Skills menu"
      >
        <span className="icon">⚡</span>
        <span className="label">Skills</span>
      </button>
      
      {isOpen && (
        <div className="skills-menu__dropdown">
          <button
            className="skills-menu__item"
            onClick={handleNavigateToSkillsPage}
          >
            <span className="icon">⚡</span>
            <span>技能管理</span>
            <span className="arrow">→</span>
          </button>
          <div className="skills-menu__divider" />
          <div className="skills-menu__hint">
            查看所有可用技能
          </div>
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: 添加样式**

在 `apps/web/src/index.css` 中添加：

```css
.skills-menu {
  position: relative;
}

.skills-menu__trigger {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  background: transparent;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  color: var(--text-primary);
}

.skills-menu__trigger:hover {
  background: var(--bg-hover);
}

.skills-menu__dropdown {
  position: absolute;
  top: 100%;
  right: 0;
  margin-top: 4px;
  min-width: 200px;
  background: var(--bg-surface);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  box-shadow: var(--shadow-lg);
  z-index: 100;
  overflow: hidden;
}

.skills-menu__item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 10px 14px;
  background: transparent;
  border: none;
  cursor: pointer;
  font-size: 14px;
  color: var(--text-primary);
  text-align: left;
}

.skills-menu__item:hover {
  background: var(--bg-hover);
}

.skills-menu__divider {
  height: 1px;
  background: var(--border-color);
  margin: 4px 0;
}

.skills-menu__hint {
  padding: 8px 14px;
  font-size: 12px;
  color: var(--text-secondary);
}

.skills-menu__item .arrow {
  margin-left: auto;
  color: var(--text-secondary);
}
```

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/components/skills-menu.tsx apps/web/src/index.css
git commit -m "feat(web): add SkillsMenu component"
```

---

## Task 7: Web - 修改 Header 添加技能菜单

**Files:**
- Modify: `apps/web/src/App.tsx`

- [ ] **Step 1: 修改 App.tsx 添加技能菜单按钮**

在 header 区域添加技能菜单按钮：

```typescript
import { SkillsMenu } from "./components/skills-menu";

// 在 App 组件的 return 中，找到 main-panel__header，添加技能菜单按钮
<header className="main-panel__header">
  <div>
    <p className="eyebrow">Chat workspace</p>
    <h2 className="main-panel__title">{activeThreadSummary?.title ?? "Web Chat"}</h2>
  </div>
  <div className="header-actions">
    <SkillsMenu />
  </div>
  <p className="main-panel__meta">
    {activeThread ? `${activeThread.timeline.length} turn${activeThread.timeline.length === 1 ? "" : "s"}` : "Threaded assistant workspace"}
  </p>
</header>
```

- [ ] **Step 2: 添加 header-actions 样式**

在 index.css 中添加：

```css
.header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
```

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/App.tsx apps/web/src/index.css
git commit -m "feat(web): add SkillsMenu to header"
```

---

## Task 8: Web - 创建 SkillsPage

**Files:**
- Create: `apps/web/src/pages/skills-page.tsx`
- Modify: `apps/web/src/App.tsx`

- [ ] **Step 1: 创建 SkillsPage 组件**

```typescript
import { useEffect } from "react";
import { useSessionStore } from "../store/session-store";

export function SkillsPage() {
  const skills = useSessionStore((state) => state.skills);
  const skillsLoading = useSessionStore((state) => state.skillsLoading);
  const skillsError = useSessionStore((state) => state.skillsError);
  const fetchSkills = useSessionStore((state) => state.fetchSkills);
  const activeThreadId = useSessionStore((state) => state.activeThreadId);
  const setActiveThreadId = useSessionStore((state) => state.setActiveThreadId);

  useEffect(() => {
    fetchSkills();
  }, [fetchSkills]);

  const handleBack = () => {
    window.history.pushState(null, "", "/");
  };

  const handleExecuteSkill = (skillName: string) => {
    // 发送 skill 消息到当前线程
    if (!activeThreadId) {
      // 如果没有活动线程，创建新线程
      window.history.pushState(null, "", "/");
      return;
    }
    // 发送 /skill-name 作为用户消息
    // 这里需要调用 composer 的提交逻辑
    window.history.pushState(null, "", "/");
  };

  const getSkillIcon = (skill: any) => {
    return skill.interface?.iconSmall || skill.interface?.iconLarge || "📦";
  };

  const getSkillDisplayName = (skill: any) => {
    return skill.interface?.displayName || skill.name;
  };

  const getSkillDescription = (skill: any) => {
    return skill.description || skill.interface?.shortDescription || "";
  };

  if (skillsLoading) {
    return (
      <div className="skills-page">
        <div className="skills-page__loading">加载技能中...</div>
      </div>
    );
  }

  if (skillsError) {
    return (
      <div className="skills-page">
        <div className="skills-page__error">{skillsError}</div>
      </div>
    );
  }

  return (
    <div className="skills-page">
      <header className="skills-page__header">
        <button className="back-button" onClick={handleBack}>
          ← 返回
        </button>
        <h1>技能管理</h1>
      </header>
      
      <div className="skills-page__content">
        {skills.length === 0 ? (
          <div className="skills-page__empty">暂无可用技能</div>
        ) : (
          skills.map((cwdEntry) => (
            <div key={cwdEntry.cwd} className="skills-page__group">
              <h2 className="skills-page__cwd">{cwdEntry.cwd}</h2>
              <div className="skills-page__list">
                {cwdEntry.skills.map((skill) => (
                  <button
                    key={skill.name}
                    className="skill-card"
                    onClick={() => handleExecuteSkill(skill.name)}
                  >
                    <span className="skill-card__icon">{getSkillIcon(skill)}</span>
                    <div className="skill-card__info">
                      <span className="skill-card__name">{getSkillDisplayName(skill)}</span>
                      <span className="skill-card__desc">{getSkillDescription(skill)}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: 添加 SkillsPage 样式**

在 index.css 中添加：

```css
.skills-page {
  padding: 20px;
  max-width: 800px;
  margin: 0 auto;
}

.skills-page__header {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 24px;
}

.skills-page__header h1 {
  font-size: 20px;
  font-weight: 600;
}

.back-button {
  padding: 8px 16px;
  background: transparent;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
}

.back-button:hover {
  background: var(--bg-hover);
}

.skills-page__loading,
.skills-page__error,
.skills-page__empty {
  padding: 40px;
  text-align: center;
  color: var(--text-secondary);
}

.skills-page__cwd {
  font-size: 14px;
  color: var(--text-secondary);
  margin-bottom: 12px;
}

.skills-page__list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 24px;
}

.skill-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  background: var(--bg-surface);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  cursor: pointer;
  text-align: left;
  transition: border-color 0.2s;
}

.skill-card:hover {
  border-color: var(--accent-color);
}

.skill-card__icon {
  font-size: 24px;
}

.skill-card__info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.skill-card__name {
  font-size: 15px;
  font-weight: 500;
  color: var(--text-primary);
}

.skill-card__desc {
  font-size: 13px;
  color: var(--text-secondary);
}
```

- [ ] **Step 3: 修改 App.tsx 添加路由**

在 App.tsx 中添加 skills 路由：

```typescript
import { SkillsPage } from "./pages/skills-page";

type Route = { type: "home" } | { type: "logs" } | { type: "skills" };

// 在 useState 初始化中添加：
const [route, setRoute] = useState<Route>(() => {
  const path = window.location.pathname;
  if (path === "/logs") return { type: "logs" };
  if (path === "/skills") return { type: "skills" };
  return { type: "home" };
});

// 在 popstate listener 中添加：
if (path === "/logs") {
  setRoute({ type: "logs" });
} else if (path === "/skills") {
  setRoute({ type: "skills" });
} else {
  setRoute({ type: "home" });
}

// 在 navigate 函数中添加：
if (path === "/skills") {
  setRoute({ type: "skills" });
}

// 添加 early return：
if (route.type === "skills") {
  return <SkillsPage />;
}
```

- [ ] **Step 4: Commit**

```bash
git add apps/web/src/pages/skills-page.tsx apps/web/src/App.tsx apps/web/src/index.css
git commit -m "feat(web): add SkillsPage component"
```

---

## Task 9: Web - Composer 支持斜杠命令

**Files:**
- Modify: `apps/web/src/components/composer.tsx`

- [ ] **Step 1: 修改 Composer 支持斜杠命令**

```typescript
import { useState, useEffect, useRef } from "react";
import { useSessionStore } from "../store/session-store";

type ComposerProps = {
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
  onSubmit: () => void;
};

export function Composer({ value, disabled, onChange, onSubmit }: ComposerProps) {
  const [showSkills, setShowSkills] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const skills = useSessionStore((state) => state.skills);
  
  // 当输入 / 时显示技能列表
  useEffect(() => {
    if (value.startsWith("/") && value.length > 1) {
      setShowSkills(true);
      setSelectedIndex(0);
    } else if (value === "/") {
      setShowSkills(true);
      setSelectedIndex(0);
    } else {
      setShowSkills(false);
    }
  }, [value]);

  // 获取匹配的 skills
  const getMatchingSkills = () => {
    const query = value.slice(1).toLowerCase();
    const allSkills = skills.flatMap((cwd) => cwd.skills);
    if (!query) return allSkills;
    return allSkills.filter(
      (skill) =>
        skill.name.toLowerCase().includes(query) ||
        skill.description?.toLowerCase().includes(query)
    );
  };

  const matchingSkills = getMatchingSkills();

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" && showSkills && matchingSkills.length > 0) {
      e.preventDefault();
      setSelectedIndex((i) => Math.min(i + 1, matchingSkills.length - 1));
    } else if (e.key === "ArrowUp" && showSkills && matchingSkills.length > 0) {
      e.preventDefault();
      setSelectedIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && showSkills && matchingSkills.length > 0 && !e.shiftKey) {
      e.preventDefault();
      selectSkill(matchingSkills[selectedIndex].name);
    } else if (e.key === "Escape" && showSkills) {
      setShowSkills(false);
    } else if (e.key === "Enter" && !e.shiftKey && !disabled) {
      e.preventDefault();
      onSubmit();
    }
  };

  const selectSkill = (skillName: string) => {
    onChange(`/${skillName}`);
    setShowSkills(false);
    inputRef.current?.focus();
  };

  return (
    <div className="composer">
      {showSkills && matchingSkills.length > 0 && (
        <div className="composer__skills-dropdown">
          <div className="composer__skills-header">可用技能：</div>
          <div className="composer__skills-list">
            {matchingSkills.map((skill, index) => (
              <button
                key={skill.name}
                className={`composer__skill-item ${index === selectedIndex ? "selected" : ""}`}
                onClick={() => selectSkill(skill.name)}
              >
                <span className="name">/{skill.name}</span>
                <span className="desc">{skill.description || skill.interface?.shortDescription}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="composer__input-wrapper">
        <textarea
          ref={inputRef}
          className="composer__input"
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="输入消息... 输入 / 查看可用技能"
          rows={1}
        />
        <button
          className="composer__submit"
          disabled={disabled || !value.trim()}
          onClick={onSubmit}
        >
          ↩
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: 添加 Composer 样式**

在 index.css 中添加：

```css
.composer {
  position: relative;
}

.composer__skills-dropdown {
  position: absolute;
  bottom: 100%;
  left: 0;
  right: 0;
  margin-bottom: 8px;
  background: var(--bg-surface);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  box-shadow: var(--shadow-lg);
  max-height: 200px;
  overflow-y: auto;
}

.composer__skills-header {
  padding: 8px 12px;
  font-size: 12px;
  color: var(--text-secondary);
  border-bottom: 1px solid var(--border-color);
}

.composer__skills-list {
  padding: 4px;
}

.composer__skill-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
  width: 100%;
  padding: 8px 12px;
  background: transparent;
  border: none;
  cursor: pointer;
  text-align: left;
  border-radius: 4px;
}

.composer__skill-item:hover,
.composer__skill-item.selected {
  background: var(--bg-hover);
}

.composer__skill-item .name {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary);
}

.composer__skill-item .desc {
  font-size: 12px;
  color: var(--text-secondary);
}

.composer__input-wrapper {
  display: flex;
  gap: 8px;
  align-items: flex-end;
}

.composer__input {
  flex: 1;
  padding: 12px;
  background: var(--bg-surface);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  font-size: 14px;
  color: var(--text-primary);
  resize: none;
  min-height: 44px;
  max-height: 200px;
}

.composer__input:focus {
  outline: none;
  border-color: var(--accent-color);
}

.composer__submit {
  padding: 10px 16px;
  background: var(--accent-color);
  border: none;
  border-radius: 8px;
  color: white;
  cursor: pointer;
  font-size: 16px;
}

.composer__submit:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
```

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/components/composer.tsx apps/web/src/index.css
git commit -m "feat(web): add slash command support in composer"
```

---

## Task 10: 集成测试

**Files:**
- 测试所有新建和修改的文件

- [ ] **Step 1: 运行类型检查**

```bash
npm run build
```

确保没有 TypeScript 错误。

- [ ] **Step 2: 运行应用**

```bash
npm run dev
```

验证：
1. Header 中显示技能菜单按钮
2. 点击技能菜单可以跳转到技能管理页面
3. 技能管理页面显示可用的 skills
4. Composer 中输入 / 显示技能列表
5. 选择技能后填充输入框

- [ ] **Step 3: Commit**

```bash
git add .
git commit -m "feat: complete skills support implementation"
```

---

## 总结

完成所有任务后，应用将支持：

1. ✅ Header 中的技能菜单按钮
2. ✅ 点击跳转到技能管理页面 `/skills`
3. ✅ 技能管理页面显示所有可用 skills（按 cwd 分组）
4. ✅ Composer 中输入 `/` 显示可用技能列表
5. ✅ 选择技能后填充输入框

**Plan complete and saved to `docs/superpowers/plans/2026-04-06-skills-support-implementation.md`. Two execution options:**

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

Which approach?
