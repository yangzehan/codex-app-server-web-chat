import { describe, expect, it } from "vitest";
import { CodexSessionAdapter } from "./session-adapter";
import { PendingRequestRegistry } from "./pending-request-registry";

type RequestCall = {
  method: string;
  params: unknown;
};

type NotificationCall = {
  method: string;
  params?: unknown;
};

type ServerRequestMessage = {
  id: string;
  method: string;
  params: Record<string, unknown>;
};

class FakeJsonRpcClient {
  public readonly requestCalls: RequestCall[] = [];
  public readonly notifications: NotificationCall[] = [];
  public readonly responses: Array<{ id: string; result: unknown }> = [];

  private readonly requestHandlers = new Map<string, (params: unknown) => unknown>();
  private serverRequestListener: ((message: ServerRequestMessage) => void) | null = null;

  onRequest(method: string, handler: (params: unknown) => unknown): void {
    this.requestHandlers.set(method, handler);
  }

  async request<T>(method: string, params: unknown): Promise<T> {
    this.requestCalls.push({ method, params });
    const handler = this.requestHandlers.get(method);

    if (!handler) {
      throw new Error(`Unhandled request: ${method}`);
    }

    return handler(params) as T;
  }

  notify(method: string, params?: unknown): void {
    this.notifications.push({ method, params });
  }

  onServerRequest(listener: (message: ServerRequestMessage) => void): void {
    this.serverRequestListener = listener;
  }

  respond(id: string | number, result: unknown): void {
    this.responses.push({ id, result });
  }

  emitServerRequest(message: ServerRequestMessage): void {
    this.serverRequestListener?.(message);
  }
}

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
    turns: [],
  } as any;
}

