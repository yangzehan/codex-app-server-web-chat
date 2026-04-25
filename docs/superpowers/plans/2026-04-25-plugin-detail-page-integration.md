# Plugin Detail Page Integration Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Integrate "插件详情读取" capability - create plugin detail page that displays full plugin info when clicking a plugin card.

**Architecture:** Add route type and page component for plugin detail, wire through session store's fetchPluginDetail, update PluginsPage to navigate on card click.

**Tech Stack:** React, TypeScript, Zustand, ChatGPT-style dark theme

---

## File Structure

- **Create:** `apps/web/src/pages/plugin-detail-page.tsx`
- **Modify:** `apps/web/src/store/session-store.ts` (add fetchPluginDetail)
- **Modify:** `apps/web/src/App.tsx` (add route type and rendering)
- **Modify:** `apps/web/src/pages/plugins-page.tsx` (add click handler)

---

## Task 1: Add fetchPluginDetail to Session Store

**Files:**
- Modify: `apps/web/src/store/session-store.ts`

- [ ] **Step 1: Add PluginDetail import**

Find the protocol imports section in session-store.ts and add:
```typescript
import type { PluginDetail } from "@/../packages/shared/src/protocol";
```

- [ ] **Step 2: Add fetchPluginDetail to SessionState interface**

In the SessionState interface, add:
```typescript
fetchPluginDetail(marketplaceName: string, marketplacePath: string): Promise<PluginDetail>;
```

- [ ] **Step 3: Implement fetchPluginDetail**

Add to the session store implementation:
```typescript
async fetchPluginDetail(marketplaceName: string, marketplacePath: string): Promise<PluginDetail> {
  const response = await readPlugin(marketplaceName, marketplacePath);
  return response as PluginDetail;
}
```

- [ ] **Step 4: Verify readPlugin is imported**

Check that `readPlugin` is imported from `@/lib/api` at the top of session-store.ts. If not, add:
```typescript
import { readPlugin } from "@/lib/api";
```

---

## Task 2: Add pluginDetail Route to App.tsx

**Files:**
- Modify: `apps/web/src/App.tsx`

- [ ] **Step 1: Add pluginDetail to Route type**

Find the Route type definition and add:
```typescript
| { type: "pluginDetail"; marketplaceName: string; marketplacePath: string }
```

- [ ] **Step 2: Add route matching logic**

Find the route matching section (after mcpDetailMatch) and add:
```typescript
const pluginDetailMatch = path.match(/^\/plugins\/(.+)$/);
const pluginDetailParams = pluginDetailMatch
  ? (() => {
      const parts = decodeURIComponent(pluginDetailMatch[1]).split("/");
      const marketplaceName = parts[0];
      const marketplacePath = "/" + parts.slice(1).join("/");
      return { marketplaceName, marketplacePath };
    })()
  : null;
```

- [ ] **Step 3: Add pluginDetail page rendering**

Find the section where mcpDetail is rendered and add after it:
```typescript
if (currentPage === "pluginDetail" && pluginDetailParams) {
  return <PluginDetailPage marketplaceName={pluginDetailParams.marketplaceName} marketplacePath={pluginDetailParams.marketplacePath} />;
}
```

- [ ] **Step 4: Import PluginDetailPage**

Add to the imports from "./pages/*":
```typescript
import { PluginDetailPage } from "./pages/plugin-detail-page";
```

---

## Task 3: Create PluginDetailPage Component

**Files:**
- Create: `apps/web/src/pages/plugin-detail-page.tsx`

- [ ] **Step 1: Write the component**

```tsx
import { useEffect, useMemo } from "react";
import { useSessionStore } from "@/store/session-store";

interface PluginDetailPageProps {
  marketplaceName: string;
  marketplacePath: string;
}

export function PluginDetailPage({ marketplaceName, marketplacePath }: PluginDetailPageProps) {
  const pluginDetail = useSessionStore((state) => state.pluginDetail);
  const fetchPluginDetail = useSessionStore((state) => state.fetchPluginDetail);
  const clearPluginDetail = useSessionStore((state) => state.clearPluginDetail);

  useEffect(() => {
    fetchPluginDetail(marketplaceName, marketplacePath);
    return () => clearPluginDetail();
  }, [marketplaceName, marketplacePath, fetchPluginDetail, clearPluginDetail]);

  const handleBack = () => {
    window.location.href = "/plugins";
  };

  if (!pluginDetail) {
    return (
      <div className="plugin-detail-page">
        <header className="detail-header">
          <button className="back-button" onClick={handleBack} aria-label="Back">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M12.5 15L7.5 10L12.5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
          <span className="header-title">Loading...</span>
        </header>
        <div className="detail-content">
          <div className="loading-card">Loading plugin details...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="plugin-detail-page">
      <header className="detail-header">
        <button className="back-button" onClick={handleBack} aria-label="Back">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M12.5 15L7.5 10L12.5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
        <span className="header-title">{pluginDetail.summary.name}</span>
      </header>

      <main className="detail-content">
        {/* Basic Info Card */}
        <section className="detail-card">
          <h2 className="card-title">About</h2>
          <div className="info-item">
            <span className="info-label">Name</span>
            <span className="info-value">{pluginDetail.summary.name}</span>
          </div>
          {pluginDetail.description && (
            <div className="info-item">
              <span className="info-label">Description</span>
              <span className="info-value description">{pluginDetail.description}</span>
            </div>
          )}
          <div className="info-item">
            <span className="info-label">Marketplace</span>
            <span className="info-value secondary">{pluginDetail.marketplaceName}</span>
          </div>
          <div className="info-item">
            <span className="info-label">Path</span>
            <span className="info-value secondary path">{pluginDetail.marketplacePath}</span>
          </div>
        </section>

        {/* Skills Card */}
        {pluginDetail.skills.length > 0 && (
          <section className="detail-card">
            <h2 className="card-title">Skills</h2>
            <ul className="item-list">
              {pluginDetail.skills.map((skill, index) => (
                <li key={index} className="list-item">
                  <svg className="item-icon" width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <path d="M10 2L12.5 7.5L18 10L12.5 12.5L10 18L7.5 12.5L2 10L7.5 7.5L10 2Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  <span>{skill.name}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Apps Card */}
        {pluginDetail.apps.length > 0 && (
          <section className="detail-card">
            <h2 className="card-title">Apps</h2>
            <ul className="item-list">
              {pluginDetail.apps.map((app, index) => (
                <li key={index} className="list-item">
                  <svg className="item-icon" width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <rect x="3" y="3" width="14" height="14" rx="2" stroke="currentColor" strokeWidth="1.5"/>
                    <path d="M7 10H13M10 7V13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                  </svg>
                  <span>{app.name}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* MCP Servers Card */}
        {pluginDetail.mcpServers.length > 0 && (
          <section className="detail-card">
            <h2 className="card-title">MCP Servers</h2>
            <ul className="item-list">
              {pluginDetail.mcpServers.map((server, index) => (
                <li key={index} className="list-item">
                  <svg className="item-icon" width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <rect x="2" y="4" width="16" height="12" rx="2" stroke="currentColor" strokeWidth="1.5"/>
                    <path d="M6 8H14M6 12H10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                  </svg>
                  <span>{server}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}
```

