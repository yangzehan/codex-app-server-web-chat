# Account 页面完善设计

## Overview

完善 `/account` 页面，提供完整的账户信息展示、API 速率限制、积分余额和 API Key 管理功能。

## Design Style

采用卡片式单页布局，与现有的 MCP/Plugins 页面风格保持一致。

## Page Structure

### 页面组成

```
┌─────────────────────────────────────────────────┐
│  ← Back              Account                    │
├─────────────────────────────────────────────────┤
│  [AccountCard]                                   │
│  [RateLimitCard]                                 │
│  [CreditsCard]                                   │
│  [ApiKeyCard] (仅 apiKey 类型显示)              │
└─────────────────────────────────────────────────┘
```

## Components

### 1. AccountCard

显示用户账户基本信息。

**未登录状态：**
- 显示 "Not logged in" 提示
- Login 按钮

**已登录状态 (chatgpt 类型)：**
- 头像 (avatarUrl)
- 名称 (name)
- 邮箱 (email)
- 账户类型: ChatGPT (planType)
- Logout 按钮

**已登录状态 (apiKey 类型)：**
- 账户类型: API Key
- Logout 按钮

### 2. RateLimitCard

显示 API 速率限制信息。

**数据来源：** `GetAccountRateLimitsResponse.rateLimits`

**显示内容：**
- 使用进度条 (usedPercent)
- 窗口时长 (windowDurationMins)
- 重置时间 (resetsAt) - 格式化为本地时间

**状态：**
- < 50%: 绿色
- 50-80%: 黄色
- > 80%: 红色

### 3. CreditsCard

显示积分余额信息。

**数据来源：** `rateLimits.credits`

**显示内容：**
- 是否有积分 (hasCredits)
- 是否无限 (unlimited)
- 余额 (balance)

**状态显示：**
- 有限: 显示余额数值
- 无限: 显示 "无限" 标签

### 4. ApiKeyCard

**显示条件：** 仅当 `account.type === "apiKey"` 时显示

**显示内容：**
- API Key (部分隐藏，如 `sk-xxxx...xxxx`)
- 复制按钮
- 重新生成按钮 (TODO: 暂不实现)

## Data Flow

```
codex app-server
    │
    ├─ account/read → GetAccountResponse
    │   └─ account: { type, email?, planType?, name? }
    │
    └─ account/rateLimits → GetAccountRateLimitsResponse
        └─ rateLimits: { usedPercent, windowDurationMins, resetsAt, credits }
```

## API Endpoints

| 方法 | 端点 | 说明 |
|------|------|------|
| GET | /api/account | 获取账户信息 |
| GET | /api/account/rateLimits | 获取速率限制和积分信息 |
| POST | /api/account/logout | 登出 |

## Files to Modify

- `apps/web/src/pages/account-page.tsx` - 重写主页面
- `apps/web/src/components/account-status.tsx` - 保留或重构
- `apps/web/src/lib/api.ts` - 添加 rateLimits API 调用

## Files to Create

- `apps/web/src/components/account-card.tsx` - 账户信息卡片
- `apps/web/src/components/rate-limit-card.tsx` - 速率限制卡片
- `apps/web/src/components/credits-card.tsx` - 积分余额卡片
- `apps/web/src/components/api-key-card.tsx` - API Key 卡片

## Implementation Order

1. 添加 rateLimits API 到 api.ts
2. 创建 RateLimitCard 组件
3. 创建 CreditsCard 组件
4. 创建 AccountCard 组件
5. 创建 ApiKeyCard 组件
6. 重写 AccountPage 整合所有卡片
7. 添加样式
8. 测试验证
