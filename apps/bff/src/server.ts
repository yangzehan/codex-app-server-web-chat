import Fastify, { type FastifyInstance } from "fastify";
import { SqliteLogStore } from "./app-server/sqlite-log-store";
import { CodexEventNormalizer } from "./app-server/event-normalizer";
import { ThreadEventRouter } from "./app-server/event-router";
import { JsonRpcClient } from "./app-server/jsonrpc-client";
import { createAppServerProcessManager } from "./app-server/process-manager";
import { CodexSessionAdapter } from "./app-server/session-adapter";
import { PendingRequestRegistry } from "./app-server/pending-request-registry";
import { registerBootstrapRoutes } from "./routes/bootstrap";
import { registerThreadRoutes } from "./routes/threads";
import { registerTurnRoutes } from "./routes/turns";
import { registerServerRequestRoutes } from "./routes/server-requests";
import { registerLogRoutes } from "./routes/logs";
import { registerSkillsRoutes } from "./routes/skills";
import { registerMcpRoutes } from "./routes/mcp";
import { registerPluginsRoutes } from "./routes/plugins";
import { registerAccountRoutes } from "./routes/account";
import { registerConfigRoutes } from "./routes/config";
import { handleThreadStream, handleGlobalStream } from "./routes/stream";

type AppAdapter = {
  getBootstrap(): Promise<unknown>;
  listThreads(): Promise<unknown>;
  listSkills(params?: { cwds?: string[]; forceReload?: boolean }): Promise<unknown>;
  listMcpServers(): Promise<unknown>;
  authenticateMcpServer(serverName: string, bearerToken: string): Promise<{ success: boolean; error?: string }>;
  readSkillFile(path: string): Promise<unknown>;
  startThread(): Promise<unknown>;
  readThread(threadId: string): Promise<any>;
  startTurn(threadId: string, inputText: string): Promise<unknown>;
  abortTurn(threadId: string): Promise<unknown>;
  respondToServerRequest(threadId: string, requestId: string, response: unknown): Promise<void>;
  archiveThread(threadId: string): Promise<void>;
  unarchiveThread(threadId: string): Promise<void>;
  listPlugins(params?: { cwds?: string[]; forceRemoteSync?: boolean }): Promise<unknown>;
  readPlugin(params: { marketplaceName: string; pluginName: string; marketplacePath: string }): Promise<unknown>;
  installPlugin(params: { marketplaceName: string; marketplacePath: string }): Promise<unknown>;
  uninstallPlugin(params: { marketplaceName: string; marketplacePath: string }): Promise<unknown>;
  getAccount(params: { refreshToken: boolean }): Promise<unknown>;
  getAccountRateLimits(): Promise<unknown>;
  loginAccount(params: { loginId?: string }): Promise<unknown>;
  logoutAccount(): Promise<unknown>;
  getConfig(params: { includeLayers: boolean; cwd?: string }): Promise<unknown>;
  saveConfig(params: { edits: Array<{ keyPath: string; value: unknown; mergeStrategy: string }>; filePath?: string; expectedVersion?: string; reloadUserConfig?: boolean }): Promise<unknown>;
  readConfigFile(filePath: string): Promise<{ content: string }>;
  writeConfigFile(filePath: string, content: string): Promise<unknown>;
};

type AppRouter = {
  setForegroundThread(threadId: string): Promise<void>;
  subscribe(threadId: string, listener: (event: any) => void): () => void;
  subscribeGlobal(listener: (event: any) => void): () => void;
};

type BuildServerOptions = {
  adapter: AppAdapter;
  router: AppRouter;
  logger: SqliteLogStore;
};

export function buildServer(options: BuildServerOptions): FastifyInstance {
  const app = Fastify();

  registerBootstrapRoutes(app, options.adapter);
  registerThreadRoutes(app, options.adapter);
  registerTurnRoutes(app, options.adapter);
  registerServerRequestRoutes(app, options.adapter);
  registerLogRoutes(app, options.logger);
  registerSkillsRoutes(app, options.adapter);
  registerMcpRoutes(app, options.adapter);
  registerPluginsRoutes(app, options.adapter);
  registerAccountRoutes(app, options.adapter);
  registerConfigRoutes(app, options.adapter);
  app.get<{ Params: { threadId: string } }>("/api/threads/:threadId/stream", async (request, reply) => {
    await handleThreadStream(request, reply, options.router);
  });
  app.get("/api/global/stream", async (request, reply) => {
    await handleGlobalStream(request, reply, options.router);
  });

  return app;
}

export async function buildRuntimeServer(): Promise<FastifyInstance> {
  const processManager = createAppServerProcessManager();
  const logger = new SqliteLogStore();
  await processManager.start();

  const client = new JsonRpcClient({
    stdin: processManager.stdin as any,
    stdout: processManager.stdout as any,
  });
  const normalizer = new CodexEventNormalizer();
  const pendingRequestRegistry = new PendingRequestRegistry();
  let adapter!: CodexSessionAdapter;
  const router = new ThreadEventRouter({
    normalizer,
    unsubscribeThread: async (threadId) => {
      await adapter.unsubscribeThread(threadId);
    },
  });

  adapter = new CodexSessionAdapter(client, {
    defaultModel: process.env.CODEX_MODEL ?? null,
    pendingRequestRegistry,
    onUiEvent: (event) => {
      router.publish(event as any);
    },
  });

  client.onNotification((message) => {
    router.route(message as { method: string; params: unknown });
    // 捕获 stdout - 从事件中提取 threadId
    const msg = message as { method: string; params?: { threadId?: string } };
    if (msg.params?.threadId) {
      logger.appendStdout(msg.params.threadId, JSON.stringify(message));
    }
  });

  // 捕获 stderr 输出并关联到活跃的线程
  let activeThreadId: string | null = null;

  // 监听 turn.start 来更新活跃线程
  client.onNotification((message) => {
    const msg = message as { method: string; params?: { threadId?: string } };
    if (msg.method === "turn/start" && msg.params?.threadId) {
      activeThreadId = msg.params.threadId;
    }
  });

  processManager.stderr.on("data", (chunk) => {
    const text = chunk.toString("utf8");
    const threadId = activeThreadId ?? "unknown";
    logger.appendStderr(threadId, text);
    // 运行时打印
    console.error(`[app-server:${threadId}] ${text}`);
  });

  await adapter.initialize();

  const app = buildServer({ adapter, router, logger });
  app.addHook("onClose", async () => {
    await processManager.stop();
  });

  return app;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const port = Number(process.env.PORT ?? 8787);

  buildRuntimeServer()
    .then((app) => app.listen({ host: "0.0.0.0", port }))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}
