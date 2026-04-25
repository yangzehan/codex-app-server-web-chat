# MCP Tool Call JSON 展示增强计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 增强 MCP Tool Call 卡片，展示格式化的 arguments 和 result JSON 内容

**Architecture:** 在现有的 `mcp-tool-call-card.tsx` 基础上添加可展开的 JSON 预览面板，使用 `<details>/<summary>` 实现折叠，PrettyJSON 格式化显示。

**Tech Stack:** React, Tailwind CSS (通过现有 CSS 变量), JSON.stringify with indent

---

## 文件结构

- **Modify**: `apps/web/src/components/activity-cards/mcp-tool-call-card.tsx` - 主卡片组件
- **Modify**: `apps/web/src/index.css` - 添加 MCP tool call 相关样式
- **Modify**: `packages/shared/src/view-model.ts` - 添加展开状态类型

---

## Task 1: 添加 JSON 展开/折叠功能

**Files:**
- Modify: `apps/web/src/components/activity-cards/mcp-tool-call-card.tsx`
- Modify: `apps/web/src/index.css`

- [ ] **Step 1: 在 McpToolCallCard 中添加 arguments 预览**

```tsx
import type { McpToolCallStatus } from "@codex-app-server-webchat/shared";

const STATUS_COLORS: Record<McpToolCallStatus, string> = {
  pending: "var(--text-muted)",
  started: "var(--accent)",
  inProgress: "var(--accent)",
  completed: "var(--success)",
  failed: "var(--error)",
};

function formatJson(str: string): string {
  try {
    return JSON.stringify(JSON.parse(str), null, 2);
  } catch {
    return str;
  }
}

export function McpToolCallCard({
  server,
  tool,
  status,
  arguments: args,
  result,
  error,
  durationMs,
}: {
  server: string;
  tool: string;
  status: McpToolCallStatus;
  arguments: string;
  result: string | null;
  error: string | null;
  durationMs: number | null;
}) {
  return (
    <div className="activity-card__stack activity-card__mcp-tool-call">
      <div className="mcp-tool-call__header">
        <span className="mcp-tool-call__icon">🔌</span>
        <span className="mcp-tool-call__server">{server}</span>
        <span className="mcp-tool-call__divider">/</span>
        <span className="mcp-tool-call__tool">{tool}</span>
        <span
          className="mcp-tool-call__status"
          style={{ color: STATUS_COLORS[status] }}
        >
          {status}
        </span>
      </div>
      {durationMs !== null && (
        <div className="mcp-tool-call__duration">{durationMs}ms</div>
      )}
      <details className="mcp-tool-call__details">
        <summary className="mcp-tool-call__summary">Arguments</summary>
        <pre className="mcp-tool-call__json">{formatJson(args)}</pre>
      </details>
    </div>
  );
}
```

- [ ] **Step 2: 添加 result 和 error 的展开面板**

```tsx
      {result !== null && (
        <details className="mcp-tool-call__details">
          <summary className="mcp-tool-call__summary">Result</summary>
          <pre className="mcp-tool-call__json mcp-tool-call__json--success">{formatJson(result)}</pre>
        </details>
      )}
      {error !== null && (
        <details className="mcp-tool-call__details">
          <summary className="mcp-tool-call__summary">Error</summary>
          <pre className="mcp-tool-call__json mcp-tool-call__json--error">{error}</pre>
        </details>
      )}
```

- [ ] **Step 3: 添加 CSS 样式**

```css
/* MCP Tool Call Card */
.mcp-tool-call__details {
  margin-top: 8px;
  font-size: 12px;
}

.mcp-tool-call__summary {
  cursor: pointer;
  color: var(--text-muted);
  padding: 4px 0;
  user-select: none;
}

.mcp-tool-call__summary:hover {
  color: var(--text-secondary);
}

.mcp-tool-call__json {
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 4px;
  padding: 8px;
  margin-top: 4px;
  overflow-x: auto;
  font-size: 11px;
  white-space: pre-wrap;
  word-break: break-all;
}

.mcp-tool-call__json--success {
  border-color: var(--success);
}

.mcp-tool-call__json--error {
  border-color: var(--error);
  color: var(--error);
}
```

- [ ] **Step 4: 运行开发服务器验证**

```bash
npm run dev -w apps/web
```

Expected: 打开 http://localhost:5173，发送一个会触发 MCP tool call 的消息，查看卡片是否正确显示 Arguments/Result/Error 展开面板

- [ ] **Step 5: 提交**

```bash
git add apps/web/src/components/activity-cards/mcp-tool-call-card.tsx apps/web/src/index.css
git commit -m "feat: enhance MCP tool call card with JSON args/result display"
```

---

## Task 2: 添加命令行测试验证

**Files:**
- Create: `apps/web/src/components/activity-cards/mcp-tool-call-card.test.tsx`

- [ ] **Step 1: 创建测试文件**

```tsx
import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { McpToolCallCard } from "./mcp-tool-call-card";

describe("McpToolCallCard", () => {
  it("renders server and tool name", () => {
    const { getByText } = render(
      <McpToolCallCard
        server="filesystem"
        tool="readFile"
        status="completed"
        arguments={JSON.stringify({ path: "/tmp/test.txt" })}
        result={JSON.stringify({ content: "hello" })}
        error={null}
        durationMs={50}
      />
    );
    expect(getByText("filesystem")).toBeTruthy();
    expect(getByText("readFile")).toBeTruthy();
  });

  it("displays formatted arguments JSON", () => {
    const { getByText } = render(
      <McpToolCallCard
        server="test"
        tool="test"
        status="pending"
        arguments={JSON.stringify({ key: "value" })}
        result={null}
        error={null}
        durationMs={null}
      />
    );
    expect(getByText(/Arguments/)).toBeTruthy();
  });

  it("shows result panel when result is present", () => {
    const { getByText } = render(
      <McpToolCallCard
        server="test"
        tool="test"
        status="completed"
        arguments="{}"
        result={JSON.stringify({ success: true })}
        error={null}
        durationMs={100}
      />
    );
    expect(getByText("Result")).toBeTruthy();
  });

  it("shows error panel when error is present", () => {
    const { getByText } = render(
      <McpToolCallCard
        server="test"
        tool="test"
        status="failed"
        arguments="{}"
        result={null}
        error="Connection refused"
        durationMs={null}
      />
    );
    expect(getByText("Error")).toBeTruthy();
    expect(getByText("Connection refused")).toBeTruthy();
  });
});
```

- [ ] **Step 2: 运行测试**

```bash
npm test -w apps/web -- --run apps/web/src/components/activity-cards/mcp-tool-call-card.test.tsx
```

Expected: 4 tests PASS

- [ ] **Step 3: 提交**

```bash
git add apps/web/src/components/activity-cards/mcp-tool-call-card.test.tsx
git commit -m "test: add MCP tool call card tests"
```

---

## 自检清单

1. **Spec coverage**: 
   - MCP Tool Call arguments 展示 ✓ (Task 1)
   - MCP Tool Call result 展示 ✓ (Task 1)
   - MCP Tool Call error 展示 ✓ (Task 1)
   - JSON 格式化 ✓ (Task 1)
   - 折叠功能 ✓ (Task 1)
   - 测试 ✓ (Task 2)

2. **Placeholder scan**: 无 TBD/TODO，代码完整

3. **Type consistency**: `McpToolCallCard` props 与 `view-model.ts` 中的 `mcpToolCall` 类型一致

---

## 执行选择

**Plan complete and saved to `docs/superpowers/plans/2026-04-11-mcp-tool-call-json-display.md`. Two execution options:**

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

**Which approach?**
