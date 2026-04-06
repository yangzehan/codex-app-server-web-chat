import type { FastifyInstance } from "fastify";

type BootstrapAdapter = {
  getBootstrap(): Promise<unknown>;
};

export function registerBootstrapRoutes(app: FastifyInstance, adapter: BootstrapAdapter): void {
  app.get("/api/session/bootstrap", async () => {
    return adapter.getBootstrap();
  });
}
