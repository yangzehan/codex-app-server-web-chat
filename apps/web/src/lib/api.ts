import type {
  McpServerStatus,
  Model,
  PendingServerRequest,
  Thread,
  ThreadListResponse,
  ThreadStartResponse,
  ThreadViewModel,
} from "@codex-app-server-webchat/shared";
import { subscribeGlobalStream, subscribeThreadStream, type ThreadStreamSubscription } from "./sse";

const API_BASE = "/api";

export type ThreadSummary = {
  threadId: string;
  title: string | null;
  preview: string;
  updatedAt: number;
  cwd: string | null;
};

export type Project = {
  id: string;
  name: string;
  path: string;
  createdAt: number;
  updatedAt: number;
};

export type BootstrapPayload = {
  initialize: {
    userAgent: string;
    codexHome: string;
    platformFamily: string;
    platformOs: string;
  };
  defaultModel: string | null;
  capabilities: {
    transport: "stdio";
    approvalsMode: "auto-decline";
    streamProtocol: "sse";
  };
};

export type ServerRequestDecision = "accept" | "decline" | "acceptForSession" | "cancel";
export type ApprovalPolicy = "untrusted" | "on-failure" | "on-request" | "never";
export type SandboxMode = "read-only" | "workspace-write" | "danger-full-access";

function toThreadSummary(thread: Thread): ThreadSummary {
  return {
    threadId: thread.id,
    title: thread.name,
    preview: thread.preview,
    updatedAt: thread.updatedAt,
    cwd: thread.cwd ?? null,
  };
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    throw new Error(await response.text());
  }

  return response.json() as Promise<T>;
}

export async function fetchBootstrap(): Promise<BootstrapPayload> {
  return handleResponse(await fetch(`${API_BASE}/session/bootstrap`));
}

export async function fetchProjects(): Promise<Project[]> {
  const response = await handleResponse<{ data: Project[] }>(await fetch(`${API_BASE}/projects`));
  return response.data;
}

export async function createProject(input: { path: string; name?: string | null }): Promise<Project> {
  return handleResponse(
    await fetch(`${API_BASE}/projects`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }),
  );
}

