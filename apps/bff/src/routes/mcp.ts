type McpAdapter = {
  listMcpServers(): Promise<unknown>;
  authenticateMcpServer(serverName: string, bearerToken: string): Promise<{ success: boolean; error?: string }>;
};

export function registerMcpRoutes(app: import("fastify").FastifyInstance, adapter: McpAdapter): void {
  app.get("/api/mcp", async () => {
    return adapter.listMcpServers();
  });

  app.post<{
    Params: { serverName: string };
    Body: { bearerToken: string };
  }>("/api/mcp/:serverName/authenticate", async (request, reply) => {
    const { serverName } = request.params;
    const { bearerToken } = request.body;

    if (!bearerToken) {
      return reply.status(400).send({ error: "bearerToken is required" });
    }

    const result = await adapter.authenticateMcpServer(serverName, bearerToken);
    if (!result.success) {
      return reply.status(400).send({ error: result.error });
    }

    return { success: true };
  });
}
