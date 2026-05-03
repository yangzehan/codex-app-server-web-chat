import { PendingRequestRegistry } from "./pending-request-registry";

type InitializeResponse = {
  userAgent: string;
  codexHome: string;
  platformFamily: string;
  platformOs: string;
};

type InitializeBootstrap = {
  initialize: InitializeResponse;
  defaultModel: string | null;
  capabilities: {
    transport: "stdio";
    approvalsMode: "auto-decline";
    streamProtocol: "sse";
  };
};

type JsonRpcLike = {
  request<T>(method: string, params?: unknown): Promise<T>;
  notify(method: string, params?: unknown): void;
  onServerRequest(listener: (message: unknown) => void): (() => void) | void;
  respond(id: string | number, result: unknown): void;
};

type ServerRequestMessage = {
  id: string | number;
  method: string;
  params?: Record<string, unknown>;
};

type AdapterOptions = {
  defaultModel?: string | null;
  pendingRequestRegistry?: PendingRequestRegistry;
  onUiEvent?: (event: { type: string; threadId: string; [key: string]: unknown }) => void;
};

type ApprovalPolicy = "untrusted" | "on-failure" | "on-request" | "never";

type ThreadRuntimeOverrides = {
  cwd?: string | null;
  model?: string | null;
  approvalPolicy?: ApprovalPolicy | null;
  sandbox?: "read-only" | "workspace-write" | "danger-full-access" | null;
  sandboxPolicy?: { type: "dangerFullAccess" } | null;
};

type ServerRequestResponseBody = Record<string, unknown> & {
  decision?: unknown;
  input?: unknown;
};

const DEFAULT_CLIENT_INFO = {
  name: "codex-app-server-webchat",
  version: "0.0.0",
};

const DEFAULT_INITIALIZE_CAPABILITIES = {
  experimentalApi: true,
};

const DEFAULT_CAPABILITIES = {
  transport: "stdio" as const,
  approvalsMode: "auto-decline" as const,
  streamProtocol: "sse" as const,
};

function normalizeDecision(value: unknown): "accept" | "acceptForSession" | "decline" | "cancel" {
  if (value === "accept" || value === "acceptForSession" || value === "decline" || value === "cancel") {
    return value;
  }
  throw new Error("Invalid server request decision");
}

function buildApprovalResponse(response: unknown): { decision: "accept" | "acceptForSession" | "decline" | "cancel" } {
  if (!response || typeof response !== "object") {
    throw new Error("Invalid server request response");
  }
  return { decision: normalizeDecision((response as ServerRequestResponseBody).decision) };
}

function approvalFeedbackInput(response: unknown): string {
  if (!response || typeof response !== "object") {
    return "";
  }
  const input = (response as ServerRequestResponseBody).input;
  return typeof input === "string" ? input.trim() : "";
}

function buildPendingUiRequest(requestId: string, threadId: string, method: string, params: Record<string, unknown>) {
  const turnId = typeof params.turnId === "string" ? params.turnId : null;
  const itemId = typeof params.itemId === "string" ? params.itemId : "";
  const reason = typeof params.reason === "string" ? params.reason : null;

  if (method === "item/commandExecution/requestApproval") {
    return {
      requestId,
      threadId,
      turnId,
      kind: "commandApproval" as const,
      itemId,
      command: typeof params.command === "string" ? params.command : "",
      cwd: typeof params.cwd === "string" ? params.cwd : "",
      reason,
      commandActions: Array.isArray(params.commandActions) ? params.commandActions : null,
      proposedExecpolicyAmendment: Array.isArray(params.proposedExecpolicyAmendment) ? params.proposedExecpolicyAmendment : null,
      availableDecisions: Array.isArray(params.availableDecisions) ? params.availableDecisions : null,
    };
  }

  if (method === "item/fileChange/requestApproval") {
    const grantRoot = typeof params.grantRoot === "string" ? params.grantRoot : null;
    return {
      requestId,
      threadId,
      turnId,
      kind: "fileChangeApproval" as const,
      itemId,
      reason,
      changesSummary: grantRoot ? [{ path: grantRoot, kind: "grantRoot" }] : [],
    };
  }

  return null;
}

export class CodexSessionAdapter {
  private readonly activeThreads = new Set<string>();
  private readonly defaultModel: string | null;
  private readonly pendingRequestRegistry?: PendingRequestRegistry;
  private readonly onUiEvent?: AdapterOptions["onUiEvent"];
  private initializePromise: Promise<InitializeBootstrap> | null = null;
  private currentTurnId: string | null = null;
  // Stored MCP tokens for auto-authentication
  private readonly storedMcpTokens = new Map<string, string>();

