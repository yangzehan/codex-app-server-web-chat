# Codex App Server 日志模块设计

**日期**：2026-04-06

## 目标

为 BFF 添加日志模块，记录 codex app-server 的原始输出，按会话线程分类并按输出顺序排序。

## 需求

1. 记录 app-server 的 stdout 和 stderr 原始输出
2. 按会话线程（threadId）分组
3. 按输出顺序排序
4. 运行时打印到控制台
5. 持久化存储 + API 可查询

## 架构

**组件：AppServerLogger**
- 位置：`apps/bff/src/app-server/logger.ts`
- 职责：捕获 app-server 的 stdout/stderr，按 threadId 分类存储

### 数据结构

```typescript
type LogEntry = {
  timestamp: number;
  source: "stdout" | "stderr";
  threadId: string;
  content: string;
};

type ThreadLogs = {
  threadId: string;
  entries: LogEntry[];
};
```

### 数据流

1. **Stdout 捕获**：JsonRpcClient 收到事件时已带 threadId，直接存入
2. **Stderr 捕获**：通过 pending-request-registry 的 createdAt 时间戳关联到最近的请求 threadId
3. **存储**：在内存中维护，按 threadId 索引
4. **展示**：运行时打印 + API 可查询

## API 设计

- `GET /api/logs/:threadId` - 获取指定线程的日志
- `GET /api/logs` - 列出所有线程

## 实现计划

1. 创建 logger.ts 模块
2. 在 server.ts 中集成 logger
3. 添加日志查询路由
4. 测试