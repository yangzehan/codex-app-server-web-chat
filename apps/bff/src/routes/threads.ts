import { projectThreadHistory } from "@codex-app-server-webchat/shared";
import type { FastifyInstance } from "fastify";

type ThreadsAdapter = {
  listThreads(): Promise<unknown>;
  startThread(): Promise<unknown>;
  readThread(threadId: string): Promise<{ thread: any }>;
};

export function registerThreadRoutes(app: FastifyInstance, adapter: ThreadsAdapter): void {
  app.get("/api/threads", async () => {
    return adapter.listThreads();
  });

  app.post("/api/threads", async () => {
    return adapter.startThread();
  });

  app.get<{ Params: { threadId: string } }>("/api/threads/:threadId", async (request) => {
    const result = await adapter.readThread(request.params.threadId);
    return projectThreadHistory(result.thread);
  });
}
