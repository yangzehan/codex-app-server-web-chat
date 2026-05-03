import fs from "fs";
import os from "os";
import path from "path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SqliteProjectStore } from "../app-server/project-store";
import { buildServer } from "../server";

function createThread(threadId: string, cwd: string, name: string | null = null) {
  return {
    id: threadId,
    preview: "hello",
    ephemeral: false,
    modelProvider: "openai",
    createdAt: 1,
    updatedAt: 1,
    status: "idle",
    path: null,
    cwd,
    cliVersion: "0.0.0",
    source: "appServer",
    agentNickname: null,
    agentRole: null,
    gitInfo: null,
    name,
    turns: [],
  } as any;
}

let tempDir: string;
let workspaceDir: string;
let projectStore: SqliteProjectStore;

beforeEach(() => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "codex-project-routes-"));
  workspaceDir = path.join(tempDir, "demo");
  fs.mkdirSync(workspaceDir);
  projectStore = new SqliteProjectStore(path.join(tempDir, "app.db"));
});

afterEach(() => {
  projectStore.close();
  fs.rmSync(tempDir, { recursive: true, force: true });
});

describe("project routes", () => {
  it("manages projects and scopes thread list/start requests to the project cwd", async () => {
    const adapter = {
      getBootstrap: vi.fn(),
      listThreads: vi.fn(async () => ({ data: [createThread("thr_1", workspaceDir, "Scoped")], nextCursor: null })),
      startThread: vi.fn(async () => ({ thread: createThread("thr_new", workspaceDir, null) })),
      readThread: vi.fn(),
      startTurn: vi.fn(),
      abortTurn: vi.fn(),
      respondToServerRequest: vi.fn(),
      archiveThread: vi.fn(),
      unarchiveThread: vi.fn(),
    };
    const router = {
      setForegroundThread: vi.fn(async () => undefined),
      subscribe: vi.fn(() => () => undefined),
      subscribeGlobal: vi.fn(() => () => undefined),
    };
    const logger = { getByThread: vi.fn(() => []) } as any;
    const server = buildServer({ adapter: adapter as any, router, logger, projectStore });

    const created = await server.inject({
      method: "POST",
      url: "/api/projects",
      payload: { path: workspaceDir },
    });
    const project = created.json();

    const listProjects = await server.inject({ method: "GET", url: "/api/projects" });
    const threads = await server.inject({ method: "GET", url: `/api/threads?projectId=${project.id}&searchTerm=scoped` });
    const newThread = await server.inject({
      method: "POST",
      url: "/api/threads",
      payload: { projectId: project.id },
    });
    const renamed = await server.inject({
      method: "PATCH",
      url: `/api/projects/${project.id}`,
      payload: { name: "Renamed" },
    });

    expect(created.statusCode).toBe(200);
    expect(project).toMatchObject({ name: "demo", path: workspaceDir });
    expect(listProjects.json()).toMatchObject({ data: [{ id: project.id, name: "demo", path: workspaceDir }] });
    expect(threads.statusCode).toBe(200);
    expect(newThread.statusCode).toBe(200);
    expect(renamed.json()).toMatchObject({ id: project.id, name: "Renamed" });
    expect(adapter.listThreads).not.toHaveBeenCalled();
    expect(adapter.startThread).toHaveBeenCalledWith({
      cwd: workspaceDir,
      model: null,
      approvalPolicy: null,
      sandbox: null,
    });
    // Verify thread summary was stored for project (check before deleting project)
    const storedThreads = projectStore.getThreadSummariesForProject(project.id);
    expect(storedThreads).toHaveLength(1);
    expect(storedThreads[0].id).toBe("thr_new");

    // Delete the project
    const removed = await server.inject({ method: "DELETE", url: `/api/projects/${project.id}` });
    expect(removed.statusCode).toBe(200);
    expect(fs.existsSync(workspaceDir)).toBe(true);
  });
});
