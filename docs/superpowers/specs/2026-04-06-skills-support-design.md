# Skills 支持设计文档

## 概述

为 WebChat 应用添加 skills 支持，使用户能够：
1. 在 Composer 中通过斜杠命令 `/skill-name` 快速执行 skills
2. 在技能管理页面查看所有可用 skills 并执行

## 架构

### 分层

```
┌─────────────────────────────────────────────────────────┐
│                        Web (React)                       │
│  ┌──────────┐  ┌──────────────┐  ┌─────────────────┐   │
│  │ Header   │  │ SkillsMenu   │  │ SkillsPage      │   │
│  │ +按钮    │  │ 下拉菜单     │  │ 技能管理页面    │   │
│  └──────────┘  └──────────────┘  └─────────────────┘   │
│         │              │               │               │
│         └──────────────┴───────────────┘               │
│                        │                                │
│              ┌─────────▼─────────┐                     │
│              │   SessionStore    │                     │
│              │   + skills state  │                     │
│              └─────────┬─────────┘                     │
└────────────────────────┼────────────────────────────────┘
                         │
┌────────────────────────┼────────────────────────────────┐
│                        │           BFF (Fastify)       │
│              ┌─────────▼─────────┐                     │
│              │  SessionAdapter   │                     │
│              │   + listSkills()  │                     │
│              └─────────┬─────────┘                     │
│                        │                                │
│              ┌─────────▼─────────┐                     │
│              │  /api/skills 路由  │                     │
│              └────────────────────┘                     │
└─────────────────────────────────────────────────────────┘
                         │
┌────────────────────────┼────────────────────────────────┐
│                        │      codex app-server          │
│              ┌─────────▼─────────┐                     │
│              │   JSON-RPC:       │                     │
│              │   skills/list     │                     │
│              └────────────────────┘                     │
└─────────────────────────────────────────────────────────┘
```

## API 设计

### BFF 端点

#### GET /api/skills

返回所有可用 skills。

**响应：**

```typescript
type SkillsListResponse = {
  data: Array<{
    cwd: string;
    skills: Array<{
      name: string;
      description: string;
      shortDescription?: string;
      interface?: {
        displayName?: string;
        shortDescription?: string;
        iconSmall?: string;
        iconLarge?: string;
        brandColor?: string;
        defaultPrompt?: string;
      };
      path: string;
      scope: "global" | "user" | "project";
      enabled: boolean;
    }>;
    errors: Array<{
      message: string;
    }>;
  }>;
};
```

**示例响应：**

```json
{
  "data": [
    {
      "cwd": "/home/yzh/project",
      "skills": [
        {
          "name": "commit",
          "description": "Create a git commit",
          "shortDescription": "Create a git commit",
          "interface": {
            "displayName": "Commit",
            "iconSmall": "commit-icon"
          },
          "path": "/home/yzh/.claude/skills/commit",
          "scope": "user",
          "enabled": true
        }
      ],
      "errors": []
    }
  ]
}
```

## 前端设计

### Header 修改

在 App 标题下方增加技能菜单按钮：

```
┌────────────────────────────────────────────────────────┐
│  ≡  WebChat                              [New Thread]  │
│                                    [⚡ Skills]          │
└────────────────────────────────────────────────────────┘
```

### 技能菜单 (SkillsMenu)

点击 Skills 按钮展开下拉菜单：

```
┌─────────────────────────────┐
│ ⚡ 技能管理                 →│
├─────────────────────────────┤
│    查看所有可用技能         │
└─────────────────────────────┘
```

### 技能管理页面 (SkillsPage)

路径：`/skills`

```
┌────────────────────────────────────────────────────────┐
│ ← 返回                                              │
│                                                        │
│  可用技能                                            │
│  ─────────────────────────────────────────────────   │
│                                                        │
│  [📦] Commit                                          │
│       创建 git commit                                 │
│                                                        │
│  [📦] PR Review                                       │
│       代码审查                                        │
│                                                        │
│  [📦] Hookify                                         │
│       配置 hookify 规则                               │
│                                                        │
└────────────────────────────────────────────────────────┘
```

每个 skill 卡片：
- 显示 icon（从 `interface.iconSmall` 或默认图标）
- 显示名称（从 `interface.displayName` 或 `name`）
- 显示描述（从 `description` 或 `interface.shortDescription`）
- 点击执行 skill（直接发送 `/skill-name` 到当前线程）

### Composer 修改

在输入框中输入 `/` 时，显示可用 skills 列表：

```
┌────────────────────────────────────────────────────────┐
│ 你正在和 Codex AI 聊天                                  │
├────────────────────────────────────────────────────────┤
│  /commit                                          ↩    │
├────────────────────────────────────────────────────────┤
│  可用技能：                                            │
│  ────────                                            │
│  • commit - 创建 git commit                           │
│  • pr-review - 代码审查                                │
│  • hookify - 配置 hookify                             │
└────────────────────────────────────────────────────────┘
```

### SessionStore 状态

```typescript
type SkillsState = {
  skills: SkillsListResponse["data"];
  loading: boolean;
  error: string | null;
};
```

## 实现步骤

### Phase 1: BFF 层

1. 在 `packages/shared/src/protocol.ts` 添加 skill 相关类型导出
2. 在 `session-adapter.ts` 添加 `listSkills()` 方法
3. 创建 `routes/skills.ts` 注册 `/api/skills` 路由

### Phase 2: 前端基础

1. 在 `session-store.ts` 添加 skills 状态和 fetch 方法
2. 创建 `components/skills-menu.tsx` 技能菜单组件
3. 修改 `header.tsx` 增加技能菜单按钮
4. 创建 `pages/skills-page.tsx` 技能管理页面
5. 添加路由配置

### Phase 3: Composer 集成

1. 修改 `composer.tsx` 检测 `/` 前缀
2. 实现 skills 自动补全下拉
3. 处理 skill 执行逻辑

## 数据流

1. **加载 skills**：页面加载时从 `/api/skills` 获取并缓存
2. **执行 skill**：用户选择 skill → 发送 `/skill-name` 作为用户消息 → 走正常 turn 流程
3. **实时更新**：BFF 订阅 `skills/changed` 通知，推送 SSE 到前端刷新

## 错误处理

- Skills 加载失败：显示空状态，提示"无法加载技能列表"
- Skill 执行失败：通过正常的 error 卡片展示
- 无权限：显示提示信息

## 验收标准

1. ✅ 点击技能菜单按钮可跳转到技能管理页面
2. ✅ 技能管理页面显示所有可用 skills
3. ✅ 点击 skill 卡片执行 skill（发送消息到当前线程）
4. ✅ Composer 中输入 `/` 显示可用 skills 列表
5. ✅ 技能列表正确按 cwd 分组显示

## 未来扩展

- Skill 参数表单（需要用户输入的 skill）
- Skill 配置页面
- Skill 执行进度展示
- 实时 skill 列表刷新
