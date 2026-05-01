import type { FastifyInstance } from "fastify";
import type { SqliteProjectStore } from "../app-server/project-store";

type ProjectBody = {
  path?: string;
  name?: string | null;
};

type RenameBody = {
  name?: string;
};

function badRequest(message: string): Error & { statusCode?: number } {
  const error = new Error(message) as Error & { statusCode?: number };
  error.statusCode = 400;
  return error;
}

function notFound(message: string): Error & { statusCode?: number } {
  const error = new Error(message) as Error & { statusCode?: number };
  error.statusCode = 404;
  return error;
}

export function registerProjectRoutes(app: FastifyInstance, projectStore: SqliteProjectStore): void {
  app.get("/api/projects", async () => ({ data: projectStore.listProjects() }));

  app.post<{ Body: ProjectBody }>("/api/projects", async (request) => {
    if (!request.body?.path) {
      throw badRequest("Project path is required");
    }
    return projectStore.createProject({ path: request.body.path, name: request.body.name });
  });

  app.patch<{ Params: { projectId: string }; Body: RenameBody }>("/api/projects/:projectId", async (request) => {
    if (!request.body?.name) {
      throw badRequest("Project name is required");
    }
    try {
      return projectStore.renameProject(request.params.projectId, request.body.name);
    } catch (error) {
      if (error instanceof Error && error.message === "Project not found") {
        throw notFound(error.message);
      }
      throw error;
    }
  });

  app.delete<{ Params: { projectId: string } }>("/api/projects/:projectId", async (request) => {
    try {
      projectStore.removeProject(request.params.projectId);
      return { success: true };
    } catch (error) {
      if (error instanceof Error && error.message === "Project not found") {
        throw notFound(error.message);
      }
      throw error;
    }
  });
}
