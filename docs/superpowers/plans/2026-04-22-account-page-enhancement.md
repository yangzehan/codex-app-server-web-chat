# Account 页面完善实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 完善 /account 页面，显示账户信息、API速率限制、积分余额和API Key管理功能

**Architecture:** 采用卡片式单页布局，新增独立的卡片组件，重写 AccountPage 整合所有卡片

**Tech Stack:** React (apps/web), TypeScript, CSS

---

## File Structure

### 新建文件
- `apps/web/src/components/account-card.tsx` - 账户信息卡片
- `apps/web/src/components/rate-limit-card.tsx` - 速率限制卡片
- `apps/web/src/components/credits-card.tsx` - 积分余额卡片
- `apps/web/src/components/api-key-card.tsx` - API Key 卡片

### 修改文件
- `apps/web/src/pages/account-page.tsx` - 重写主页面整合所有卡片
- `apps/web/src/lib/api.ts` - 添加 rateLimits API 调用
- `apps/web/src/components/account-status.tsx` - 删除或保留备用

---

## Task 1: 添加 RateLimits API

**Files:**
- Modify: `apps/web/src/lib/api.ts`

- [ ] **Step 1: 添加 getAccountRateLimits API 方法**

在 api.ts 中添加：

```typescript
export async function getAccountRateLimits(): Promise<unknown> {
  const response = await fetch("/api/account/rateLimits");
  return response.json();
}
```

- [ ] **Step 2: 添加 route handler 到 BFF**

检查 `apps/bff/src/routes/account.ts` 是否需要添加 rateLimits 路由。如果需要，添加：

```typescript
app.get("/api/account/rateLimits", async () => {
  // 需要检查 session-adapter 是否有对应方法
  // 可能需要添加 getAccountRateLimits 方法
});
```

**注意：** 先检查 codex app-server 是否支持 `account/rateLimits` JSON-RPC 方法。如果支持，在 session-adapter 添加对应方法。

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/lib/api.ts
git commit -m "feat: add getAccountRateLimits API"
```

---

## Task 2: 创建 RateLimitCard 组件

**Files:**
- Create: `apps/web/src/components/rate-limit-card.tsx`

- [ ] **Step 1: 创建 RateLimitCard 组件**

```tsx
interface RateLimitCardProps {
  usedPercent: number;
  windowDurationMins: number | null;
  resetsAt: number | null;
}

