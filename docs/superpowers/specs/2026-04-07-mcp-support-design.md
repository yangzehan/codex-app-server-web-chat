# MCP 功能集成设计

**Date:** 2026-04-07
**Status:** Approved

## 概述

集成 codex app-server 的 MCP (Model Context Protocol) 功能，在 WebChat 中提供 MCP 服务器管理和命令支持。

## 功能需求

1. **MCP 管理页面** - 在 Skills 按钮旁边增加 MCP 按钮，可跳转到 MCP 管理页面，支持搜索、卡片展示
2. **MCP 详情页面** - 点击 MCP 卡片进入详情，展示完整的 MCP 元信息
3. **命令联想** - 在聊天输入框支持 `/` 触发命令联想，支持 `/mcp` 命令
4. **消息处理** - 用户输入 `/mcp` 后，拦截请求并展示 MCP 列表卡片

## 后端 API (BFF)

### GET /api/mcp

调用 app-server 的 `mcpServerStatus/list` 方法。

**响应：**

```typescript
type McpServerStatus = {
  name: string;
  tools: { [key: string]: Tool };
  resources: Array<Resource>;
  resourceTemplates: Array<ResourceTemplate>;
  authStatus: McpAuthStatus;
};

type McpAuthStatus = "unauthenticated" | "authenticating" | "authenticated" | "error";
```

## 前端架构

### 1. Store 扩展

在 `apps/web/src/store/session-store.ts` 中添加：

```typescript
mcps: McpServerStatus[];
mcpsLoading: boolean;
mcpsError: string | null;
fetchMcps(): Promise<void>;
```

### 2. 命令模块

创建 `apps/web/src/lib/commands.ts`：

```typescript
interface Command {
  name: string;
  description: string;
}

export const commands: Command[] = [
  { name: "mcp", description: "Show MCP servers list" },
];
```

### 3. Composer 命令联想

- 监听输入框 `/` 字符
- 显示匹配的命令下拉菜单
- 选择命令后自动补全完整命令

### 4. MCP 列表卡片

- 在 timeline 中添加 McpListCard 组件
- 展示 MCP 服务器名称和状态

## 页面设计

### MCP 页面 (`/mcp`)

- 顶部返回按钮 + 标题 "MCP 服务器"
- 搜索框过滤 MCP 服务器
- 卡片网格展示，每个卡片显示：
  - 服务器名称
  - 状态指示器（已连接/未连接/认证中）
  - 工具数量 badge
  - 资源数量 badge

### MCP 详情页面 (`/mcp/:serverName`)

- 服务器名称和认证状态
- Tools 列表（名称、描述）
- Resources 列表
- Resource Templates 列表

## 路由配置

```typescript
type Route = 
  | { type: "home" }
  | { type: "logs" }
  | { type: "skills" }
  | { type: "skillDetail"; skillName: string; cwd: string }
  | { type: "mcp" }
  | { type: "mcpDetail"; serverName: string };
```

## 实现计划

1. **后端** - 添加 MCP 路由和类型定义
2. **Store** - 扩展 session-store 添加 MCP 状态
3. **MCP Menu** - 创建 McpMenu 组件
4. **MCP 页面** - 创建 MCP 列表和详情页面
5. **命令模块** - 创建 commands.ts 和命令联想功能
6. **Composer 拦截** - 处理 `/mcp` 命令消息
7. **MCP 列表卡片** - 在 timeline 中展示 MCP 列表
8. **路由集成** - 更新 App.tsx 路由配置
9. **样式** - 添加 MCP 页面样式

## UI 样式规范

- 卡片网格使用 CSS Grid，响应式布局
- 卡片使用圆角边框，hover 状态有轻微阴影
- 状态指示器使用圆点颜色（绿色=已连接，灰色=未连接，黄色=认证中）
- 主题色使用现有 ChatGPT 风格配色
