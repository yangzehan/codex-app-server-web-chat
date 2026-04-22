import type {
  McpServerStatus,
  PendingServerRequest,
  Thread,
  ThreadListResponse,
  ThreadStartResponse,
  ThreadViewModel,
} from "@codex-app-server-webchat/shared";
import { subscribeThreadStream, type ThreadStreamSubscription } from "./sse";

const API_BASE = "/api";

export type ThreadSummary = {
  threadId: string;
  title: string | null;
  preview: string;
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

export type ServerRequestDecision = "accept" | "decline";

function toThreadSummary(thread: Thread): ThreadSummary {
  return {
    threadId: thread.id,
    title: thread.name,
    preview: thread.preview,
    updatedAt: thread.updatedAt,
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

export async function fetchThreads(options?: { archived?: boolean }): Promise<ThreadSummary[]> {
  const params = new URLSearchParams();
  if (options?.archived !== undefined) {
    params.set("archived", String(options.archived));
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

export async function createThread(): Promise<ThreadSummary> {
  const response = await handleResponse<ThreadStartResponse>(await fetch(`${API_BASE}/threads`, { method: "POST" }));
  return toThreadSummary(response.thread);
}

export async function fetchThread(threadId: string): Promise<ThreadViewModel> {
  return handleResponse(await fetch(`${API_BASE}/threads/${encodeURIComponent(threadId)}`));
}

export async function startTurn(threadId: string, inputText: string): Promise<{ turnId: string; userText: string }> {
  const response = await handleResponse<{ turn: { id: string } }>(
    await fetch(`${API_BASE}/threads/${encodeURIComponent(threadId)}/turns`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ inputText }),
    }),
  );

  return {
    turnId: response.turn.id,
    userText: inputText,
  };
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
): Promise<void> {
  const response = await fetch(
    `${API_BASE}/threads/${encodeURIComponent(threadId)}/server-requests/${encodeURIComponent(requestId)}/respond`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision }),
    },
  );

  if (!response.ok) {
    throw new Error(await response.text());
  }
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

export { subscribeThreadStream, type ThreadStreamSubscription };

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

export async function readPlugin(marketplaceName: string, marketplacePath: string): Promise<unknown> {
  const response = await fetch(`/api/plugins/${marketplaceName}${marketplacePath}`);
  return response.json();
}

export async function installPlugin(marketplaceName: string, marketplacePath: string): Promise<unknown> {
  const response = await fetch("/api/plugins/install", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ marketplaceName, marketplacePath }),
  });
  return response.json();
}

export async function uninstallPlugin(marketplaceName: string, marketplacePath: string): Promise<unknown> {
  const response = await fetch("/api/plugins/uninstall", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ marketplaceName, marketplacePath }),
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