- [ ] **Step 2: Add styles to index.css**

Add to `apps/web/src/index.css`:
```css
.plugin-detail-page {
  min-height: 100vh;
  background: #212121;
}

.detail-header {
  position: sticky;
  top: 0;
  height: 52px;
  background: #212121;
  display: flex;
  align-items: center;
  padding: 0 12px;
  gap: 12px;
  border-bottom: 0.5px solid rgba(255, 255, 255, 0.05);
}

.back-button {
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: none;
  border-radius: 8px;
  color: #ffffff;
  cursor: pointer;
}

.back-button:hover {
  background: rgba(255, 255, 255, 0.1);
}

.header-title {
  font-size: 18px;
  font-weight: 600;
  color: #ffffff;
}

.detail-content {
  max-width: 768px;
  margin: 0 auto;
  padding: 24px 12px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.detail-card {
  background: #303030;
  border-radius: 10px;
  padding: 20px;
}

.card-title {
  font-size: 16px;
  font-weight: 600;
  color: #ffffff;
  margin: 0 0 16px 0;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 12px;
}

.info-item:last-child {
  margin-bottom: 0;
}

.info-label {
  font-size: 14px;
  color: #afafaf;
}

.info-value {
  font-size: 16px;
  color: #ffffff;
}

.info-value.secondary {
  color: #afafaf;
}

.info-value.description {
  margin-top: 4px;
  line-height: 24px;
}

.info-value.path {
  font-family: monospace;
  font-size: 14px;
}

.item-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.list-item {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 16px;
  color: #ffffff;
  padding: 8px 0;
}

.item-icon {
  color: #afafaf;
  flex-shrink: 0;
}

.loading-card {
  background: #303030;
  border-radius: 10px;
  padding: 40px;
  text-align: center;
  color: #afafaf;
}
```

- [ ] **Step 3: Add pluginDetail and clearPluginDetail to session store**

In session-store.ts, add:
```typescript
pluginDetail: PluginDetail | null;
clearPluginDetail(): void;
```

And implement:
```typescript
clearPluginDetail() {
  this.pluginDetail = null;
}
```

In the fetchPluginDetail implementation, also set `this.pluginDetail = response`.

---

## Task 4: Update PluginsPage with Click Navigation

**Files:**
- Modify: `apps/web/src/pages/plugins-page.tsx`

- [ ] **Step 1: Add navigate to plugin detail on card click**

Find where plugin cards are rendered (the `plugins` grid section) and add onClick handler:

In the card's onClick or as a wrapper:
```typescript
const handlePluginClick = (marketplaceName: string, marketplacePath: string) => {
  window.location.href = `/plugins/${encodeURIComponent(marketplaceName + marketplacePath)}`;
};
```

Wrap the card div with onClick:
```tsx
<div
  className="plugin-card"
  onClick={() => handlePluginClick(plugin.marketplaceName, plugin.marketplacePath)}
  role="button"
  tabIndex={0}
  onKeyDown={(e) => e.key === "Enter" && handlePluginClick(plugin.marketplaceName, plugin.marketplacePath)}
>
```

---

## Task 5: Verify and Test

- [ ] **Step 1: Run dev server**

```bash
npm run dev -w apps/web
```

- [ ] **Step 2: Navigate to /plugins and click a plugin card**

Verify the detail page loads correctly.

- [ ] **Step 3: Click back button**

Verify navigation back to /plugins works.

---

## Implementation Order

1. Task 1: Session Store (add fetchPluginDetail)
2. Task 2: App.tsx (add route)
3. Task 3: PluginDetailPage (create component + styles)
4. Task 4: PluginsPage (add click navigation)
5. Task 5: Verify
