import type { ActivityCardModel, PendingServerRequest, ThreadViewModel } from "./view-model";
import type { McpServerStatus } from "./mcp";

export type UiEvent =
  | { type: "thread_hydrated"; threadId: string; thread: ThreadViewModel }
  | { type: "turn_block_started"; threadId: string; turnId: string; userText: string }
  | { type: "assistant_text_delta"; threadId: string; turnId: string; delta: string }
  | { type: "activity_card_upserted"; threadId: string; turnId: string; card: ActivityCardModel }
  | { type: "activity_card_completed"; threadId: string; turnId: string; cardId: string }
  | { type: "turn_completed"; threadId: string; turnId: string; status: "completed" | "failed" | "interrupted"; hasReasoning?: boolean }
  | { type: "server_request_pending"; threadId: string; request: PendingServerRequest }
  | { type: "server_request_resolved"; threadId: string; requestId: string }
  | { type: "thread_stream_error"; threadId: string; message: string }
  | { type: "mcp_list"; threadId: string; mcps: McpServerStatus[] }
  | { type: "token_usage_updated"; threadId: string; turnId: string; totalTokens: number; inputTokens: number; outputTokens: number; cachedInputTokens: number; reasoningOutputTokens: number; modelContextWindow: number | null }
  | { type: "hook_started"; threadId: string; turnId: string | null; hookId: string; hookName: string; handlerType: string }
  | { type: "hook_completed"; threadId: string; turnId: string | null; hookId: string; hookName: string; durationMs: number | null; status: string }
  | { type: "terminal_interaction"; threadId: string; turnId: string; itemId: string; processId: string; stdin: string }
  | { type: "turn_diff_updated"; threadId: string; turnId: string; diff: string }
  | { type: "mcp_server_status_updated"; serverName: string; status: "starting" | "running" | "stopped" | "error"; error: string | null };