  constructor(
    private readonly client: JsonRpcLike,
    options: AdapterOptions = {},
  ) {
    this.defaultModel = options.defaultModel ?? null;
    this.pendingRequestRegistry = options.pendingRequestRegistry;
    this.onUiEvent = options.onUiEvent;
    this.client.onServerRequest((message) => {
      this.handleServerRequest(message);
    });
  }

  async initialize(): Promise<InitializeBootstrap> {
    if (this.initializePromise) {
      return this.initializePromise;
    }

    this.initializePromise = this.client
      .request<InitializeResponse>("initialize", {
        clientInfo: DEFAULT_CLIENT_INFO,
        capabilities: DEFAULT_INITIALIZE_CAPABILITIES,
      })
      .then((initialize) => {
        this.client.notify("initialized");
        return {
          initialize,
          defaultModel: this.defaultModel,
          capabilities: DEFAULT_CAPABILITIES,
        };
      });

    return this.initializePromise;
  }

  async listThreads(params?: { archived?: boolean | null; cwd?: string | null; searchTerm?: string | null }): Promise<unknown> {
    return this.client.request("thread/list", {
      archived: params?.archived ?? null,
      ...(params?.cwd ? { cwd: params.cwd } : {}),
      ...(params?.searchTerm ? { searchTerm: params.searchTerm } : {}),
    });
  }

  async listSkills(params?: { cwds?: string[]; forceReload?: boolean }): Promise<unknown> {
    return this.client.request("skills/list", params ?? {});
  }

  async listMcpServers(): Promise<unknown> {
    return this.client.request("mcpServerStatus/list", {});
  }

  async listModels(params?: { cursor?: string | null; limit?: number | null; includeHidden?: boolean | null }): Promise<unknown> {
    return this.client.request("model/list", params ?? {});
  }

  async listPlugins(params?: { cwds?: string[]; forceRemoteSync?: boolean }): Promise<unknown> {
    return this.client.request("plugin/list", params ?? {});
  }

  async readPlugin(params: { marketplaceName: string; pluginName: string; marketplacePath: string }): Promise<unknown> {
    return this.client.request("plugin/read", params);
  }

  async installPlugin(params: { marketplaceName: string; marketplacePath: string }): Promise<unknown> {
    return this.client.request("plugin/install", params);
  }

  async uninstallPlugin(params: { marketplaceName: string; marketplacePath: string }): Promise<unknown> {
    return this.client.request("plugin/uninstall", params);
  }

  async listApps(params?: { cursor?: string; limit?: number; threadId?: string; forceRefetch?: boolean }): Promise<unknown> {
    return this.client.request("app/list", params ?? {});
  }

  async getAccount(params: { refreshToken: boolean }): Promise<unknown> {
    return this.client.request("account/read", params);
  }

  async loginAccount(params: { loginId?: string }): Promise<unknown> {
    return this.client.request("account/login/start", params);
  }

  async logoutAccount(): Promise<unknown> {
    return this.client.request("account/logout", {});
  }

  async getAccountRateLimits(): Promise<unknown> {
    return this.client.request("account/rateLimits/read", {});
  }

  async getConfig(params: { includeLayers: boolean; cwd?: string }): Promise<unknown> {
    return this.client.request("config/read", params);
  }

  async saveConfig(params: { edits: Array<{ keyPath: string; value: unknown; mergeStrategy: string }>; filePath?: string; expectedVersion?: string; reloadUserConfig?: boolean }): Promise<unknown> {
    return this.client.request("config/batchWrite", params);
  }

  async readConfigFile(filePath: string): Promise<{ content: string }> {
    const result = await this.client.request<{ dataBase64?: string; content?: string }>("fs/readFile", { path: filePath, encoding: "utf-8" });
    if (result.dataBase64) {
      return { content: atob(result.dataBase64) };
    }
    return { content: result.content || "" };
  }

  async writeConfigFile(filePath: string, content: string): Promise<unknown> {
    return this.client.request("fs/writeFile", { path: filePath, dataBase64: btoa(content) });
  }

  async readSkillFile(path: string): Promise<unknown> {
    return this.client.request("fs/readFile", { path, encoding: "utf-8" });
  }