describe("CodexSessionAdapter", () => {
  it("sends initialize then initialized and returns bootstrap data", async () => {
    const client = new FakeJsonRpcClient();
    client.onRequest("initialize", () => ({
      userAgent: "codex",
      codexHome: "/tmp/codex-home",
      platformFamily: "unix",
      platformOs: "linux",
    }));

    const adapter = new CodexSessionAdapter(client, { defaultModel: "gpt-5.4" });
    const bootstrap = await adapter.initialize();

    expect(client.requestCalls).toEqual([
      {
        method: "initialize",
        params: {
          clientInfo: {
            name: "codex-app-server-webchat",
            version: "0.0.0",
          },
          capabilities: {
            experimentalApi: true,
          },
        },
      },
    ]);
    expect(client.notifications).toEqual([{ method: "initialized", params: undefined }]);
    expect(bootstrap).toEqual({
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
    });
  });

  it("reads and starts threads with MVP defaults, cwd, model, and approval policy", async () => {
    const client = new FakeJsonRpcClient();
    client.onRequest("thread/read", () => ({ thread: createThread("thr_read") }));
    client.onRequest("thread/start", () => ({
      thread: createThread("thr_started"),
      model: "gpt-5.4",
      modelProvider: "openai",
      serviceTier: null,
      cwd: "/workspace/project",
      approvalPolicy: "never",
      approvalsReviewer: "user",
      sandbox: { mode: "workspace-write", network_access: false, writable_roots: [] },
      reasoningEffort: null,
    }));

    const adapter = new CodexSessionAdapter(client);

    await adapter.readThread("thr_read");
    await adapter.startThread({ cwd: "/workspace/project", model: "gpt-5.4", approvalPolicy: "on-request", sandbox: "danger-full-access" });

    expect(client.requestCalls).toEqual([
      {
        method: "thread/read",
        params: {
          threadId: "thr_read",
          includeTurns: true,
        },
      },
      {
        method: "thread/start",
        params: {
          cwd: "/workspace/project",
          model: "gpt-5.4",
          approvalPolicy: "on-request",
          sandbox: "danger-full-access",
          experimentalRawEvents: false,
          persistExtendedHistory: true,
        },
      },
    ]);
  });

  it("lazily resumes inactive threads before starting a turn", async () => {
    const client = new FakeJsonRpcClient();
    client.onRequest("thread/resume", () => ({
      thread: createThread("thr_1"),
      model: "gpt-5.4",
      modelProvider: "openai",
      serviceTier: null,
      cwd: "/workspace",
      approvalPolicy: "never",
      approvalsReviewer: "user",
      sandbox: { mode: "workspace-write", network_access: false, writable_roots: [] },
      reasoningEffort: null,
    }));
    client.onRequest("turn/start", () => ({
      turn: {
        id: "turn_1",
        items: [],
        status: "inProgress",
        error: null,
      },
    }));

    const adapter = new CodexSessionAdapter(client);

    await adapter.startTurn("thr_1", "hello", {
      model: "gpt-5.4",
      approvalPolicy: "never",
      sandbox: "danger-full-access",
      sandboxPolicy: { type: "dangerFullAccess" },
    });
    await adapter.startTurn("thr_1", "again");

    expect(client.requestCalls).toEqual([
      {
        method: "thread/resume",
        params: {
          threadId: "thr_1",
          model: "gpt-5.4",
          approvalPolicy: "never",
          sandbox: "danger-full-access",
          persistExtendedHistory: true,
        },
      },
      {
        method: "turn/start",
        params: {
          threadId: "thr_1",
          input: [{ type: "text", text: "hello" }],
          model: "gpt-5.4",
          approvalPolicy: "never",
          sandboxPolicy: { type: "dangerFullAccess" },
        },
      },
      {
        method: "turn/start",
        params: {
          threadId: "thr_1",
          input: [{ type: "text", text: "again" }],
        },
      },
    ]);
  });

  it("lists threads with cwd and search filters", async () => {
    const client = new FakeJsonRpcClient();
    client.onRequest("thread/list", () => ({ data: [createThread("thr_1")], nextCursor: null }));

    const adapter = new CodexSessionAdapter(client);

    await adapter.listThreads({ archived: false, cwd: "/workspace/project", searchTerm: "setup" });

    expect(client.requestCalls).toEqual([
      {
        method: "thread/list",
        params: {
          archived: false,
          cwd: "/workspace/project",
          searchTerm: "setup",
        },
      },
    ]);
  });

  it("lists available models", async () => {
    const client = new FakeJsonRpcClient();
    client.onRequest("model/list", () => ({
      data: [{ id: "gpt-5.4", model: "gpt-5.4", displayName: "GPT-5.4", hidden: false, isDefault: true }],
      nextCursor: null,
    }));

    const adapter = new CodexSessionAdapter(client);

    await adapter.listModels({ includeHidden: false, limit: 50, cursor: null });

    expect(client.requestCalls).toEqual([
      {
        method: "model/list",
        params: {
          includeHidden: false,
          limit: 50,
          cursor: null,
        },
      },
    ]);
  });

  it("resumes inactive threads with the supplied cwd and sets thread names", async () => {
    const client = new FakeJsonRpcClient();
    client.onRequest("thread/resume", () => ({
      thread: createThread("thr_1"),
      model: "gpt-5.4",
      modelProvider: "openai",
      serviceTier: null,
      cwd: "/workspace/project",
      approvalPolicy: "never",
      approvalsReviewer: "user",
      sandbox: { mode: "workspace-write", network_access: false, writable_roots: [] },
      reasoningEffort: null,
    }));
    client.onRequest("thread/name/set", () => ({}));

    const adapter = new CodexSessionAdapter(client);

    await adapter.ensureResumed("thr_1", { cwd: "/workspace/project" });
    await adapter.setThreadName("thr_1", "First prompt");

    expect(client.requestCalls).toEqual([
      {
        method: "thread/resume",
        params: {
          threadId: "thr_1",
          cwd: "/workspace/project",
          persistExtendedHistory: true,
        },
      },
      {
        method: "thread/name/set",
        params: {
          threadId: "thr_1",
          name: "First prompt",
        },
      },
    ]);
  });

  it("returns cached bootstrap data without reinitializing", async () => {
    const client = new FakeJsonRpcClient();
    client.onRequest("initialize", () => ({
      userAgent: "codex",
      codexHome: "/tmp/codex-home",
      platformFamily: "unix",
      platformOs: "linux",
    }));

    const adapter = new CodexSessionAdapter(client, { defaultModel: null });

    await adapter.initialize();
    const bootstrap = await adapter.getBootstrap();

    expect(client.requestCalls).toHaveLength(1);
    expect(bootstrap.defaultModel).toBeNull();
  });

  it("auto-declines approval-like server requests and emits backend errors when no registry provided", async () => {
    const events: Array<{ type: string; threadId: string; message: string }> = [];
    const client = new FakeJsonRpcClient();
    const adapter = new CodexSessionAdapter(client, {
      onUiEvent(event) {
        if (event.type === "thread_stream_error") {
          events.push(event);
        }
      },
    });

    void adapter;
    client.emitServerRequest({
      id: "req_1",
      method: "item/fileChange/requestApproval",
      params: {
        threadId: "thr_1",
        turnId: "turn_1",
        itemId: "item_1",
      },
    });

    expect(client.responses).toEqual([
      {
        id: "req_1",
        result: {
          decision: "decline",
        },
      },
    ]);
    expect(events).toEqual([
      {
        type: "thread_stream_error",
        threadId: "thr_1",
        message: "Auto-declined server request: item/fileChange/requestApproval",
      },
    ]);
  });

  it("publishes command execution approval as pending request instead of auto-declining", async () => {
    const uiEvents: Array<{ type: string; threadId: string; [key: string]: unknown }> = [];
    const client = new FakeJsonRpcClient();
    const registry = new PendingRequestRegistry();
    const adapter = new CodexSessionAdapter(client, {
      pendingRequestRegistry: registry,
      onUiEvent(event) {
        if (event.type === "server_request_pending") {
          uiEvents.push(event as any);
        }
      },
    });

    client.emitServerRequest({
      id: "req_2",
      method: "item/commandExecution/requestApproval",
      params: {
        threadId: "thr_1",
        turnId: "turn_1",
        itemId: "item_2",
        command: "npm install",
      },
    });

    // Should NOT auto-decline
    expect(client.responses).toEqual([]);
    // Should publish as pending request
    expect(uiEvents).toEqual([
      {
        type: "server_request_pending",
        threadId: "thr_1",
        request: {
          requestId: "req_2",
          threadId: "thr_1",
          turnId: "turn_1",
          kind: "commandApproval",
          itemId: "item_2",
          command: "npm install",
          cwd: "",
          reason: null,
          commandActions: null,
          proposedExecpolicyAmendment: null,
          availableDecisions: null,
        },
      },
    ]);
  });

  it("publishes file change approval as pending request instead of auto-declining", async () => {
    const uiEvents: Array<{ type: string; threadId: string; [key: string]: unknown }> = [];
    const client = new FakeJsonRpcClient();
    const registry = new PendingRequestRegistry();
    const adapter = new CodexSessionAdapter(client, {
      pendingRequestRegistry: registry,
      onUiEvent(event) {
        if (event.type === "server_request_pending") {
          uiEvents.push(event as any);
        }
      },
    });

    client.emitServerRequest({
      id: "req_3",
      method: "item/fileChange/requestApproval",
      params: {
        threadId: "thr_1",
        turnId: "turn_1",
        itemId: "item_3",
        reason: "write files",
        grantRoot: "/workspace",
      },
    });

    // Should NOT auto-decline
    expect(client.responses).toEqual([]);
    // Should publish as pending request
    expect(uiEvents).toEqual([
      {
        type: "server_request_pending",
        threadId: "thr_1",
        request: {
          requestId: "req_3",
          threadId: "thr_1",
          turnId: "turn_1",
          kind: "fileChangeApproval",
          itemId: "item_3",
          reason: "write files",
          changesSummary: [{ path: "/workspace", kind: "grantRoot" }],
        },
      },
    ]);
  });

  it("responds to approval requests with the original JSON-RPC id", async () => {
    const client = new FakeJsonRpcClient();
    const registry = new PendingRequestRegistry();
    const adapter = new CodexSessionAdapter(client, { pendingRequestRegistry: registry });

    client.emitServerRequest({
      id: 42 as any,
      method: "item/commandExecution/requestApproval",
      params: {
        threadId: "thr_1",
        turnId: "turn_1",
        itemId: "item_2",
        command: "npm test",
      },
    });

    await adapter.respondToServerRequest("thr_1", "42", { decision: "accept" });

    expect(client.responses).toEqual([{ id: 42, result: { decision: "accept" } }]);
  });

  it("declines and steers the active turn when approval feedback is supplied", async () => {
    const client = new FakeJsonRpcClient();
    client.onRequest("turn/steer", () => ({ turnId: "turn_1" }));
    const registry = new PendingRequestRegistry();
    const adapter = new CodexSessionAdapter(client, { pendingRequestRegistry: registry });

    client.emitServerRequest({
      id: "req_4",
      method: "item/commandExecution/requestApproval",
      params: {
        threadId: "thr_1",
        turnId: "turn_1",
        itemId: "item_4",
        command: "rm -rf dist",
      },
    });

    await adapter.respondToServerRequest("thr_1", "req_4", {
      decision: "decline",
      input: "Do not delete dist; inspect it first.",
    });

    expect(client.responses).toEqual([{ id: "req_4", result: { decision: "decline" } }]);
    expect(client.requestCalls).toEqual([
      {
        method: "turn/steer",
        params: {
          threadId: "thr_1",
          expectedTurnId: "turn_1",
          input: [{ type: "text", text: "Do not delete dist; inspect it first." }],
        },
      },
    ]);
  });
});
