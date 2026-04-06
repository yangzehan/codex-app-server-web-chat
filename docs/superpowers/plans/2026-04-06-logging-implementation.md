# Codex App Server 日志模块实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为 BFF 添加日志模块，记录 codex app-server 的 stdout/stderr 原始输出，按线程分类并排序，提供 API 查询

**Architecture:** 
- AppServerLogger 类管理日志捕获和存储
- 通过 JsonRpcClient 的 stdout 事件获取带 threadId 的输出
- 通过 PendingRequestRegistry 时间戳关联 stderr 到线程
- 内存存储 + API 查询

**Tech Stack:** TypeScript, Fastify, Node.js streams

---

### 任务 1: 创建 logger.ts 模块

**Files:**
- Create: `apps/bff/src/app-server/logger.ts`

- [ ] **Step 1: 编写测试**

```typescript
import { describe, it, expect, vi, beforeEach } from "vitest";
import { AppServerLogger } from "./logger";

describe("AppServerLogger", () => {
  let logger: AppServerLogger;

  beforeEach(() => {
    logger = new AppServerLogger();
  });

  it("should store stdout entry with threadId", () => {
    logger.appendStdout("thr_1", "hello world");
    const entries = logger.getByThread("thr_1");
    expect(entries).toHaveLength(1);
    expect(entries[0].source).toBe("stdout");
    expect(entries[0].content).toBe("hello world");
  });

  it("should store stderr entry with threadId", () => {
    logger.appendStderr("thr_1", "error log");
    const entries = logger.getByThread("thr_1");
    expect(entries).toHaveLength(1);
    expect(entries[0].source).toBe("stderr");
    expect(entries[0].content).toBe("error log");
  });

  it("should return entries sorted by timestamp", () => {
    logger.appendStdout("thr_1", "first");
    logger.appendStdout("thr_1", "second");
    const entries = logger.getByThread("thr_1");
    expect(entries[0].content).toBe("first");
    expect(entries[1].content).toBe("second");
  });

  it("should return all threadIds", () => {
    logger.appendStdout("thr_1", "log1");
    logger.appendStdout("thr_2", "log2");
    const threadIds = logger.getAllThreadIds();
    expect(threadIds).toContain("thr_1");
    expect(threadIds).toContain("thr_2");
  });
});
```

- [ ] **Step 2: 运行测试验证失败**

Run: `vitest apps/bff/src/app-server/logger.test.ts`
Expected: FAIL with "Cannot find module './logger'"

- [ ] **Step 3: 编写最小实现**

```typescript
export type LogEntry = {
  timestamp: number;
  source: "stdout" | "stderr";
  threadId: string;
  content: string;
};

export class AppServerLogger {
  private readonly logs = new Map<string, LogEntry[]>();

  appendStdout(threadId: string, content: string): void {
    this.append({ source: "stdout", threadId, content });
  }

  appendStderr(threadId: string, content: string): void {
    this.append({ source: "stderr", threadId, content });
  }

  private append(entry: Omit<LogEntry, "timestamp">): void {
    const fullEntry: LogEntry = {
      ...entry,
      timestamp: Date.now(),
    };
    const entries = this.logs.get(entry.threadId) ?? [];
    entries.push(fullEntry);
    this.logs.set(entry.threadId, entries);
  }

  getByThread(threadId: string): LogEntry[] {
    return this.logs.get(threadId) ?? [];
  }

  getAllThreadIds(): string[] {
    return Array.from(this.logs.keys());
  }
}
```

- [ ] **Step 4: 运行测试验证通过**