export async function renameProject(projectId: string, name: string): Promise<Project> {
  return handleResponse(
    await fetch(`${API_BASE}/projects/${encodeURIComponent(projectId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    }),
  );
}

export async function removeProject(projectId: string): Promise<void> {
  const response = await fetch(`${API_BASE}/projects/${encodeURIComponent(projectId)}`, { method: "DELETE" });
  if (!response.ok) {
    throw new Error(await response.text());
  }
}

export async function fetchThreads(options?: { archived?: boolean; projectId?: string; searchTerm?: string }): Promise<ThreadSummary[]> {
  const params = new URLSearchParams();
  if (options?.archived !== undefined) {
    params.set("archived", String(options.archived));
  }
  if (options?.projectId) {
    params.set("projectId", options.projectId);
  }
  if (options?.searchTerm) {
    params.set("searchTerm", options.searchTerm);
  }
  const query = params.toString() ? `?${params.toString()}` : "";
  const response = await handleResponse<ThreadListResponse>(await fetch(`${API_BASE}/threads${query}`));
  return response.data.map(toThreadSummary);
}

export async function archiveThread(threadId: string): Promise<void> {
  const response = await fetch(`${API_BASE}/threads/${encodeURIComponent(threadId)}/archive`, { method: "POST" });
  if (!response.ok) {
    throw new Error(await response.text());
  }
}

export async function unarchiveThread(threadId: string): Promise<void> {
  const response = await fetch(`${API_BASE}/threads/${encodeURIComponent(threadId)}/unarchive`, { method: "POST" });
  if (!response.ok) {
    throw new Error(await response.text());
  }
}

export async function createThread(options?: {
  projectId?: string | null;
  quickChatTitle?: string | null;
  model?: string | null;
  approvalPolicy?: ApprovalPolicy | null;
  sandbox?: SandboxMode | null;
}): Promise<ThreadSummary> {
  const response = await handleResponse<ThreadStartResponse>(
    await fetch(`${API_BASE}/threads`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(options ?? {}),
    }),
  );
  return toThreadSummary(response.thread);
}

export async function fetchThread(threadId: string): Promise<ThreadViewModel> {
  return handleResponse(await fetch(`${API_BASE}/threads/${encodeURIComponent(threadId)}`));
}

export async function startTurn(
  threadId: string,
  inputText: string,
  options?: { model?: string | null; approvalPolicy?: ApprovalPolicy | null; sandbox?: SandboxMode | null },
): Promise<{ turnId: string; userText: string }> {
  const response = await handleResponse<{ turn: { id: string } }>(
    await fetch(`${API_BASE}/threads/${encodeURIComponent(threadId)}/turns`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ inputText, ...(options ?? {}) }),
    }),
  );

  return {
    turnId: response.turn.id,
    userText: inputText,
  };
}

export async function fetchModels(params?: {
  cursor?: string | null;
  limit?: number | null;
  includeHidden?: boolean | null;
}): Promise<{ data: Model[]; nextCursor: string | null }> {
  const query = new URLSearchParams();
  if (params?.cursor) query.set("cursor", params.cursor);
  if (params?.limit !== undefined && params.limit !== null) query.set("limit", String(params.limit));
  if (params?.includeHidden !== undefined && params.includeHidden !== null) query.set("includeHidden", String(params.includeHidden));
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return handleResponse(await fetch(`${API_BASE}/models${suffix}`));
}

export async function abortTurn(threadId: string): Promise<void> {
  await fetch(`${API_BASE}/threads/${encodeURIComponent(threadId)}/abort`, {
    method: "POST",
  });
}

export async function respondToServerRequest(
  threadId: string,
  requestId: PendingServerRequest["requestId"],
  decision: ServerRequestDecision,
  input?: string,
): Promise<void> {
  const body: { decision: ServerRequestDecision; input?: string } = { decision };
  if (input !== undefined) {
    body.input = input;
  }
  
  const response = await fetch(
    `${API_BASE}/threads/${encodeURIComponent(threadId)}/server-requests/${encodeURIComponent(requestId)}/respond`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
  );

  if (!response.ok) {
    throw new Error(await response.text());
  }
}

export async function cancelTurn(threadId: string, reason?: string): Promise<void> {
  const response = await fetch(
    `${API_BASE}/threads/${encodeURIComponent(threadId)}/cancel`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: reason ?? null }),
    },
  );
  if (!response.ok) {
    throw new Error(await response.text());
  }
}

export function generateRequestGroupId(request: PendingServerRequest): string {
  if (request.kind === "commandApproval") {
    return `cmd:${request.command}:${request.cwd}`;
  }
  if (request.kind === "fileChangeApproval") {
    return `file:${request.changesSummary.map((c) => c.path).sort().join("|")}`;
  }
  if (request.kind === "permissionsApproval") {
    return `perm:${JSON.stringify(request.permissions)}`;
  }
  if (request.kind === "mcpElicitation") {
    return `mcp:${request.serverName}:${request.elicitationId ?? request.message}`;
  }
  return request.requestId;
}

export async function fetchSkills(params?: {
  cwds?: string[];
  forceReload?: boolean;
}): Promise<unknown> {
  const query = new URLSearchParams();
  if (params?.cwds) {
    query.set("cwds", params.cwds.join(","));
  }
  if (params?.forceReload) {
    query.set("forceReload", "true");
  }

  const url = `/api/skills${query.toString() ? "?" + query.toString() : ""}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch skills: ${response.statusText}`);
  }
  return response.json();
}

export async function fetchSkillContent(path: string): Promise<string> {
  const url = `/api/skills/read?path=${encodeURIComponent(path)}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch skill content: ${response.statusText}`);
  }
  const data = await response.json();
  // The fs/readFile returns { dataBase64: "base64..." } - decode it
  if (data.dataBase64) {
    return atob(data.dataBase64);
  }
  return typeof data === "string" ? data : data.content ?? "";
}

export async function fetchMcpList(): Promise<McpServerStatus[]> {
  const response = await fetch("/api/mcp");
  if (!response.ok) {
    throw new Error(`Failed to fetch MCP servers: ${response.statusText}`);
  }
  const data = await response.json();
  return Array.isArray(data) ? data : (data.data ?? []);
}

export async function authenticateMcp(serverName: string, bearerToken: string): Promise<{ success: boolean; error?: string }> {
  const response = await fetch(`/api/mcp/${encodeURIComponent(serverName)}/authenticate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ bearerToken }),
  });
  const data = await response.json();
  if (!response.ok) {
    return { success: false, error: data.error || "Authentication failed" };
  }
  return data;
}

// MCP Token storage in localStorage
const MCP_TOKEN_STORAGE_KEY = "codex_mcp_tokens";

export function getStoredMcpTokens(): Record<string, string> {
  try {
    const stored = localStorage.getItem(MCP_TOKEN_STORAGE_KEY);
    return stored ? JSON.parse(stored) : {};
  } catch {
    return {};
  }
}

export function storeMcpToken(serverName: string, token: string): void {
  const tokens = getStoredMcpTokens();
  tokens[serverName] = token;
  localStorage.setItem(MCP_TOKEN_STORAGE_KEY, JSON.stringify(tokens));
}

export function getStoredMcpToken(serverName: string): string | null {
  const tokens = getStoredMcpTokens();
  return tokens[serverName] || null;
}

