import { afterEach, describe, expect, it, vi } from "vitest";
import { buildServer } from "../server";

function createThread(threadId: string) {
  return {
    id: threadId,
    preview: "hello",
    ephemeral: false,
    modelProvider: "openai",
    createdAt: 1,
    updatedAt: 1,
    status: "idle",
    path: null,
    cwd: "/workspace",
    cliVersion: "0.0.0",
    source: "appServer",
    agentNickname: null,
    agentRole: null,
    gitInfo: null,
    name: null,
    turns: [
      {
        id: "turn_1",
        items: [
          {
            type: "userMessage",
            id: "user_1",
            content: [{ type: "text", text: "hi" }],
          },
          {
            type: "agentMessage",
            id: "assistant_1",
            text: "hello",
            phase: null,
            memoryCitation: null,
          },
        ],
        status: "completed",
        error: null,
      },
    ],
  } as any;
}

describe("routes", () => {
  afterEach(async () => {
    vi.restoreAllMocks();
  });

  it("serves bootstrap, thread, turn, stream, and server-request routes", async () => {
    const respondToServerRequest = vi.fn(async () => undefined);
    const adapter = {
      getBootstrap: vi.fn(async () => ({
        initialize: {
          userAgent: "codex",
          codexHome: "/tmp/codex-home",
          platformFamily: "unix",
          platformOs: "linux",
        },
        defaultModel: "gpt-5.4",
        capabilities: {
          transport: "stdio",
          approvalsMode: "auto-decline",
          streamProtocol: "sse",
        },
      })),
      listThreads: vi.fn(async () => ({ data: [createThread("thr_1")], nextCursor: null })),
      listModels: vi.fn(async () => ({
        data: [{ id: "gpt-5.4", model: "gpt-5.4", displayName: "GPT-5.4", hidden: false, isDefault: true }],
        nextCursor: null,
      })),
      startThread: vi.fn(async () => ({ thread: createThread("thr_new") })),
      readThread: vi.fn(async () => ({ thread: createThread("thr_1") })),
      startTurn: vi.fn(async () => ({
        turn: {
          id: "turn_2",
          items: [],
          status: "inProgress",
          error: null,
        },
      })),
      respondToServerRequest,
    };
    const router = {
      setForegroundThread: vi.fn(async () => undefined),
      subscribe: vi.fn(() => () => undefined),
    };
    const server = buildServer({ adapter, router });

    const bootstrap = await server.inject({ method: "GET", url: "/api/session/bootstrap" });
    const threads = await server.inject({ method: "GET", url: "/api/threads" });
    const models = await server.inject({ method: "GET", url: "/api/models?includeHidden=false&limit=50" });
    const create = await server.inject({
      method: "POST",
      url: "/api/threads",
      payload: { model: "gpt-5.4", approvalPolicy: "never", sandbox: "danger-full-access" },
    });
    const detail = await server.inject({ method: "GET", url: "/api/threads/thr_1" });
    const turn = await server.inject({
      method: "POST",
      url: "/api/threads/thr_1/turns",
      payload: { inputText: "hello", model: "gpt-5.4", approvalPolicy: "never", sandbox: "danger-full-access" },
    });
    const stream = await server.inject({
      method: "GET",
      url: "/api/threads/thr_1/stream",
      headers: { "x-test-stream-once": "1" },
    });
    const serverRequestResponse = await server.inject({
      method: "POST",
      url: "/api/threads/thr_1/server-requests/req_1/respond",
      payload: { decision: "accept" },
    });

    expect(bootstrap.statusCode).toBe(200);
    expect(bootstrap.json()).toMatchObject({
      defaultModel: "gpt-5.4",
      capabilities: { streamProtocol: "sse" },
    });

    expect(threads.statusCode).toBe(200);
    expect(threads.json()).toMatchObject({ data: [{ id: "thr_1" }] });

    expect(models.statusCode).toBe(200);
    expect(models.json()).toMatchObject({ data: [{ id: "gpt-5.4" }], nextCursor: null });
    expect(adapter.listModels).toHaveBeenCalledWith({ cursor: null, limit: 50, includeHidden: false });

    expect(create.statusCode).toBe(200);
    expect(create.json()).toMatchObject({ thread: { id: "thr_new" } });
    expect(adapter.startThread).toHaveBeenCalledWith({
      cwd: null,
      model: "gpt-5.4",
      approvalPolicy: "never",
      sandbox: "danger-full-access",
    });

    expect(detail.statusCode).toBe(200);
    expect(detail.json()).toMatchObject({
      threadId: "thr_1",
      timeline: [
        {
          turnId: "turn_1",
          status: "completed",
          userText: "hi",
          assistantText: "hello",
          activityCards: [],
        },
      ],
    });

    expect(turn.statusCode).toBe(200);
    expect(turn.json()).toMatchObject({ turn: { id: "turn_2" } });
    expect(adapter.startTurn).toHaveBeenCalledWith("thr_1", "hello", {
      model: "gpt-5.4",
      approvalPolicy: "never",
      sandbox: "danger-full-access",
      sandboxPolicy: { type: "dangerFullAccess" },
    });

    expect(stream.statusCode).toBe(200);
    expect(stream.headers["content-type"]).toContain("text/event-stream");
    expect(router.setForegroundThread).toHaveBeenCalledWith("thr_1");

    expect(serverRequestResponse.statusCode).toBe(200);
    expect(respondToServerRequest).toHaveBeenCalledWith("thr_1", "req_1", { decision: "accept" });

    await server.close();
  });
});
