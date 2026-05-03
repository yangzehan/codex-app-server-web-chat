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
  | {
      type: "approval_decision_recorded";
      threadId: string;
      request: PendingServerRequest;
      decision: "accept" | "acceptForSession" | "decline" | "cancel";
      input?: string | null;
      resolvedAt: number;
    }
  | { type: "thread_stream_error"; threadId: string; message: string }
  | { type: "mcp_list"; threadId: string; mcps: McpServerStatus[] }
  | { type: "skills_changed"; threadId: string }
  | { type: "guardian_review_started"; threadId: string; turnId: string; targetItemId: string; review: string }
  | { type: "guardian_review_completed"; threadId: string; turnId: string; targetItemId: string }
  | { type: "windows_world_writable_warning"; threadId?: string; samplePaths: string[]; extraCount: number }
  | { type: "account_login_completed" };
