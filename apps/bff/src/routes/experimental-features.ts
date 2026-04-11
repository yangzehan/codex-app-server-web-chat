type ExperimentalFeaturesAdapter = {
  listExperimentalFeatures(): Promise<unknown>;
  setExperimentalFeatureEnablement(params: { enablement: Record<string, boolean> }): Promise<unknown>;
};

export function registerExperimentalFeaturesRoutes(
  app: import("fastify").FastifyInstance,
  adapter: ExperimentalFeaturesAdapter,
): void {
  app.get("/api/experimental-features", async () => {
    return adapter.listExperimentalFeatures();
  });

  app.post<{ Body: { enablement: Record<string, boolean> } }>(
    "/api/experimental-features/enablement",
    async (request) => {
      return adapter.setExperimentalFeatureEnablement({ enablement: request.body.enablement });
    }
  );
}
