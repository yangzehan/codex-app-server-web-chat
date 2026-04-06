import { type FastifyInstance } from "fastify";

type ServerRequestResponder = {
  respondToServerRequest(threadId: string, requestId: string, response: unknown): Promise<void>;
};

export function registerServerRequestRoutes(
  app: FastifyInstance,
  responder: ServerRequestResponder,
): void {
  app.post<{
    Params: { threadId: string; requestId: string };
    Body: { decision: string } | Record<string, unknown>;
  }>("/api/threads/:threadId/server-requests/:requestId/respond", async (request, reply) => {
    const { threadId, requestId } = request.params;
    const response = request.body;

    await responder.respondToServerRequest(threadId, requestId, response);

    return { success: true };
  });
}