export function RateLimitCard({ usedPercent, windowDurationMins, resetsAt }: RateLimitCardProps) {
  const getProgressColor = (percent: number) => {
    if (percent < 50) return "green";
    if (percent < 80) return "yellow";
    return "red";
  };

  const formatResetsAt = (timestamp: number | null) => {
    if (!timestamp) return null;
    return new Date(timestamp * 1000).toLocaleTimeString();
  };

  return (
    <div className="rate-limit-card">
      <h3>API 速率限制</h3>
      <div className="rate-limit-card__progress">
        <div
          className={`rate-limit-card__bar rate-limit-card__bar--${getProgressColor(usedPercent)}`}
          style={{ width: `${Math.min(usedPercent, 100)}%` }}
        />
      </div>
      <div className="rate-limit-card__info">
        <span>已使用 {usedPercent}%</span>
        {windowDurationMins && <span>窗口: {windowDurationMins} 分钟</span>}
        {resetsAt && <span>重置时间: {formatResetsAt(resetsAt)}</span>}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: 添加基础样式**

在全局 CSS 中添加（参考 mcp-page 的样式）：

```css
.rate-limit-card {
  background: var(--card-background);
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 16px;
}

.rate-limit-card__progress {
  height: 8px;
  background: var(--background-secondary);
  border-radius: 4px;
  overflow: hidden;
  margin: 12px 0;
}

.rate-limit-card__bar {
  height: 100%;
  transition: width 0.3s ease;
}

.rate-limit-card__bar--green { background: #22c55e; }
.rate-limit-card__bar--yellow { background: #eab308; }
.rate-limit-card__bar--red { background: #ef4444; }

.rate-limit-card__info {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 14px;
  color: var(--text-secondary);
}
```

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/components/rate-limit-card.tsx
git commit -m "feat: add RateLimitCard component"
```

---

## Task 3: 创建 CreditsCard 组件

**Files:**
- Create: `apps/web/src/components/credits-card.tsx`

- [ ] **Step 1: 创建 CreditsCard 组件**

```tsx
interface CreditsCardProps {
  hasCredits: boolean;
  unlimited: boolean;
  balance: string | null;
}

export function CreditsCard({ hasCredits, unlimited, balance }: CreditsCardProps) {
  return (
    <div className="credits-card">
      <h3>积分余额</h3>
      <div className="credits-card__content">
        <div className="credits-card__status">
          {unlimited ? (
            <span className="credits-card__badge credits-card__badge--unlimited">无限</span>
          ) : hasCredits ? (
            <span className="credits-card__badge credits-card__badge--active">有积分</span>
          ) : (
            <span className="credits-card__badge credits-card__badge--empty">无积分</span>
          )}
        </div>
        {!unlimited && balance && (
          <div className="credits-card__balance">
            余额: {balance}
          </div>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: 添加样式**

```css
.credits-card {
  background: var(--card-background);
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 16px;
}

.credits-card__badge {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 16px;
  font-size: 12px;
  font-weight: 500;
}

.credits-card__badge--unlimited { background: #22c55e; color: white; }
.credits-card__badge--active { background: #3b82f6; color: white; }
.credits-card__badge--empty { background: #6b7280; color: white; }

.credits-card__balance {
  margin-top: 8px;
  font-size: 14px;
  color: var(--text-secondary);
}
```

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/components/credits-card.tsx
git commit -m "feat: add CreditsCard component"
```

---

## Task 4: 创建 AccountCard 组件

**Files:**
- Create: `apps/web/src/components/account-card.tsx`

- [ ] **Step 1: 创建 AccountCard 组件**

```tsx
interface AccountCardProps {
  type: "apiKey" | "chatgpt";
  email?: string;
  name?: string;
  avatarUrl?: string;
  planType?: string;
  onLogout: () => void;
}

export function AccountCard({ type, email, name, avatarUrl, planType, onLogout }: AccountCardProps) {
  return (
    <div className="account-card">
      <h3>账户信息</h3>
      <div className="account-card__content">
        {avatarUrl && (
          <img src={avatarUrl} alt="" className="account-card__avatar" />
        )}
        <div className="account-card__info">
          {name && <span className="account-card__name">{name}</span>}
          {email && <span className="account-card__email">{email}</span>}
          <span className="account-card__type">
            账户类型: {type === "chatgpt" ? `ChatGPT (${planType || "unknown"})` : "API Key"}
          </span>
        </div>
        <button onClick={onLogout} className="account-card__logout">
          Logout
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: 添加样式**

```css
.account-card {
  background: var(--card-background);
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 16px;
}

.account-card__content {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-top: 12px;
}

.account-card__avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
}

.account-card__info {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
}

.account-card__name {
  font-weight: 600;
  font-size: 16px;
}

.account-card__email {
  font-size: 14px;
  color: var(--text-secondary);
}

.account-card__type {
  font-size: 12px;
  color: var(--text-tertiary);
}

.account-card__logout {
  padding: 8px 16px;
  background: var(--color-destructive);
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
}
```

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/components/account-card.tsx
git commit -m "feat: add AccountCard component"
```

---

## Task 5: 创建 ApiKeyCard 组件

**Files:**
- Create: `apps/web/src/components/api-key-card.tsx`

- [ ] **Step 1: 创建 ApiKeyCard 组件**

```tsx
interface ApiKeyCardProps {
  apiKey: string | null;
}

export function ApiKeyCard({ apiKey }: ApiKeyCardProps) {
  const [copied, setCopied] = useState(false);

  const maskedKey = apiKey
    ? `${apiKey.slice(0, 8)}...${apiKey.slice(-4)}`
    : null;

  const handleCopy = async () => {
    if (apiKey) {
      await navigator.clipboard.writeText(apiKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (!apiKey) return null;

  return (
    <div className="api-key-card">
      <h3>API Key</h3>
      <div className="api-key-card__content">
        <code className="api-key-card__key">{maskedKey}</code>
        <div className="api-key-card__actions">
          <button onClick={handleCopy} className="api-key-card__btn">
            {copied ? "已复制!" : "复制"}
          </button>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: 添加样式**

```css
.api-key-card {
  background: var(--card-background);
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 16px;
}

.api-key-card__key {
  display: block;
  font-family: monospace;
  font-size: 14px;
  padding: 8px 12px;
  background: var(--background-secondary);
  border-radius: 4px;
  margin: 12px 0;
}

.api-key-card__actions {
  display: flex;
  gap: 8px;
}

.api-key-card__btn {
  padding: 6px 12px;
  background: var(--color-primary);
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
}
```

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/components/api-key-card.tsx
git commit -m "feat: add ApiKeyCard component"
```

---

## Task 6: 重写 AccountPage

**Files:**
- Modify: `apps/web/src/pages/account-page.tsx`

- [ ] **Step 1: 重写 AccountPage 组件**

```tsx
import { useEffect, useState } from "react";
import { getAccount, getAccountRateLimits, logoutAccount } from "../lib/api";
import { AccountCard } from "../components/account-card";
import { RateLimitCard } from "../components/rate-limit-card";
import { CreditsCard } from "../components/credits-card";
import { ApiKeyCard } from "../components/api-key-card";

type AccountType = "apiKey" | "chatgpt";

interface AccountData {
  type: AccountType;
  email?: string;
  name?: string;
  avatarUrl?: string;
  planType?: string;
}

interface RateLimitsData {
  usedPercent: number;
  windowDurationMins: number | null;
  resetsAt: number | null;
  credits: {
    hasCredits: boolean;
    unlimited: boolean;
    balance: string | null;
  };
}

export function AccountPage() {
  const [account, setAccount] = useState<AccountData | null>(null);
  const [rateLimits, setRateLimits] = useState<RateLimitsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [requiresOpenaiAuth, setRequiresOpenaiAuth] = useState(false);

  useEffect(() => {
    Promise.all([
      getAccount(),
      getAccountRateLimits(),
    ]).then(([accountData, rateLimitsData]: [any, any]) => {
      const acc = accountData.account;
      if (acc) {
        setAccount({
          type: acc.type,
          email: acc.email,
          name: acc.name,
          avatarUrl: acc.avatarUrl,
          planType: acc.planType,
        });
        setRequiresOpenaiAuth(accountData.requiresOpenaiAuth);
      }
      if (rateLimitsData.rateLimits) {
        const rl = rateLimitsData.rateLimits;
        setRateLimits({
          usedPercent: rl.primary?.usedPercent ?? 0,
          windowDurationMins: rl.primary?.windowDurationMins ?? null,
          resetsAt: rl.primary?.resetsAt ?? null,
          credits: rl.credits ?? { hasCredits: false, unlimited: false, balance: null },
        });
      }
      setLoading(false);
    }).catch(() => {
      setLoading(false);
    });
  }, []);

  const handleBack = () => {
    window.location.href = "/";
  };

  const handleLogin = async () => {
    const result: any = await logoutAccount();
    // loginAccount 返回 url，需要重定向
  };

  const handleLogout = async () => {
    await logoutAccount();
    setAccount(null);
  };

  if (loading) {
    return (
      <div className="account-page">
        <div className="account-page__loading">加载中...</div>
      </div>
    );
  }

  if (!account) {
    return (
      <div className="account-page">
        <header className="account-page__header">
          <button className="back-button" onClick={handleBack}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
            返回
          </button>
          <h1>Account</h1>
        </header>
        <div className="account-page__not-logged-in">
          <p>未登录</p>
          <button onClick={handleLogin} className="login-btn">Login</button>
        </div>
      </div>
    );
  }

  return (
    <div className="account-page">
      <header className="account-page__header">
        <button className="back-button" onClick={handleBack}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
          返回
        </button>
        <h1>Account</h1>
      </header>

      <div className="account-page__cards">
        <AccountCard
          type={account.type}
          email={account.email}
          name={account.name}
          avatarUrl={account.avatarUrl}
          planType={account.planType}
          onLogout={handleLogout}
        />

        {rateLimits && (
          <>
            <RateLimitCard
              usedPercent={rateLimits.usedPercent}
              windowDurationMins={rateLimits.windowDurationMins}
              resetsAt={rateLimits.resetsAt}
            />
            <CreditsCard
              hasCredits={rateLimits.credits.hasCredits}
              unlimited={rateLimits.credits.unlimited}
              balance={rateLimits.credits.balance}
            />
          </>
        )}

        {account.type === "apiKey" && (
          <ApiKeyCard apiKey={null} />
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: 添加页面样式**

```css
.account-page {
  padding: 16px;
  max-width: 600px;
  margin: 0 auto;
}

.account-page__header {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 24px;
}

.account-page__header h1 {
  font-size: 20px;
  font-weight: 600;
}

.account-page__loading,
.account-page__not-logged-in {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 48px;
  text-align: center;
  color: var(--text-secondary);
}

.login-btn {
  margin-top: 16px;
  padding: 10px 24px;
  background: var(--color-primary);
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
}
```

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/pages/account-page.tsx
git commit -m "feat: rewrite AccountPage with cards layout"
```

---

## Task 7: 检查 BFF 路由和 API

**Files:**
- Modify: `apps/bff/src/routes/account.ts`
- Modify: `apps/bff/src/app-server/session-adapter.ts`

- [ ] **Step 1: 检查 session-adapter 是否有 rateLimits 方法**

查看 session-adapter 是否有 `getAccountRateLimits` 方法。如果没有，需要添加：

```typescript
async getAccountRateLimits(): Promise<unknown> {
  return this.client.request("account/rateLimits", {});
}
```

- [ ] **Step 2: 检查/添加 BFF 路由**

在 `apps/bff/src/routes/account.ts` 中添加：

```typescript
app.get("/api/account/rateLimits", async () => {
  return adapter.getAccountRateLimits();
});
```

- [ ] **Step 3: Commit**

```bash
git add apps/bff/src/app-server/session-adapter.ts apps/bff/src/routes/account.ts
git commit -m "feat: add getAccountRateLimits to BFF"
```

---

## Task 8: 验证和测试

- [ ] **Step 1: 启动开发服务器**

```bash
npm run dev
```

- [ ] **Step 2: 使用 agent-browser 验证**

```bash
agent-browser --auto-connect open http://localhost:5173/account
```

- [ ] **Step 3: 检查页面渲染**

验证：
1. 返回按钮工作正常
2. 账户信息卡片正确显示（如果是登录状态）
3. 速率限制卡片显示正确
4. 积分卡片显示正确
5. API Key 卡片在 apiKey 类型时显示

---

## Implementation Complete

**Plan complete and saved to `docs/superpowers/plans/2026-04-22-account-page-enhancement.md`**

Two execution options:

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

Which approach?
