import { projectThreadHistory } from "@codex-app-server-webchat/shared";
import type { FastifyInstance } from "fastify";

type ThreadsAdapter = {
  listThreads(params?: { archived?: boolean | null }): Promise<unknown>;
  startThread(): Promise<unknown>;
  readThread(threadId: string): Promise<{ thread: any }>;
  archiveThread(threadId: string): Promise<void>;
  unarchiveThread(threadId: string): Promise<void>;
  forkThread(params: {
    threadId: string;
    title?: string;
    model?: string | null;
    modelProvider?: string | null;
    cwd?: string | null;
    persistExtendedHistory?: boolean;
  }): Promise<unknown>;
};

export function registerThreadRoutes(app: FastifyInstance, adapter: ThreadsAdapter): void {
  app.get<{ Querystring: { archived?: string } }>("/api/threads", async (request) => {
    const archivedStr = request.query.archived;
    const archived = archivedStr === "true" ? true : archivedStr === "false" ? false : undefined;
    return adapter.listThreads({ archived });
  });

  app.post("/api/threads", async () => {
    return adapter.startThread();
  });

  app.get<{ Params: { threadId: string } }>("/api/threads/:threadId", async (request) => {
    const result = await adapter.readThread(request.params.threadId);
    return projectThreadHistory(result.thread);
  });

  app.post<{ Params: { threadId: string } }>("/api/threads/:threadId/archive", async (request) => {
    await adapter.archiveThread(request.params.threadId);
    return { success: true };
  });

  app.post<{ Params: { threadId: string } }>("/api/threads/:threadId/unarchive", async (request) => {
    await adapter.unarchiveThread(request.params.threadId);
    return { success: true };
  });

  app.post<{
    Params: { threadId: string };
    Body: {
      title?: string;
      model?: string;
      modelProvider?: string;
      cwd?: string;
      persistExtendedHistory?: boolean;
    };
  }>("/api/threads/:threadId/fork", async (request, reply) => {
    const { threadId } = request.params;
    const { title, model, modelProvider, cwd, persistExtendedHistory } = request.body;

    return adapter.forkThread({
      threadId,
      title,
      model: model ?? null,
      modelProvider: modelProvider ?? null,
      cwd: cwd ?? null,
      persistExtendedHistory: persistExtendedHistory ?? true,
    });
  });
}
