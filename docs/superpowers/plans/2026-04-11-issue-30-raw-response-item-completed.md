# Issue #30: RawResponseItem Completed 通知支持实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在 event-normalizer.ts 中添加 `rawResponseItem/completed` 通知处理，支持将 RawResponseItem 投影为 activity card 并触发完成事件。

**Architecture:** `RawResponseItemCompletedNotification` 包含 `ResponseItem` 类型的 `item`，需要创建 `projectResponseItemToActivityCard` 函数将其转换为 `ActivityCardModel`。ResponseItem 与 ThreadItem 是不同的 union 类型，但有部分重叠的变体（如 `reasoning`）。

**Tech Stack:** TypeScript (BFF + Shared), JSON-RPC 通信

---

## 文件映射

### 需要修改的文件
- `packages/shared/src/protocol.ts` - 添加 RawResponseItemCompletedNotification 类型导入
- `packages/shared/src/normalization.ts` - 添加 projectResponseItemToActivityCard 函数
- `apps/bff/src/app-server/event-normalizer.ts` - 添加 rawResponseItem/completed case 处理

---

## Task 1: 添加类型导入到 Protocol

**Files:**
- Modify: `packages/shared/src/protocol.ts`

- [ ] **Step 1: 添加 RawResponseItemCompletedNotification 类型导入**

在 protocol.ts 末尾添加：

```typescript
export type RawResponseItemCompletedNotification =
  import("../../../exp/codex-app-server-scheam/v2/RawResponseItemCompletedNotification").RawResponseItemCompletedNotification;
```

- [ ] **Step 2: Commit**

```bash
git add packages/shared/src/protocol.ts
git commit -m "feat: add RawResponseItemCompletedNotification type to protocol"
```

---

## Task 2: 添加 ResponseItem 投影函数

**Files:**
- Modify: `packages/shared/src/normalization.ts`

- [ ] **Step 1: 添加 projectResponseItemToActivityCard 函数**

在 `projectThreadItemToActivityCard` 函数之后添加：

```typescript
/**
 * Project a ResponseItem to an ActivityCardModel.
 * ResponseItem is used in rawResponseItem/completed notifications.
 * Unlike ThreadItem, ResponseItem is a different union type with some overlapping variants.
 */
export function projectResponseItemToActivityCard(item: ResponseItem, itemId: string): ActivityCardModel | null {
  switch (item.type) {
    case "message":
      // message type contains content array, could be projected to text display
      // Currently returns null as there's no suitable card type for raw message
      return null;
    case "reasoning":
      return {
        id: itemId,
        kind: "reasoning",
        summary: item.summary,
        content: item.content ?? [],
      };
    case "local_shell_call":
      // Local shell call - project to commandExecution card
      return {
        id: itemId,
        kind: "commandExecution",
        command: item.action?.type === "shell" ? item.action.command : "",
        cwd: "",
        status: item.status === "completed" ? "completed" : "inProgress",
        output: "",
        exitCode: null,
        durationMs: null,
      };
    case "function_call":
      // Function call - project to fallback card with itemType
      return {
        id: itemId,
        kind: "fallback",
        itemType: "function_call",
      };
    case "image_generation_call":
      // Image generation call - project to imageGeneration card
      return {
        id: itemId,
        kind: "imageGeneration",
        status: item.status,
        revisedPrompt: item.revised_prompt ?? null,
        result: item.result,
      };
    case "web_search_call":
      // Web search call - project to webSearch card
      return {
        id: itemId,
        kind: "webSearch",
        query: item.action?.query ?? "",
      };
    default:
      return {
        id: itemId,
        kind: "fallback",
        itemType: item.type,
      };
  }
}
```

注意：`ResponseItem` 类型导入需要添加到文件顶部。

- [ ] **Step 2: 添加 ResponseItem 类型导入**

在 normalization.ts 顶部添加：

```typescript
import type { ResponseItem } from "./protocol";
```

- [ ] **Step 3: Commit**

```bash
git add packages/shared/src/normalization.ts
git commit -m "feat: add projectResponseItemToActivityCard function"
```

---

## Task 3: 添加 rawResponseItem/completed 事件处理

**Files:**
- Modify: `apps/bff/src/app-server/event-normalizer.ts`

- [ ] **Step 1: 导入 projectResponseItemToActivityCard**

在文件顶部导入行添加：

```typescript
import { projectThreadItemToActivityCard, projectResponseItemToActivityCard } from "@codex-app-server-webchat/shared";
```

- [ ] **Step 2: 添加 rawResponseItem/completed case**

在 `normalize` 方法的 switch 语句中添加 case：

```typescript
case "rawResponseItem/completed":
  return this.handleRawResponseItemCompleted(params);
```

- [ ] **Step 3: 添加 handleRawResponseItemCompleted 方法**

在 private 方法区域添加：

```typescript
private handleRawResponseItemCompleted(params: {
  threadId: string;
  turnId: string;
  item: ResponseItem;
}): UiEvent[] {
  // Generate a stable ID for the response item
  const itemId = `${params.turnId}:raw:${params.item.type}`;

  const card = projectResponseItemToActivityCard(params.item, itemId);
  if (!card) {
    return [];
  }

  return [
    {
      type: "activity_card_upserted" as const,
      threadId: params.threadId,
      turnId: params.turnId,
      card,
    },
    {
      type: "activity_card_completed" as const,
      threadId: params.threadId,
      turnId: params.turnId,
      cardId: itemId,
    },
  ];
}
```

注意：需要确保 `ResponseItem` 类型已导入。

- [ ] **Step 4: Commit**

