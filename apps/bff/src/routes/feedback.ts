import type { FastifyInstance } from "fastify";

type FeedbackAdapter = {
  feedbackUpload(params: {
    classification: string;
    reason?: string | null;
    threadId?: string | null;
    includeLogs: boolean;
    extraLogFiles?: string[] | null;
  }): Promise<unknown>;
};

export function registerFeedbackRoutes(
  app: FastifyInstance,
  adapter: FeedbackAdapter
): void {
  app.post<{ Body: { classification: string; reason?: string; threadId?: string; includeLogs: boolean; extraLogFiles?: string[] } }>(
    "/api/feedback/upload",
    async (request) => {
      return adapter.feedbackUpload(request.body as any);
    }
  );
}
