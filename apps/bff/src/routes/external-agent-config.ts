import type { FastifyInstance } from "fastify";

type ExternalAgentConfigAdapter = {
  externalAgentConfigDetect(params?: {
    includeHome?: boolean;
    cwds?: string[] | null;
  }): Promise<unknown>;
  externalAgentConfigImport(params: {
    migrationItems: Array<{
      itemType: string;
      description: string;
      cwd: string | null;
    }>;
  }): Promise<unknown>;
  gitDiffToRemote(params: {
    cwd: string;
  }): Promise<unknown>;
};

export function registerExternalAgentConfigRoutes(
  app: FastifyInstance,
  adapter: ExternalAgentConfigAdapter
): void {
  app.post<{ Body: { includeHome?: boolean; cwds?: string[] } }>(
    "/api/externalAgentConfig/detect",
    async (request) => {
      return adapter.externalAgentConfigDetect(request.body as any);
    }
  );

  app.post<{ Body: { migrationItems: Array<{ itemType: string; description: string; cwd: string | null }> } }>(
    "/api/externalAgentConfig/import",
    async (request) => {
      return adapter.externalAgentConfigImport(request.body as any);
    }
  );

  app.post<{ Body: { cwd: string } }>(
    "/api/git/diffToRemote",
    async (request) => {
      return adapter.gitDiffToRemote(request.body as any);
    }
  );
}
