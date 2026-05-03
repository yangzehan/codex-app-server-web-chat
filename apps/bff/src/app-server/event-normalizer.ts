import type { ActivityCardModel, UiEvent } from "@codex-app-server-webchat/shared";
import { projectThreadItemToActivityCard, projectResponseItemToActivityCard } from "@codex-app-server-webchat/shared";

type NotificationEnvelope = {
  method: string;
  params: any;
};

type ReasoningState = {
  summary: string[];
  content: string[];
};

type CommandState = Extract<ActivityCardModel, { kind: "commandExecution" }>;
type FileChangeState = Extract<ActivityCardModel, { kind: "fileChange" }>;

function formatPlanText(
  explanation: string | null,
  plan: Array<{ step: string; status: string }>,
): string {
  const lines = plan.map((entry, index) => `${index + 1}. [${entry.status}] ${entry.step}`);
  return [explanation, ...lines].filter((line): line is string => Boolean(line)).join("\n");
}

export class CodexEventNormalizer {
  private readonly reasoningByItemId = new Map<string, ReasoningState>();
  private readonly commandByItemId = new Map<string, CommandState>();
  private readonly fileChangeByItemId = new Map<string, FileChangeState>();
  private readonly reasoningTurnIds = new Set<string>();

  normalize(notification: NotificationEnvelope): UiEvent[] {
    const { method, params } = notification;

    switch (method) {
      case "turn/started":
        return [
          {
            type: "turn_block_started",
            threadId: params.threadId,
            turnId: params.turn.id,
            userText: "",
          },
        ];
      case "item/started":
        return this.handleItemStarted(params);
      case "item/agentMessage/delta":
        return [
          {
            type: "assistant_text_delta",
            threadId: params.threadId,
            turnId: params.turnId,
            delta: params.delta,
          },
        ];
      case "turn/plan/updated":
        return [
          {
            type: "activity_card_upserted",
            threadId: params.threadId,
            turnId: params.turnId,
            card: {
              id: `${params.turnId}:plan`,
              kind: "plan",
              text: formatPlanText(params.explanation, params.plan),
            },
          },
        ];
      case "item/reasoning/summaryTextDelta":
        this.reasoningTurnIds.add(params.turnId);
        return [
          this.upsertReasoningCard(
            params.threadId,
            params.turnId,
            params.itemId,
            "summary",
            params.summaryIndex,
            params.delta,
          ),
        ];
      case "item/reasoning/textDelta":
        this.reasoningTurnIds.add(params.turnId);
        return [
          this.upsertReasoningCard(
            params.threadId,
            params.turnId,
            params.itemId,
            "content",
            params.contentIndex,
            params.delta,
          ),
        ];
      case "item/commandExecution/outputDelta":
        return [this.upsertCommandCard(params.threadId, params.turnId, params.itemId, params.delta)];
      case "item/fileChange/outputDelta":
        return [this.upsertFileChangeCard(params.threadId, params.turnId, params.itemId, params.delta)];
      case "item/completed":
        return this.handleItemCompleted(params);
      case "rawResponseItem/completed":
        return this.handleRawResponseItemCompleted(params);
      case "turn/completed": {
        const turnId = params.turn.id;
        const hasReasoning = this.reasoningTurnIds.has(turnId);
        // Clean up tracking for this turn
        this.reasoningTurnIds.delete(turnId);
        return [
          {
            type: "turn_completed",
            threadId: params.threadId,
            turnId,
            status: params.turn.status,
            hasReasoning,
          },
        ];
      }
      case "error":
        return [
          {
            type: "thread_stream_error",
            threadId: params.threadId,
            message: params.error.message,
          },
        ];
      case "serverRequest/resolved":
        return [
          {
            type: "server_request_resolved",
            threadId: params.threadId,
            requestId: params.requestId,
          },
        ];
      case "item/commandExecution/requestApproval":
        return [
          {
            type: "server_request_pending",
            threadId: params.threadId,
            request: {
              requestId: params.id?.toString() ?? "",
              threadId: params.threadId,
              turnId: params.turnId ?? null,
              kind: "commandApproval",
              itemId: params.itemId,
              command: params.command ?? "",
              cwd: params.cwd ?? "",
              reason: params.reason ?? null,
              commandActions: params.commandActions ?? null,
              proposedExecpolicyAmendment: params.proposedExecpolicyAmendment ?? null,
              availableDecisions: params.availableDecisions ?? null,
            },
          },
        ];
      case "skills/changed":
        return [
          {
            type: "skills_changed",
            threadId: params.threadId ?? "",
          },
        ];
      case "item/autoApprovalReview/started":
        return [
          {
            type: "guardian_review_started",
            threadId: params.threadId,
            turnId: params.turnId,
            targetItemId: params.targetItemId,
            review: params.review,
          },
        ];
      case "item/autoApprovalReview/completed":
        return [
          {
            type: "guardian_review_completed",
            threadId: params.threadId,
            turnId: params.turnId,
            targetItemId: params.targetItemId,
          },
        ];
      case "windows/worldWritableWarning":
        return [
          {
            type: "windows_world_writable_warning",
            samplePaths: params.samplePaths,
            extraCount: params.extraCount,
          },
        ];
      case "account/login/completed":
        return [{ type: "account_login_completed" }];
      case "mcp/list":
        return [
          {
            type: "mcp_list",
            threadId: params.threadId ?? "",
            mcps: params.mcps ?? [],
          },
        ];
      default:
        return [];
    }
  }