```bash
git add apps/bff/src/app-server/event-normalizer.ts
git commit -m "feat: add rawResponseItem/completed notification handling"
```

---

## Task 4: 添加单元测试

**Files:**
- Create: `apps/bff/src/app-server/event-normalizer.test.ts` (如果不存在)
- Modify: 如果已存在，则添加测试用例

- [ ] **Step 1: 添加 rawResponseItem/completed 测试用例**

```typescript
describe("CodexEventNormalizer", () => {
  describe("rawResponseItem/completed", () => {
    it("should handle reasoning response item", () => {
      const normalizer = new CodexEventNormalizer();
      const notification = {
        method: "rawResponseItem/completed",
        params: {
          threadId: "thread-1",
          turnId: "turn-1",
          item: {
            type: "reasoning",
            summary: ["Test reasoning summary"],
            content: [{ type: "text", text: "Test reasoning content" }],
            encrypted_content: null,
          },
        },
      };

      const events = normalizer.normalize(notification);

      expect(events).toHaveLength(2);
      expect(events[0]).toEqual({
        type: "activity_card_upserted",
        threadId: "thread-1",
        turnId: "turn-1",
        card: {
          id: "turn-1:raw:reasoning",
          kind: "reasoning",
          summary: ["Test reasoning summary"],
          content: [{ type: "text", text: "Test reasoning content" }],
        },
      });
      expect(events[1]).toEqual({
        type: "activity_card_completed",
        threadId: "thread-1",
        turnId: "turn-1",
        cardId: "turn-1:raw:reasoning",
      });
    });

    it("should handle image_generation_call response item", () => {
      const normalizer = new CodexEventNormalizer();
      const notification = {
        method: "rawResponseItem/completed",
        params: {
          threadId: "thread-1",
          turnId: "turn-1",
          item: {
            type: "image_generation_call",
            id: "img-123",
            status: "completed",
            revised_prompt: "Improved prompt",
            result: "path/to/image.png",
          },
        },
      };

      const events = normalizer.normalize(notification);

      expect(events).toHaveLength(2);
      expect(events[0].type).toBe("activity_card_upserted");
      expect((events[0] as any).card.kind).toBe("imageGeneration");
      expect((events[0] as any).card.status).toBe("completed");
    });

    it("should handle web_search_call response item", () => {
      const normalizer = new CodexEventNormalizer();
      const notification = {
        method: "rawResponseItem/completed",
        params: {
          threadId: "thread-1",
          turnId: "turn-1",
          item: {
            type: "web_search_call",
            status: "completed",
            action: { type: "search", query: "test query" },
          },
        },
      };

      const events = normalizer.normalize(notification);

      expect(events).toHaveLength(2);
      expect(events[0].type).toBe("activity_card_upserted");
      expect((events[0] as any).card.kind).toBe("webSearch");
      expect((events[0] as any).card.query).toBe("test query");
    });

    it("should return empty array for message type without suitable card", () => {
      const normalizer = new CodexEventNormalizer();
      const notification = {
        method: "rawResponseItem/completed",
        params: {
          threadId: "thread-1",
          turnId: "turn-1",
          item: {
            type: "message",
            role: "assistant",
            content: [{ type: "text", text: "Hello" }],
          },
        },
      };

      const events = normalizer.normalize(notification);

      expect(events).toHaveLength(0);
    });
  });
});
```

- [ ] **Step 2: 运行测试验证**

```bash
npm test -w apps/bff -- --testPathPattern="event-normalizer" -v
```

- [ ] **Step 3: Commit**

```bash
git add apps/bff/src/app-server/event-normalizer.test.ts
git commit -m "test: add rawResponseItem/completed notification tests"
```

---

## Task 5: 更新 ActivityCardModel 类型定义

**Files:**
- Modify: `packages/shared/src/view-model.ts`

注意：如果 `imageGeneration` 和 `webSearch` 类型已在 view-model.ts 中定义（通过其他 PR 添加），则跳过此任务。

- [ ] **Step 1: 检查 view-model.ts 中的 ActivityCardModel 定义**

如果缺少 `imageGeneration` 和 `webSearch` 变体，则添加：

```typescript
// 在 ActivityCardModel union 中添加
| {
    id: string;
    kind: "imageGeneration";
    status: string;
    revisedPrompt: string | null;
    result: string;
  }
| {
    id: string;
    kind: "webSearch";
    query: string;
  }
```

- [ ] **Step 2: Commit**

如果进行了修改：

```bash
git add packages/shared/src/view-model.ts
git commit -m "feat: add imageGeneration and webSearch card types to view-model"
```

---

## 自检清单

1. **Spec 覆盖:** Issue #30 能力已覆盖
   - `rawResponseItem/completed` 通知处理: Task 3 ✓
   - ResponseItem 投影函数: Task 2 ✓
   - 类型定义: Task 1, 5 ✓
   - 单元测试: Task 4 ✓

2. **占位符扫描:** 无 "TBD"、"TODO" 或占位代码

3. **类型一致性:** 所有类型名称与 schema 定义匹配
   - `RawResponseItemCompletedNotification` 匹配 schema
   - `ResponseItem` 变体处理正确

4. **文件路径:** 所有路径使用代码库中的确切格式

5. **与现有代码一致性:** 遵循 event-normalizer.ts 中的现有模式

---

**计划完成，保存至 `docs/superpowers/plans/2026-04-11-issue-30-raw-response-item-completed.md`**

两个执行选项：

**1. 子代理驱动 (recommended)** - 每个任务调度一个新的子代理，任务间审查，快速迭代

**2. 内联执行** - 使用 executing-plans 在此会话中执行任务，带检查点的批量执行

**选择哪种方法？**
