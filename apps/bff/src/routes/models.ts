type ModelAdapter = {
  listModels(params?: {
    cursor?: string | null;
    limit?: number | null;
    includeHidden?: boolean | null;
  }): Promise<unknown>;
};

export function registerModelRoutes(
  app: import("fastify").FastifyInstance,
  adapter: ModelAdapter,
): void {
  app.get("/api/models", async (request) => {
    const { cursor, limit, includeHidden } = request.query as {
      cursor?: string;
      limit?: number;
      includeHidden?: boolean;
    };
    return adapter.listModels({
      cursor: cursor ?? null,
      limit: limit ?? null,
      includeHidden: includeHidden ?? null,
    });
  });
}