  async readThread(threadId: string): Promise<any> {
    return this.client.request("thread/read", {
      threadId,
      includeTurns: true,
    });
  }

  async startThread(params?: ThreadRuntimeOverrides): Promise<any> {
    const response = await this.client.request<{ thread: { id: string } }>("thread/start", {
      ...(params?.cwd ? { cwd: params.cwd } : {}),
      ...(params?.model ? { model: params.model } : {}),
      ...(params?.approvalPolicy ? { approvalPolicy: params.approvalPolicy } : {}),
      ...(params?.sandbox ? { sandbox: params.sandbox } : {}),
      experimentalRawEvents: false,
      persistExtendedHistory: true,
    });
    this.activeThreads.add(response.thread.id);
    return response;
  }

  async archiveThread(threadId: string): Promise<void> {
    await this.client.request("thread/archive", { threadId });
  }

  async unarchiveThread(threadId: string): Promise<void> {
    await this.client.request("thread/unarchive", { threadId });
  }

  async ensureResumed(threadId: string, params?: ThreadRuntimeOverrides): Promise<void> {
    if (this.activeThreads.has(threadId)) {
      return;
    }

    await this.client.request("thread/resume", {
      threadId,
      ...(params?.cwd ? { cwd: params.cwd } : {}),
      ...(params?.model ? { model: params.model } : {}),
      ...(params?.approvalPolicy ? { approvalPolicy: params.approvalPolicy } : {}),
      ...(params?.sandbox ? { sandbox: params.sandbox } : {}),
      persistExtendedHistory: true,
    });
    this.activeThreads.add(threadId);
  }

  async setThreadName(threadId: string, name: string): Promise<unknown> {
    return this.client.request("thread/name/set", { threadId, name });
  }

  async startTurn(threadId: string, inputText: string, overrides?: Omit<ThreadRuntimeOverrides, "cwd">): Promise<any> {
    await this.ensureResumed(threadId, overrides);

    const response = await this.client.request<{ turn?: { id?: string } }>("turn/start", {
      threadId,
      input: [{ type: "text", text: inputText }],
      ...(overrides?.model ? { model: overrides.model } : {}),
      ...(overrides?.approvalPolicy ? { approvalPolicy: overrides.approvalPolicy } : {}),
      ...(overrides?.sandboxPolicy ? { sandboxPolicy: overrides.sandboxPolicy } : {}),
    });
    // Store the turnId for abort
    if (response.turn?.id) {
      this.currentTurnId = response.turn.id;
    }
    return response;
  }

  async abortTurn(threadId: string): Promise<any> {
    // Use notify() instead of request() because turn/interrupt may block waiting for stdin
    // The interrupt signal is sent asynchronously and doesn't need a response
    try {
      const params = this.currentTurnId
        ? { threadId, turnId: this.currentTurnId }
        : { threadId };
      this.client.notify("turn/interrupt", params);
    } catch {
      // Ignore errors - we just want to signal interrupt
    }
  }

  async unsubscribeThread(threadId: string): Promise<void> {
    await this.client.request("thread/unsubscribe", { threadId });
    this.activeThreads.delete(threadId);
  }

  async getBootstrap(): Promise<InitializeBootstrap> {
    return this.initialize();
  }

  async respondToServerRequest(threadId: string, requestId: string, response: unknown): Promise<void> {
    const request = this.pendingRequestRegistry?.get(requestId);
    if (!request) {
      throw new Error(`Pending request not found: ${requestId}`);
    }

    const approvalResponse = buildApprovalResponse(response);
    const feedbackInput = approvalFeedbackInput(response);

    this.client.respond(request.rpcId, approvalResponse);

    this.pendingRequestRegistry?.remove(requestId);

    this.onUiEvent?.({
      type: "server_request_resolved",
      threadId,
      requestId,
    });

    if (approvalResponse.decision === "decline" && feedbackInput) {
      const turnId = typeof request.params.turnId === "string" ? request.params.turnId : null;
      if (!turnId) {
        throw new Error("Cannot send approval feedback without an active turn id");
      }
      await this.client.request("turn/steer", {
        threadId,
        expectedTurnId: turnId,
        input: [{ type: "text", text: feedbackInput }],
      });
    }
  }

