import { projectThreadHistory } from "@codex-app-server-webchat/shared";
import type { FastifyInstance } from "fastify";

type ThreadsAdapter = {
  listThreads(params?: { archived?: boolean | null }): Promise<unknown>;
  startThread(): Promise<unknown>;
  readThread(threadId: string): Promise<{ thread: any }>;
  archiveThread(threadId: string): Promise<void>;
  unarchiveThread(threadId: string): Promise<void>;
  executeShellCommand(threadId: string, command: string): Promise<unknown>;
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

  app.post<{ Params: { threadId: string }; Body: { command: string } }>(
    "/api/threads/:threadId/shell",
    async (request, reply) => {
      const { threadId } = request.params;
      const { command } = request.body;

      if (!command || typeof command !== "string") {
        return reply.status(400).send({ error: "command is required" });
      }

      return adapter.executeShellCommand(threadId, command);
    }
  );
}
