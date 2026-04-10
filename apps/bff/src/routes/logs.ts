import type { FastifyInstance } from "fastify";
import type { SqliteLogStore } from "../app-server/sqlite-log-store";

export function registerLogRoutes(app: FastifyInstance, logger: SqliteLogStore): void {
  app.get("/api/logs", async () => {
    const threadIds = logger.getAllThreadIds();
    return { threads: threadIds.map(id => ({ threadId: id })) };
  });

  app.get<{ Params: { threadId: string } }>("/api/logs/:threadId", async (request) => {
    const { threadId } = request.params;
    return { threadId, logs: logger.getByThread(threadId) };
  });
}