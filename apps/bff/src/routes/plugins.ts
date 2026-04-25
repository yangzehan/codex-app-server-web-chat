type PluginsAdapter = {
  listPlugins(params?: { cwds?: string[]; forceRemoteSync?: boolean }): Promise<unknown>;
  readPlugin(params: { marketplaceName: string; pluginName: string; marketplacePath: string }): Promise<unknown>;
  installPlugin(params: { marketplaceName: string; marketplacePath: string }): Promise<unknown>;
  uninstallPlugin(params: { marketplaceName: string; marketplacePath: string }): Promise<unknown>;
};

export function registerPluginsRoutes(
  app: import("fastify").FastifyInstance,
  adapter: PluginsAdapter,
): void {
  app.get("/api/plugins", async (request) => {
    const { cwds, forceRemoteSync } = request.query as { cwds?: string; forceRemoteSync?: boolean };
    const params: { cwds?: string[]; forceRemoteSync?: boolean } = {};
    if (cwds) {
      params.cwds = cwds.split(",");
    }
    if (forceRemoteSync !== undefined) {
      params.forceRemoteSync = forceRemoteSync;
    }
    return adapter.listPlugins(params);
  });

  app.get<{ Params: { marketplaceName: string; pluginName: string; marketplacePath: string } }>(
    "/api/plugins/:marketplaceName/:pluginName/*",
    async (request) => {
      const marketplacePath = "/" + request.url.split("/").slice(5).join("/");
      return adapter.readPlugin({ marketplaceName: request.params.marketplaceName, pluginName: request.params.pluginName, marketplacePath });
    }
  );

  app.post<{ Body: { marketplaceName: string; marketplacePath: string } }>(
    "/api/plugins/install",
    async (request) => {
      return adapter.installPlugin(request.body);
    }
  );

  app.post<{ Body: { marketplaceName: string; marketplacePath: string } }>(
    "/api/plugins/uninstall",
    async (request) => {
      return adapter.uninstallPlugin(request.body);
    }
  );
}