  async authenticateMcpServer(serverName: string, bearerToken: string): Promise<{ success: boolean; error?: string }> {
    const request = this.pendingRequestRegistry?.findMcpElicitationByServer(serverName);
    if (request) {
      // There's a pending request - respond with the token (this validates it)
      this.client.respond(request.rpcId, {
        action: "accept",
        content: { bearerToken },
        _meta: null,
      });

      // Remove from registry
      this.pendingRequestRegistry?.remove(request.requestId);

      // Emit UI event for resolution
      this.onUiEvent?.({
        type: "server_request_resolved",
        threadId: request.threadId,
        requestId: request.requestId,
      });

      // Also store the token for future auto-auth
      this.storedMcpTokens.set(serverName, bearerToken);

      return { success: true };
    }

    // No pending request - store the token for future auto-auth
    this.storedMcpTokens.set(serverName, bearerToken);
    return { success: true, error: "Token stored. It will be used when the MCP server requests authentication." };
  }

  private handleServerRequest(message: unknown): void {
    if (!message || typeof message !== "object") {
      return;
    }

    const request = message as Partial<ServerRequestMessage>;
    if ((typeof request.id !== "string" && typeof request.id !== "number") || typeof request.method !== "string") {
      return;
    }

    const threadId = typeof request.params?.threadId === "string" ? request.params.threadId : "unknown";

    switch (request.method) {
      case "item/commandExecution/requestApproval": {
        // If registry provided, store as pending request; otherwise auto-decline
        if (this.pendingRequestRegistry) {
          const requestId = String(request.id);
          const params = request.params ?? {};
          const pendingRequest = buildPendingUiRequest(requestId, threadId, request.method, params);
          this.pendingRequestRegistry.add({
            requestId,
            rpcId: request.id,
            threadId,
            method: request.method,
            params,
            createdAt: Date.now(),
          });
          if (pendingRequest) {
            this.onUiEvent?.({
              type: "server_request_pending",
              threadId,
              request: pendingRequest,
            });
          }
          return;
        }
        // Fall through to auto-decline when no registry
        this.client.respond(request.id, { decision: "decline" });
        break;
      }
      case "item/fileChange/requestApproval":
        // If registry provided, store as pending request; otherwise auto-decline
        if (this.pendingRequestRegistry) {
          const requestId = String(request.id);
          const params = request.params ?? {};
          const pendingRequest = buildPendingUiRequest(requestId, threadId, request.method, params);
          this.pendingRequestRegistry.add({
            requestId,
            rpcId: request.id,
            threadId,
            method: request.method,
            params,
            createdAt: Date.now(),
          });
          if (pendingRequest) {
            this.onUiEvent?.({
              type: "server_request_pending",
              threadId,
              request: pendingRequest,
            });
          }
          return;
        }
        // Fall through to auto-decline when no registry
        this.client.respond(request.id, { decision: "decline" });
        break;
      case "mcpServer/elicitation/request": {
        // Check if we have a stored token for this server
        const serverName = request.params?.serverName as string | undefined;
        if (serverName && this.storedMcpTokens.has(serverName)) {
          // Auto-authenticate with stored token
          const token = this.storedMcpTokens.get(serverName)!;
          this.client.respond(request.id, {
            action: "accept",
            content: { bearerToken: token },
            _meta: null,
          });
          // Remove token after use (one-time use)
          this.storedMcpTokens.delete(serverName);
          return;
        }
        // No stored token - add to pending registry or auto-decline
        if (this.pendingRequestRegistry) {
          const requestId = String(request.id);
          this.pendingRequestRegistry.add({
            requestId,
            rpcId: request.id,
            threadId,
            method: request.method,
            params: request.params ?? {},
            createdAt: Date.now(),
          });
          // Emit pending event to UI
          this.onUiEvent?.({
            type: "server_request_pending",
            threadId,
            requestId,
            method: request.method,
            params: request.params ?? {},
          });
          return;
        }
        // Fall through to auto-decline when no registry
        this.client.respond(request.id, { action: "decline", content: null, _meta: null });
        break;
      }
      case "item/permissions/requestApproval":
        this.client.respond(request.id, { permissions: {}, scope: "turn" });
        break;
      case "item/tool/requestUserInput":
        this.client.respond(request.id, { answers: {} });
        break;
      case "applyPatchApproval":
      case "execCommandApproval":
        this.client.respond(request.id, { decision: "decline" });
        break;
      default:
        return;
    }

    this.onUiEvent?.({
      type: "thread_stream_error",
      threadId,
      message: `Auto-declined server request: ${request.method}`,
    });
  }
}

export type { InitializeBootstrap };