export function removeStoredMcpToken(serverName: string): void {
  const tokens = getStoredMcpTokens();
  delete tokens[serverName];
  localStorage.setItem(MCP_TOKEN_STORAGE_KEY, JSON.stringify(tokens));
}

export { subscribeThreadStream, subscribeGlobalStream, type ThreadStreamSubscription };

export async function listPlugins(params?: {
  cwds?: string[];
  forceRemoteSync?: boolean;
}): Promise<unknown> {
  const query = new URLSearchParams();
  if (params?.cwds) query.set("cwds", params.cwds.join(","));
  if (params?.forceRemoteSync) query.set("forceRemoteSync", "true");
  const response = await fetch(`/api/plugins?${query}`);
  return response.json();
}

export async function readPlugin(marketplaceName: string, pluginName: string, marketplacePath: string): Promise<unknown> {
  const response = await fetch(`/api/plugins/${encodeURIComponent(marketplaceName)}/${encodeURIComponent(pluginName)}${encodeURIComponent(marketplacePath)}`);
  return response.json();
}

export async function installPlugin(
  marketplaceName: string,
  marketplacePath: string,
  pluginName: string
): Promise<unknown> {
  const response = await fetch("/api/plugins/install", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ marketplaceName, marketplacePath, pluginName }),
  });
  return response.json();
}

export async function uninstallPlugin(
  marketplaceName: string,
  marketplacePath: string,
  pluginId: string
): Promise<unknown> {
  const response = await fetch("/api/plugins/uninstall", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ marketplaceName, marketplacePath, pluginId }),
  });
  return response.json();
}

export async function getAccount(): Promise<unknown> {
  const response = await fetch("/api/account");
  return response.json();
}

export async function loginAccount(params: { type: "chatgpt" } | { type: "apiKey"; apiKey: string } | { type: "chatgptDeviceCode" } | { type: "chatgptAuthTokens"; accessToken: string; chatgptAccountId: string; chatgptPlanType?: string | null }): Promise<unknown> {
  const response = await fetch("/api/account/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  if (!response.ok) {
    throw new Error(`Login failed: ${response.statusText}`);
  }
  return response.json();
}

export async function logoutAccount(): Promise<unknown> {
  const response = await fetch("/api/account/logout", { method: "POST" });
  return response.json();
}

export async function getAccountRateLimits(): Promise<unknown> {
  const response = await fetch("/api/account/rateLimits");
  if (!response.ok) {
    throw new Error(`Failed to fetch account rate limits: ${response.statusText}`);
  }
  return response.json();
}

export type ConfigData = {
  config: {
    model: string | null;
    review_model: string | null;
    model_context_window: number | null;
    model_auto_compact_token_limit: number | null;
    model_provider: string | null;
    approval_policy: string | null;
    approvals_reviewer: string | null;
    sandbox_mode: string | null;
    sandbox_workspace_write: string | null;
    forced_chatgpt_workspace_id: string | null;
    forced_login_method: string | null;
    web_search: string | null;
    tools: unknown | null;
    profile: string | null;
    profiles: Record<string, unknown>;
    instructions: string | null;
    developer_instructions: string | null;
    compact_prompt: string | null;
    model_reasoning_effort: string | null;
    model_reasoning_summary: string | null;
    model_verbosity: string | null;
    service_tier: string | null;
    analytics: unknown | null;
  };
  origins: Record<string, unknown>;
  layers: Array<unknown> | null;
};

export async function getConfig(): Promise<ConfigData> {
  const response = await fetch("/api/config");
  if (!response.ok) {
    throw new Error(`Failed to fetch config: ${response.statusText}`);
  }
  return response.json();
}

export type ConfigEdit = {
  keyPath: string;
  value: unknown;
  mergeStrategy: "replace" | "merge";
};

export async function saveConfig(edits: ConfigEdit[], reloadUserConfig: boolean = true): Promise<unknown> {
  const response = await fetch("/api/config", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ edits, reloadUserConfig }),
  });
  if (!response.ok) {
    throw new Error(`Failed to save config: ${response.statusText}`);
  }
  return response.json();
}

export async function getConfigFile(type: "system" | "user"): Promise<{ content: string }> {
  const response = await fetch(`/api/config/file/${type}`);
  if (!response.ok) {
    throw new Error(`Failed to fetch config file: ${response.statusText}`);
  }
  return response.json();
}

export async function saveConfigFile(type: "system" | "user", content: string): Promise<unknown> {
  const response = await fetch(`/api/config/file/${type}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content }),
  });
  if (!response.ok) {
    throw new Error(`Failed to save config file: ${response.statusText}`);
  }
  return response.json();
}

export async function validateConfig(content: string): Promise<{ valid: boolean; error?: string }> {
  const response = await fetch("/api/config/validate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content }),
  });
  return response.json();
}