Run: `vitest apps/bff/src/app-server/logger.test.ts`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add apps/bff/src/app-server/logger.ts apps/bff/src/app-server/logger.test.ts
git commit -m "feat(bff): add AppServerLogger class for capturing app-server output"
```

---

### 任务 2: 集成 logger 到 server.ts

**Files:**
- Modify: `apps/bff/src/server.ts:47-85`

- [ ] **Step 1: 添加 import**

在文件顶部添加：
```typescript
import { AppServerLogger } from "./app-server/logger";
```

- [ ] **Step 2: 修改 buildRuntimeServer 函数**

在 `const processManager = createAppServerProcessManager();` 后添加：
```typescript
const logger = new AppServerLogger();
```

在 `client.onNotification` 后添加捕获 stdout：
```typescript
client.onNotification((message) => {
  router.route(message as { method: string; params: unknown });
  // 捕获 stdout - 从事件中提取 threadId
  const msg = message as { method: string; params?: { threadId?: string } };
  if (msg.params?.threadId) {
    logger.appendStdout(msg.params.threadId, JSON.stringify(message));
  }
});
```

- [ ] **Step 3: 集成 stderr 捕获**

在 processManager.stderr 添加 data 事件监听：
```typescript
processManager.stderr.on("data", (chunk) => {
  const text = chunk.toString("utf8");
  // 通过最后一个活跃请求的 threadId 关联
  const threadId = pendingRequestRegistry.getAll()?.[0]?.threadId ?? "unknown";
  logger.appendStderr(threadId, text);
  // 运行时打印
  console.error(`[app-server:${threadId}] ${text}`);
});
```

- [ ] **Step 4: 测试编译**

Run: `tsc --noEmit -p apps/bff/tsconfig.json`
Expected: 无错误

- [ ] **Step 5: 提交**

```bash
git add apps/bff/src/server.ts
git commit -m "feat(bff): integrate AppServerLogger into runtime server"
```

---

### 任务 3: 添加日志查询路由

**Files:**
- Create: `apps/bff/src/routes/logs.ts`
- Modify: `apps/bff/src/server.ts:33-44`

- [ ] **Step 1: 编写测试**

```typescript
import { describe, it, expect, vi, beforeEach } from "vitest";
import Fastify from "fastify";
import { registerLogRoutes } from "./logs";
import type { AppServerLogger } from "../app-server/logger";

describe("registerLogRoutes", () => {
  it("should register GET /api/logs route", async () => {
    const logger = {
      getAllThreadIds: vi.fn().mockReturnValue(["thr_1", "thr_2"]),
      getByThread: vi.fn().mockReturnValue([]),
    } as unknown as AppServerLogger;
    
    const app = Fastify();
    registerLogRoutes(app, logger);
    
    const response = await app.inject({ method: "GET", url: "/api/logs" });
    expect(response.statusCode).toBe(200);
  });

  it("should register GET /api/logs/:threadId route", async () => {
    const logger = {
      getByThread: vi.fn().mockReturnValue([
        { timestamp: 123, source: "stdout", threadId: "thr_1", content: "test" },
      ]),
    } as unknown as AppServerLogger;
    
    const app = Fastify();
    registerLogRoutes(app, logger);
    
    const response = await app.inject({ method: "GET", url: "/api/logs/thr_1" });
    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.logs).toHaveLength(1);
  });
});
```

- [ ] **Step 2: 运行测试验证失败**

Run: `vitest apps/bff/src/routes/logs.test.ts`
Expected: FAIL

- [ ] **Step 3: 实现路由**

```typescript
import type { FastifyInstance } from "fastify";
import type { AppServerLogger } from "../app-server/logger";

export function registerLogRoutes(app: FastifyInstance, logger: AppServerLogger): void {
  app.get("/api/logs", async () => {
    return { threads: logger.getAllThreadIds() };
  });

  app.get<{ Params: { threadId: string } }>("/api/logs/:threadId", async (request) => {
    const { threadId } = request.params;
    return { threadId, logs: logger.getByThread(threadId) };
  });
}
```

- [ ] **Step 4: 运行测试验证通过**

Run: `vitest apps/bff/src/routes/logs.test.ts`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add apps/bff/src/routes/logs.ts apps/bff/src/routes/logs.test.ts
git commit -m "feat(bff): add log query routes"
```

---

### 任务 4: 端到端测试

- [ ] **Step 1: 启动服务器并测试**

```bash
cd apps/bff && npm run dev &
sleep 3
curl http://localhost:8787/api/logs
```

- [ ] **Step 2: 创建测试线程并验证日志**

```bash
curl http://localhost:8787/api/threads
curl http://localhost:8787/api/logs
```

- [ ] **Step 3: 提交**

```bash
git commit -m "test(bff): verify logging module works end-to-end"
```