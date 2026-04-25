# Plugin/Account Page Routing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Integrate PluginsPage and AccountPage into the app router and add navigation to access them from the UI.

**Architecture:** Add two new routes (`/plugins`, `/account`) to App.tsx following the existing page rendering pattern. Add menu buttons in the header to access these pages.

**Tech Stack:** React Router (URL-based routing via window.location.pathname), existing page components

---

## File Structure

**Files to modify:**
- `apps/web/src/App.tsx` - Add route handling and imports for PluginsPage, AccountPage
- `apps/web/src/components/header-actions.tsx` (create if needed) - Or add buttons to existing header area

---

## Task 1: Add Route Handling in App.tsx

**Files:**
- Modify: `apps/web/src/App.tsx:32` - Add route types
- Modify: `apps/web/src/App.tsx:97-102` - Add route matching
- Modify: `apps/web/src/App.tsx:128-147` - Add page renders
- Modify: `apps/web/src/App.tsx:26-27` - Add imports

- [ ] **Step 1: Update Route type to include plugins and account**

```typescript
// apps/web/src/App.tsx line ~32
type Route = { type: "home" } | { type: "logs" } | { type: "skills" } | { type: "skillDetail"; skillName: string; cwd: string } | { type: "mcp" } | { type: "mcpDetail"; serverName: string } | { type: "plugins" } | { type: "account" };
```

- [ ] **Step 2: Add imports for PluginsPage and AccountPage**

```typescript
// apps/web/src/App.tsx line ~26-27 (add after existing imports)
import { PluginsPage } from "./pages/plugins-page";
import { AccountPage } from "./pages/account-page";
```

- [ ] **Step 3: Update currentPage matching logic**

```typescript
// apps/web/src/App.tsx line ~97-102 (replace existing)
const currentPage = path === "/logs" ? "logs"
  : path === "/skills" ? "skills"
  : path === "/mcp" ? "mcp"
  : path === "/plugins" ? "plugins"
  : path === "/account" ? "account"
  : path.match(/^\/skills\/(.+)\/(.+)$/) ? "skillDetail"
  : path.match(/^\/mcp\/(.+)$/) ? "mcpDetail"
  : "home";
```

- [ ] **Step 4: Add page renders**

```typescript
// apps/web/src/App.tsx line ~147 (add after mcpDetail check, before "home" page render)
if (currentPage === "plugins") {
  return <PluginsPage />;
}

if (currentPage === "account") {
  return <AccountPage />;
}
```

- [ ] **Step 5: Run dev server and verify build**

Run: `npm run dev -w apps/web`
Expected: No TypeScript errors

---

## Task 2: Add Navigation Buttons

**Files:**
- Modify: `apps/web/src/App.tsx:370-378` - Add buttons to header-actions div

- [ ] **Step 1: Add navigation buttons in header**

In the `header-actions` div, add two new buttons:

```typescript
<button
  className="header-action-btn"
  onClick={() => navigate("/plugins")}
  title="Plugins"
>
  Plugins
</button>
<button
  className="header-action-btn"
  onClick={() => navigate("/account")}
  title="Account"
>
  Account
</button>
```

Place them after the existing SkillsMenu and before ArchiveMenu (or in a logical position).

- [ ] **Step 2: Verify buttons render correctly**

Run: `agent-browser open http://localhost:5173` and take screenshot

- [ ] **Step 3: Test /plugins navigation**

Click Plugins button, verify URL changes to /plugins and page renders

- [ ] **Step 4: Test /account navigation**

Click Account button, verify URL changes to /account and page renders

---

## Task 3: Commit and Create PR

- [ ] **Step 1: Stage and commit changes**

```bash
git add apps/web/src/App.tsx
git commit -m "feat: add /plugins and /account routes (issue #40)

- Add PluginsPage and AccountPage imports
- Add route matching for /plugins and /account paths
- Add navigation buttons to header"
```

- [ ] **Step 2: Push branch**

```bash
git push -u origin feature/issue-40-plugins-account-page-routing
```

- [ ] **Step 3: Create PR**

Use GitHub MCP or CLI to create PR with:
- Title: "feat: integrate Plugins and Account pages into router (issue #40)"
- Body: References issue #43

---

## Self-Review Checklist

- [ ] Route type includes "plugins" and "account" variants
- [ ] currentPage matching handles /plugins and /account paths
- [ ] Page renders return <PluginsPage /> and <AccountPage />
- [ ] Navigation buttons call navigate("/plugins") and navigate("/account")
- [ ] TypeScript compiles without errors
- [ ] Browser test confirms pages load correctly
