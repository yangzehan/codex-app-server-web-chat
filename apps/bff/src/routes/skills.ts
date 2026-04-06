import { type FastifyInstance } from "fastify";

type SkillsAdapter = {
  listSkills(params?: { cwds?: string[]; forceReload?: boolean }): Promise<unknown>;
};

export function registerSkillsRoutes(app: FastifyInstance, adapter: SkillsAdapter): void {
  app.get("/api/skills", async (request) => {
    const { cwds, forceReload } = request.query as { cwds?: string; forceReload?: boolean };
    const params: { cwds?: string[]; forceReload?: boolean } = {};

    if (cwds) {
      params.cwds = cwds.split(",");
    }
    if (forceReload !== undefined) {
      params.forceReload = forceReload;
    }

    return adapter.listSkills(params);
  });
}
