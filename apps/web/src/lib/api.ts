import type {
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

export async function fetchThreads(): Promise<ThreadSummary[]> {
  const response = await handleResponse<ThreadListResponse>(await fetch(`${API_BASE}/threads`));
  return response.data.map(toThreadSummary);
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

export { subscribeThreadStream, type ThreadStreamSubscription };
