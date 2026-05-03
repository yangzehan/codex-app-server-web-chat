import { projectThreadHistory } from "@codex-app-server-webchat/shared";
import type { FastifyInstance } from "fastify";
import { createQuickChatCwd, type SqliteProjectStore } from "../app-server/project-store";

type ThreadsAdapter = {
  listThreads(params?: { archived?: boolean | null; cwd?: string | null; searchTerm?: string | null }): Promise<unknown>;
  startThread(params?: { cwd?: string | null; model?: string | null; approvalPolicy?: ApprovalPolicy | null; sandbox?: SandboxMode | null }): Promise<unknown>;
  readThread(threadId: string): Promise<{ thread: any }>;
  archiveThread(threadId: string): Promise<void>;
  unarchiveThread(threadId: string): Promise<void>;
};

type ThreadQuery = {
  archived?: string;
  projectId?: string;
  searchTerm?: string;
};

type CreateThreadBody = {
  projectId?: string | null;
  quickChatTitle?: string | null;
  model?: string | null;
  approvalPolicy?: ApprovalPolicy | null;
  sandbox?: SandboxMode | null;
};

type ApprovalPolicy = "untrusted" | "on-failure" | "on-request" | "never";
type SandboxMode = "read-only" | "workspace-write" | "danger-full-access";

function notFound(message: string): Error & { statusCode?: number } {
  const error = new Error(message) as Error & { statusCode?: number };
  error.statusCode = 404;
  return error;
}

export function registerThreadRoutes(app: FastifyInstance, adapter: ThreadsAdapter, projectStore?: SqliteProjectStore): void {
  app.get<{ Querystring: ThreadQuery }>("/api/threads", async (request) => {
    const archivedStr = request.query.archived;
    const archived = archivedStr === "true" ? true : archivedStr === "false" ? false : undefined;
    const project = request.query.projectId && projectStore ? projectStore.getProject(request.query.projectId) : null;
    if (request.query.projectId && !project) {
      throw notFound("Project not found");
    }

    // If projectId is provided, use stored thread summaries
    if (project) {
      const summaries = projectStore!.getThreadSummariesForProject(project.id);
      if (summaries.length === 0) {
        return { data: [], nextCursor: null, backwardsCursor: null };
      }
      return { data: summaries, nextCursor: null, backwardsCursor: null };
    }

    return adapter.listThreads({
      archived,
      cwd: null,
      searchTerm: request.query.searchTerm?.trim() || null,
    });
  });

  app.post<{ Body: CreateThreadBody }>("/api/threads", async (request) => {
    const project = request.body?.projectId && projectStore ? projectStore.getProject(request.body.projectId) : null;
    if (request.body?.projectId && !project) {
      throw notFound("Project not found");
    }

    const quickChatTitle = request.body?.quickChatTitle?.trim();
    const cwd = project?.path ?? (quickChatTitle ? createQuickChatCwd(quickChatTitle) : null);
    const result = await adapter.startThread({
      cwd,
      model: request.body?.model ?? null,
      approvalPolicy: request.body?.approvalPolicy ?? null,
      sandbox: request.body?.sandbox ?? null,
    }) as { thread?: { id: string; cwd?: string; preview?: string; createdAt?: number; updatedAt?: number; [key: string]: unknown } };

    // Store project-thread mapping and summary if created with projectId
    if (project && result?.thread?.id) {
      projectStore!.addThreadToProject(project.id, result.thread.id);
      projectStore!.saveThreadSummary(project.id, result.thread.id, result.thread);
    }

    return result;
  });

  app.get<{ Params: { threadId: string } }>("/api/threads/:threadId", async (request) => {
    const result = await adapter.readThread(request.params.threadId);
    return projectThreadHistory(result.thread);
  });

  app.post<{ Params: { threadId: string } }>("/api/threads/:threadId/archive", async (request) => {
    await adapter.archiveThread(request.params.threadId);
    return { success: true };
  });

  app.post<{ Params: { threadId: string } }>("/api/threads/:threadId/unarchive", async (request) => {
    await adapter.unarchiveThread(request.params.threadId);
    return { success: true };
  });
}
