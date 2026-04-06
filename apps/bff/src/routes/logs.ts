import type { FastifyInstance } from "fastify";
import type { AppServerLogger } from "../app-server/logger";

export function registerLogRoutes(app: FastifyInstance, logger: AppServerLogger): void {
  app.get("/api/logs", async () => {
    const threadIds = logger.getAllThreadIds();
    return { threads: threadIds.map(id => ({ threadId: id })) };
  });

  app.get<{ Params: { threadId: string } }>("/api/logs/:threadId", async (request) => {
    const { threadId } = request.params;
    return { threadId, logs: logger.getByThread(threadId) };
  });
}