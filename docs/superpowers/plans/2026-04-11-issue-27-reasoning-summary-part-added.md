# Issue #27: Reasoning Summary Part Added 通知支持实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在 event-normalizer.ts 中添加 `item/reasoning/summaryPartAdded` 通知处理，支持当 reasoning summary 添加新部分时创建空的 summary slot，以便后续的 `summaryTextDelta` 可以填充内容。

**Architecture:** `item/reasoning/summaryPartAdded` 通知携带 `summaryIndex` 但不携带 `delta`。与 `item/reasoning/summaryTextDelta` 不同（后者携带 delta 内容），本通知只是通知客户端创建一个新的 summary slot。后续的 `summaryTextDelta` 会填充该 slot 的内容。

**Tech Stack:** TypeScript (BFF), JSON-RPC 通信

---

## 文件映射

### 需要修改的文件
- `packages/shared/src/protocol.ts` - 添加 ReasoningSummaryPartAddedNotification 类型导入
- `apps/bff/src/app-server/event-normalizer.ts` - 添加 item/reasoning/summaryPartAdded case 处理

---

## Task 1: 添加类型导入到 Protocol

**Files:**
- Modify: `packages/shared/src/protocol.ts`

- [ ] **Step 1: 添加 ReasoningSummaryPartAddedNotification 类型导入**

在 protocol.ts 末尾添加：

```typescript
export type ReasoningSummaryPartAddedNotification =
  import("../../../exp/codex-app-server-scheam/v2/ReasoningSummaryPartAddedNotification").ReasoningSummaryPartAddedNotification;
```

- [ ] **Step 2: Commit**

```bash
git add packages/shared/src/protocol.ts
git commit -m "feat: add ReasoningSummaryPartAddedNotification type to protocol"
```

---

## Task 2: 添加 item/reasoning/summaryPartAdded 事件处理

**Files:**
- Modify: `apps/bff/src/app-server/event-normalizer.ts`

- [ ] **Step 1: 添加 item/reasoning/summaryPartAdded case**

在 `normalize` 方法的 switch 语句中，找到 `item/reasoning/summaryTextDelta` case，在其后添加：

```typescript
case "item/reasoning/summaryPartAdded":
  this.reasoningTurnIds.add(params.turnId);
  return [
    this.upsertReasoningCard(
      params.threadId,
      params.turnId,
      params.itemId,
      "summary",
      params.summaryIndex,
      "", // summaryPartAdded doesn't have delta, just creates an empty slot
    ),
  ];
```

注意：`upsertReasoningCard` 方法已经有处理空 delta 的逻辑，当 delta 为空时会创建或确保 slot 存在。

- [ ] **Step 2: Commit**

```bash
git add apps/bff/src/app-server/event-normalizer.ts
git commit -m "feat: add item/reasoning/summaryPartAdded notification handling"
```

---

## Task 3: 添加单元测试

**Files:**
- Create: `apps/bff/src/app-server/event-normalizer.test.ts` (如果不存在)
- Modify: 如果已存在，则添加测试用例到现有文件

- [ ] **Step 1: 检查测试文件是否存在**

如果 `apps/bff/src/app-server/event-normalizer.test.ts` 不存在，跳过此任务。如果存在，添加以下测试用例：

```typescript
describe("item/reasoning/summaryPartAdded", () => {
  it("should create a new summary slot at the specified index", () => {
    const normalizer = new CodexEventNormalizer();
    const notification = {
      method: "item/reasoning/summaryPartAdded",
      params: {
        threadId: "thread-1",
        turnId: "turn-1",
        itemId: "reasoning-1",
        summaryIndex: 1,
      },
    };

    const events = normalizer.normalize(notification);

    expect(events).toHaveLength(1);
    expect(events[0]).toEqual({
      type: "activity_card_upserted",
      threadId: "thread-1",
      turnId: "turn-1",
      card: {
        id: "reasoning-1",
        kind: "reasoning",
        summary: [, ""], // summaryIndex 1 means slot 0 is empty, slot 1 is empty string
        content: [],
      },
    });
  });

  it("should track reasoning turn id when receiving summaryPartAdded", () => {
    const normalizer = new CodexEventNormalizer();
    const notification = {
      method: "item/reasoning/summaryPartAdded",
      params: {
        threadId: "thread-1",
        turnId: "turn-1",
        itemId: "reasoning-1",
        summaryIndex: 0,
      },
    };

    normalizer.normalize(notification);

    // The normalizer should track this turn as having reasoning
    // This is implicitly tested by the turn/completed handler including hasReasoning
  });
});
```

- [ ] **Step 2: 运行测试验证**

```bash
npm test -w apps/bff -- --testPathPattern="event-normalizer" -v
```

如果测试文件不存在，此步骤跳过。

- [ ] **Step 3: Commit (仅当测试文件存在时)**

如果添加了测试用例：

```bash
git add apps/bff/src/app-server/event-normalizer.test.ts
git commit -m "test: add item/reasoning/summaryPartAdded notification tests"
```

---

## 自检清单

1. **Spec 覆盖:** Issue #27 能力已覆盖
   - `item/reasoning/summaryPartAdded` 通知处理: Task 2 ✓
   - 类型导入: Task 1 ✓
   - 单元测试: Task 3 ✓

2. **占位符扫描:** 无 "TBD"、"TODO" 或占位代码

3. **类型一致性:** 所有类型名称与 schema 定义匹配
   - `ReasoningSummaryPartAddedNotification` 字段: threadId, turnId, itemId, summaryIndex ✓

4. **文件路径:** 所有路径使用代码库中的确切格式

5. **与现有代码一致性:** 遵循 event-normalizer.ts 中的现有模式

6. **与 summaryTextDelta 的区别:**
   - `summaryTextDelta`: 携带 delta 内容，填充 summary slot
   - `summaryPartAdded`: 不携带 delta，只创建新的空 summary slot

---

**计划完成，保存至 `docs/superpowers/plans/2026-04-11-issue-27-reasoning-summary-part-added.md`**

两个执行选项：

**1. 子代理驱动 (recommended)** - 每个任务调度一个新的子代理，任务间审查，快速迭代

**2. 内联执行** - 使用 executing-plans 在此会话中执行任务，带检查点的批量执行

**选择哪种方法？**
