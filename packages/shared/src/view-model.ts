import type { CommandExecutionStatus, FileUpdateChange, PatchApplyStatus, TurnStatus } from "./protocol";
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
      kind: "guardianReview";
      targetItemId: string;
      review: string;
      status: "pending" | "approved" | "rejected";
    }
  | {
      id: string;
      kind: "windowsWarning";
      samplePaths: string[];
      extraCount: number;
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