  private handleItemStarted(params: any): UiEvent[] {
    const card = projectThreadItemToActivityCard(params.item);
    if (!card) {
      return [];
    }

    if (card.kind === "reasoning") {
      this.reasoningTurnIds.add(params.turnId);
      this.reasoningByItemId.set(card.id, { summary: [...card.summary], content: [...card.content] });
    }
    if (card.kind === "commandExecution") {
      this.commandByItemId.set(card.id, card);
    }
    if (card.kind === "fileChange") {
      this.fileChangeByItemId.set(card.id, card);
    }

    return [
      {
        type: "activity_card_upserted",
        threadId: params.threadId,
        turnId: params.turnId,
        card,
      },
    ];
  }

  private handleItemCompleted(params: any): UiEvent[] {
    const card = projectThreadItemToActivityCard(params.item);
    if (!card) {
      return [];
    }

    if (card.kind === "commandExecution") {
      this.commandByItemId.set(card.id, card);
    }
    if (card.kind === "fileChange") {
      this.fileChangeByItemId.set(card.id, card);
    }
    if (card.kind === "reasoning") {
      this.reasoningTurnIds.add(params.turnId);
      this.reasoningByItemId.set(card.id, { summary: [...card.summary], content: [...card.content] });
    }

    return [
      {
        type: "activity_card_upserted",
        threadId: params.threadId,
        turnId: params.turnId,
        card,
      },
      {
        type: "activity_card_completed",
        threadId: params.threadId,
        turnId: params.turnId,
        cardId: card.id,
      },
    ];
  }

  private upsertReasoningCard(
    threadId: string,
    turnId: string,
    itemId: string,
    field: "summary" | "content",
    index: number,
    delta: string,
  ): UiEvent {
    const current = this.reasoningByItemId.get(itemId) ?? { summary: [], content: [] };
    const nextField = [...current[field]];
    nextField[index] = `${nextField[index] ?? ""}${delta}`;
    const nextState: ReasoningState =
      field === "summary"
        ? { summary: nextField, content: current.content }
        : { summary: current.summary, content: nextField };

    this.reasoningByItemId.set(itemId, nextState);

    return {
      type: "activity_card_upserted",
      threadId,
      turnId,
      card: {
        id: itemId,
        kind: "reasoning",
        summary: nextState.summary,
        content: nextState.content,
      },
    };
  }

  private upsertCommandCard(threadId: string, turnId: string, itemId: string, delta: string): UiEvent {
    const current =
      this.commandByItemId.get(itemId) ??
      ({
        id: itemId,
        kind: "commandExecution",
        command: "",
        cwd: "",
        status: "inProgress",
        output: "",
        exitCode: null,
        durationMs: null,
      } satisfies CommandState);
    const nextCard: CommandState = {
      ...current,
      output: `${current.output}${delta}`,
    };

    this.commandByItemId.set(itemId, nextCard);

    return {
      type: "activity_card_upserted",
      threadId,
      turnId,
      card: nextCard,
    };
  }

  private upsertFileChangeCard(threadId: string, turnId: string, itemId: string, delta: string): UiEvent {
    const current =
      this.fileChangeByItemId.get(itemId) ??
      ({
        id: itemId,
        kind: "fileChange",
        status: "inProgress",
        changes: [],
        output: "",
      } satisfies FileChangeState);
    const nextCard: FileChangeState = {
      ...current,
      output: `${current.output ?? ""}${delta}`,
    };

    this.fileChangeByItemId.set(itemId, nextCard);

    return {
      type: "activity_card_upserted",
      threadId,
      turnId,
      card: nextCard,
    };
  }

  private handleRawResponseItemCompleted(params: {
    threadId: string;
    turnId: string;
    item: unknown;
  }): UiEvent[] {
    // Generate a stable ID for the response item
    const item = params.item as { type: string };
    const itemId = `${params.turnId}:raw:${item.type}`;

    const card = projectResponseItemToActivityCard(item as any, itemId);
    if (!card) {
      return [];
    }

    return [
      {
        type: "activity_card_upserted" as const,
        threadId: params.threadId,
        turnId: params.turnId,
        card,
      },
      {
        type: "activity_card_completed" as const,
        threadId: params.threadId,
        turnId: params.turnId,
        cardId: itemId,
      },
    ];
  }
}
