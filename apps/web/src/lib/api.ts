import type {
  McpServerStatus,
  Model,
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

export async function fetchAccountRateLimits(): Promise<unknown> {
  const response = await fetch("/api/account/rate-limits");
  if (!response.ok) {
    throw new Error(`Failed to fetch rate limits: ${response.statusText}`);
  }
  return response.json();
}

export { subscribeThreadStream, type ThreadStreamSubscription };

// Command Execution
export async function commandExec(params: {
  command: string[];
  processId?: string;
  tty?: boolean;
  cwd?: string;
  size?: { rows: number; cols: number };
}): Promise<unknown> {
  const response = await fetch("/api/command/exec", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  return response.json();
}

export async function commandExecWrite(params: {
  processId: string;
  deltaBase64?: string;
  closeStdin?: boolean;
}): Promise<unknown> {
  const response = await fetch("/api/command/exec/write", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  return response.json();
}

export async function commandExecTerminate(params: {
  processId: string;
}): Promise<unknown> {
  const response = await fetch("/api/command/exec/terminate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  return response.json();
}

export async function commandExecResize(params: {
  processId: string;
  size: { rows: number; cols: number };
}): Promise<unknown> {
  const response = await fetch("/api/command/exec/resize", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  return response.json();
}

// Thread Shell Command
export async function executeShellCommand(
  threadId: string,
  command: string
): Promise<unknown> {
  const response = await fetch(
    `/api/threads/${encodeURIComponent(threadId)}/shell`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ command }),
    }
  );

  if (!response.ok) {
    throw new Error(`Failed to execute shell command: ${response.statusText}`);
  }

  return response.json();
}

// Feedback
export async function feedbackUpload(params: {
  classification: string;
  reason?: string;
  threadId?: string;
  includeLogs: boolean;
  extraLogFiles?: string[];
}): Promise<unknown> {
  const response = await fetch("/api/feedback/upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  return response.json();
}

// External Agent Config
export async function externalAgentConfigDetect(params?: {
  includeHome?: boolean;
  cwds?: string[];
}): Promise<unknown> {
  const response = await fetch("/api/externalAgentConfig/detect", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params ?? {}),
  });
  return response.json();
}

export async function externalAgentConfigImport(params: {
  migrationItems: Array<{
    itemType: string;
    description: string;
    cwd: string | null;
  }>;
}): Promise<unknown> {
  const response = await fetch("/api/externalAgentConfig/import", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  return response.json();
}

export async function gitDiffToRemote(params: {
  cwd: string;
}): Promise<unknown> {
  const response = await fetch("/api/git/diffToRemote", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  return response.json();
}

// Models
export async function fetchModels(params?: {
  cursor?: string;
  limit?: number;
  includeHidden?: boolean;
}): Promise<{ data: Model[]; nextCursor: string | null }> {
  const query = new URLSearchParams();
  if (params?.cursor) query.set("cursor", params.cursor);
  if (params?.limit) query.set("limit", String(params.limit));
  if (params?.includeHidden) query.set("includeHidden", "true");

  const url = `/api/models${query.toString() ? "?" + query.toString() : ""}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch models: ${response.statusText}`);
  }
  return response.json();
}
