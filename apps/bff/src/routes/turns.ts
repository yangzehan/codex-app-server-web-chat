import type { FastifyInstance } from "fastify";

type TurnsAdapter = {
  startTurn(threadId: string, inputText: string): Promise<unknown>;
};

export function registerTurnRoutes(app: FastifyInstance, adapter: TurnsAdapter): void {
  app.post<{ Params: { threadId: string }; Body: { inputText: string } }>(
    "/api/threads/:threadId/turns",
    async (request) => {
      return adapter.startTurn(request.params.threadId, request.body.inputText);
    },
  );
}
