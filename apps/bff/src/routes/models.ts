type ModelAdapter = {
  listModels(params?: { cursor?: string | null; limit?: number | null; includeHidden?: boolean | null }): Promise<unknown>;
};

function parseBoolean(value: unknown): boolean | null {
  if (value === "true" || value === true) return true;
  if (value === "false" || value === false) return false;
  return null;
}

function parseLimit(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value !== "string" || !value.trim()) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function registerModelRoutes(app: import("fastify").FastifyInstance, adapter: ModelAdapter): void {
  app.get("/api/models", async (request) => {
    const query = request.query as { cursor?: string; limit?: string | number; includeHidden?: string | boolean };
    return adapter.listModels({
      cursor: query.cursor ?? null,
      limit: parseLimit(query.limit),
      includeHidden: parseBoolean(query.includeHidden),
    });
  });
}
