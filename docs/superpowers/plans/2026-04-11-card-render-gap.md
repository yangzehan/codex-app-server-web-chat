# Activity Card Render Gap Fix Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 修复 activity-panel.tsx 中缺少的 6 个卡片类型渲染，使所有定义的卡片类型都能正确显示

**Architecture:** 在 activity-panel.tsx 的 renderCard switch 语句中添加缺失的 6 个 case，导入对应的卡片组件

**Tech Stack:** React, TypeScript

---

### Task 1: 添加 mcpToolCall 卡片渲染

**Files:**
- Modify: `apps/web/src/components/activity-panel.tsx`

- [ ] **Step 1: 添加 McpToolCallCard import**

在 activity-panel.tsx 顶部添加:
```typescript
import { McpToolCallCard } from "./activity-cards/mcp-tool-call-card";
```

- [ ] **Step 2: 添加 mcpToolCall case 到 switch**

在 renderCard 函数的 switch 中添加:
```typescript
case "mcpToolCall":
  return <McpToolCallCard
    server={card.server}
    tool={card.tool}
    status={card.status}
    arguments={card.arguments}
    result={card.result}
    error={card.error}
    durationMs={card.durationMs}
  />;
```

- [ ] **Step 3: 验证编译**

Run: `npm run build -w apps/web 2>&1 | head -30`
Expected: 无 mcpToolCall 相关错误

- [ ] **Step 4: 提交**

```bash
git add apps/web/src/components/activity-panel.tsx
git commit -m "feat(web): add mcpToolCall card rendering to activity panel"
```

---

### Task 2: 添加 dynamicToolCall 卡片渲染

**Files:**
- Modify: `apps/web/src/components/activity-panel.tsx`

- [ ] **Step 1: 添加 DynamicToolCallCard import**

```typescript
import { DynamicToolCallCard } from "./activity-cards/dynamic-tool-call-card";
```

- [ ] **Step 2: 添加 dynamicToolCall case 到 switch**

```typescript
case "dynamicToolCall":
  return <DynamicToolCallCard
    tool={card.tool}
    status={card.status}
    arguments={card.arguments}
    success={card.success}
    durationMs={card.durationMs}
  />;
```

- [ ] **Step 3: 验证编译**

Run: `npm run build -w apps/web 2>&1 | head -30`
Expected: 无 dynamicToolCall 相关错误

- [ ] **Step 4: 提交**

```bash
git add apps/web/src/components/activity-panel.tsx
git commit -m "feat(web): add dynamicToolCall card rendering to activity panel"
```

---

### Task 3: 添加 collabAgentToolCall 卡片渲染

**Files:**
- Modify: `apps/web/src/components/activity-panel.tsx`

- [ ] **Step 1: 添加 CollabAgentCard import**

```typescript
import { CollabAgentCard } from "./activity-cards/collab-agent-card";
```

- [ ] **Step 2: 添加 collabAgentToolCall case 到 switch**

```typescript
case "collabAgentToolCall":
  return <CollabAgentCard
    tool={card.tool}
    status={card.status}
    senderThreadId={card.senderThreadId}
    receiverThreadIds={card.receiverThreadIds}
    prompt={card.prompt}
    model={card.model}
    reasoningEffort={card.reasoningEffort}
  />;
```

- [ ] **Step 3: 验证编译**

Run: `npm run build -w apps/web 2>&1 | head -30`
Expected: 无 collabAgentToolCall 相关错误

- [ ] **Step 4: 提交**

```bash
git add apps/web/src/components/activity-panel.tsx
git commit -m "feat(web): add collabAgentToolCall card rendering to activity panel"
```

---

### Task 4: 添加 webSearch 卡片渲染

**Files:**
- Modify: `apps/web/src/components/activity-panel.tsx`

- [ ] **Step 1: 添加 WebSearchCard import**

```typescript
import { WebSearchCard } from "./activity-cards/web-search-card";
```

- [ ] **Step 2: 添加 webSearch case 到 switch**

```typescript
case "webSearch":
  return <WebSearchCard
    query={card.query}
    action={card.action}
  />;
```

- [ ] **Step 3: 验证编译**

Run: `npm run build -w apps/web 2>&1 | head -30`
Expected: 无 webSearch 相关错误

- [ ] **Step 4: 提交**

```bash
git add apps/web/src/components/activity-panel.tsx
git commit -m "feat(web): add webSearch card rendering to activity panel"
```

---

### Task 5: 添加 imageView 卡片渲染

**Files:**
- Modify: `apps/web/src/components/activity-panel.tsx`

- [ ] **Step 1: 添加 ImageViewCard import**

```typescript
import { ImageViewCard } from "./activity-cards/image-view-card";
```

- [ ] **Step 2: 添加 imageView case 到 switch**

```typescript
case "imageView":
  return <ImageViewCard path={card.path} />;
```

- [ ] **Step 3: 验证编译**

Run: `npm run build -w apps/web 2>&1 | head -30`
Expected: 无 imageView 相关错误

- [ ] **Step 4: 提交**

```bash
git add apps/web/src/components/activity-panel.tsx
git commit -m "feat(web): add imageView card rendering to activity panel"
```

---

### Task 6: 添加 imageGeneration 卡片渲染

**Files:**
- Modify: `apps/web/src/components/activity-panel.tsx`

- [ ] **Step 1: 添加 ImageGenerationCard import**

```typescript
import { ImageGenerationCard } from "./activity-cards/image-generation-card";
```

- [ ] **Step 2: 添加 imageGeneration case 到 switch**

```typescript
case "imageGeneration":
  return <ImageGenerationCard
    status={card.status}
    revisedPrompt={card.revisedPrompt}
    result={card.result}
    savedPath={card.savedPath}
  />;
```

- [ ] **Step 3: 验证编译**

Run: `npm run build -w apps/web 2>&1 | head -30`
Expected: 无 imageGeneration 相关错误

- [ ] **Step 4: 提交**

```bash
git add apps/web/src/components/activity-panel.tsx
git commit -m "feat(web): add imageGeneration card rendering to activity panel"
```

---

### Task 7: 最终验证

- [ ] **Step 1: 运行完整构建**

Run: `npm run build 2>&1 | tail -20`
Expected: 无错误

- [ ] **Step 2: 运行测试**

Run: `npm test --workspaces --if-present 2>&1 | tail -30`
Expected: 所有测试通过

- [ ] **Step 3: 提交最终更改**

```bash
git add -A
git commit -m "chore: verify all 6 card types render correctly"
```

---

## 总结

完成此计划后，`activity-panel.tsx` 将渲染所有 13 种卡片类型：
- plan ✓
- reasoning ✓
- commandExecution ✓
- fileChange ✓
- error ✓
- fallback ✓
- mcpList ✓
- mcpToolCall ✓ (新增)
- dynamicToolCall ✓ (新增)
- collabAgentToolCall ✓ (新增)
- webSearch ✓ (新增)
- imageView ✓ (新增)
- imageGeneration ✓ (新增)
