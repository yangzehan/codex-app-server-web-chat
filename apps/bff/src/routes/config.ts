type ConfigAdapter = {
  getConfig(params: { includeLayers: boolean; cwd?: string }): Promise<unknown>;
  saveConfig(params: { edits: Array<{ keyPath: string; value: unknown; mergeStrategy: string }>; filePath?: string; expectedVersion?: string; reloadUserConfig?: boolean }): Promise<unknown>;
  readConfigFile(filePath: string): Promise<{ content: string }>;
  writeConfigFile(filePath: string, content: string): Promise<unknown>;
};

export function registerConfigRoutes(
  app: import("fastify").FastifyInstance,
  adapter: ConfigAdapter,
): void {
  app.get("/api/config", async () => {
    return adapter.getConfig({ includeLayers: true });
  });

  app.get<{ Params: { type: "system" | "user" } }>("/api/config/file/:type", async (request) => {
    const { type } = request.params;
    const filePath = type === "system" ? "/etc/codex/config.toml" : `${process.env.HOME}/.codex/config.toml`;
    return adapter.readConfigFile(filePath);
  });

  app.post<{ Params: { type: "system" | "user" }; Body: { content: string } }>("/api/config/file/:type", async (request) => {
    const { type } = request.params;
    const { content } = request.body;
    const filePath = type === "system" ? "/etc/codex/config.toml" : `${process.env.HOME}/.codex/config.toml`;
    return adapter.writeConfigFile(filePath, content);
  });

  app.post<{ Body: { edits: Array<{ keyPath: string; value: unknown; mergeStrategy: string }>; reloadUserConfig?: boolean } }>("/api/config", async (request) => {
    return adapter.saveConfig(request.body);
  });
}
