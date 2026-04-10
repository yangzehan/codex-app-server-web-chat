import type { CommandExecutionStatus, DynamicToolCallStatus, FileUpdateChange, McpToolCallStatus, PatchApplyStatus, TurnStatus, CollabAgentTool, CollabAgentToolCallStatus } from "./protocol";
import type { McpServerStatus } from "./mcp";

export type ActivityCardModel =
  | {
      id: string;
      kind: "plan";
      text: string;
    }
  | {
      id: string;
      kind: "reasoning";
      summary: string[];
      content: string[];
    }
  | {
      id: string;
      kind: "commandExecution";
      command: string;
      cwd: string;
      status: CommandExecutionStatus;
      output: string;
      exitCode: number | null;
      durationMs: number | null;
      processId: string | null;
      interactiveMode: boolean;
    }
  | {
      id: string;
      kind: "fileChange";
      status: PatchApplyStatus;
      changes: FileUpdateChange[];
      output?: string;
    }
  | {
      id: string;
      kind: "error";
      message: string;
      details: string | null;
    }
  | {
      id: string;
      kind: "fallback";
      itemType: string;
    }
  | {
      id: string;
      kind: "mcpList";
      mcps: McpServerStatus[];
    }
  | {
      id: string;
      kind: "mcpToolCall";
      server: string;
      tool: string;
      status: McpToolCallStatus;
      arguments: string;
      result: string | null;
      error: string | null;
      durationMs: number | null;
    }
  | {
      id: string;
      kind: "dynamicToolCall";
      tool: string;
      status: DynamicToolCallStatus;
      arguments: string;
      success: boolean | null;
      durationMs: number | null;
    }
  | {
      id: string;
      kind: "collabAgentToolCall";
      tool: CollabAgentTool;
      status: CollabAgentToolCallStatus;
      senderThreadId: string;
      receiverThreadIds: string[];
      prompt: string | null;
      model: string | null;
      reasoningEffort: string | null;
    }
  | {
      id: string;
      kind: "webSearch";
      query: string;
      action: string | null;
    }
  | {
      id: string;
      kind: "imageView";
      path: string;
    }
  | {
      id: string;
      kind: "imageGeneration";
      status: string;
      revisedPrompt: string | null;
      result: string;
      savedPath: string | null;
    }
  | {
      id: string;
      kind: "hookPrompt";
      fragments: string[];
    }
  | {
      id: string;
      kind: "enteredReviewMode";
      review: string;
    }
  | {
      id: string;
      kind: "exitedReviewMode";
      review: string;
    }
  | {
      id: string;
      kind: "contextCompaction";
    }
  | {
      id: string;
      kind: "tokenUsage";
      totalTokens: number;
      inputTokens: number;
      outputTokens: number;
      cachedInputTokens: number;
      reasoningOutputTokens: number;
      modelContextWindow: number | null;
    }
  | {
      id: string;
      kind: "hookEvent";
      hookName: string;
      handlerType: string;
      status: "started" | "completed" | "failed";
      durationMs: number | null;
    }
  | {
      id: string;
      kind: "turnDiff";
      diff: string;
    };

export type TurnBlockModel = {
  turnId: string;
  status: TurnStatus;
  userText: string;
  assistantText: string;
  activityCards: ActivityCardModel[];
  pendingRequestIds: string[];
  lastError: string | null;
};

export type RuntimeErrorState = {
  source: "stream" | "turn";
  message: string;
};

export type PendingServerRequest =
  | {
      requestId: string;
      threadId: string;
      turnId: string | null;
      kind: "commandApproval";
      itemId: string;
      command: string;
      cwd: string;
      reason: string | null;
      availableDecisions: string[] | null;
    }
  | {
      requestId: string;
      threadId: string;
      turnId: string | null;
      kind: "fileChangeApproval";
      itemId: string;
      reason: string | null;
      changesSummary: Array<{ path: string; kind: string }>;
    }
  | {
      requestId: string;
      threadId: string;
      turnId: string | null;
      kind: "permissionsApproval";
      itemId: string;
      reason: string | null;
      permissions: {
        fileSystem?: { write?: string[] };
        network?: { enabled?: boolean };
      };
    }
  | {
      requestId: string;
      threadId: string;
      turnId: string | null;
      kind: "mcpElicitation";
      serverName: string;
      mode: "form" | "url";
      message: string;
    };

export type ThreadRuntimeState = {
  connection: "idle" | "connected" | "disconnected" | "reconnecting";
  turnState: "idle" | "running" | "waitingApproval" | "failed";
  pendingRequests: PendingServerRequest[];
  lastError: RuntimeErrorState | null;
  lastEventAt: number | null;
};

export type ThreadViewModel = {
  threadId: string;
  timeline: TurnBlockModel[];
  runtime: ThreadRuntimeState;
  draftInput: string | null;
  retryableInput: string | null;
};
