type McpAdapter = {
  listMcpServers(): Promise<unknown>;
};

export function registerMcpRoutes(app: import("fastify").FastifyInstance, adapter: McpAdapter): void {
  app.get("/api/mcp", async () => {
    return adapter.listMcpServers();
  });
}
