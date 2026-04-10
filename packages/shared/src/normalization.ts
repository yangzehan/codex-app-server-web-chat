import type { Thread, ThreadItem } from "./protocol";
import type { UiEvent } from "./ui-events";
import type {
  ActivityCardModel,
  PendingServerRequest,
  ThreadRuntimeState,
  ThreadViewModel,
  TurnBlockModel,
} from "./view-model";

function createDefaultRuntime(): ThreadRuntimeState {
  return {
    connection: "idle",
    turnState: "idle",
    pendingRequests: [],
    lastError: null,
    lastEventAt: null,
  };
}

function createDefaultTurnBlock(nextTurn: Pick<TurnBlockModel, "turnId" | "status" | "userText">): TurnBlockModel {
  return {
    turnId: nextTurn.turnId,
    status: nextTurn.status,
    userText: nextTurn.userText,
    assistantText: "",
    activityCards: [],
    pendingRequestIds: [],
    lastError: null,
  };
}

function ensureThreadViewModel(thread: ThreadViewModel): ThreadViewModel {
  return {
    ...thread,
    timeline: thread.timeline.map((turn) => ({
      ...turn,
      pendingRequestIds: turn.pendingRequestIds ?? [],
      lastError: turn.lastError ?? null,
    })),
    runtime: thread.runtime ?? createDefaultRuntime(),
    draftInput: thread.draftInput ?? null,
    retryableInput: thread.retryableInput ?? null,
  };
}

function userInputToText(item: ThreadItem): string {
  if (item.type !== "userMessage") {
    return "";
  }

  return item.content
    .map((part) => (part.type === "text" ? part.text : ""))
    .filter(Boolean)
    .join("\n");
}

export function projectThreadItemToActivityCard(item: ThreadItem): ActivityCardModel | null {
  switch (item.type) {
    case "userMessage":
    case "agentMessage":
      return null;
    case "plan":
      return {
        id: item.id,
        kind: "plan",
        text: item.text,
      };
    case "reasoning":
      return {
        id: item.id,
        kind: "reasoning",
        summary: item.summary,
        content: item.content,
      };
    case "commandExecution":
      return {
        id: item.id,
        kind: "commandExecution",
        command: item.command,
        cwd: item.cwd,
        status: item.status,
        output: item.aggregatedOutput ?? "",
        exitCode: item.exitCode,
        durationMs: item.durationMs,
        processId: null,
        interactiveMode: false,
      };
    case "fileChange":
      return {
        id: item.id,
        kind: "fileChange",
        status: item.status,
        changes: item.changes,
      };
    case "mcpToolCall":
      return {
        id: item.id,
        kind: "mcpToolCall",
        server: item.server,
        tool: item.tool,
        status: item.status,
        arguments: JSON.stringify(item.arguments),
        result: item.result ? JSON.stringify(item.result) : null,
        error: item.error?.message ?? null,
        durationMs: item.durationMs,
      };
    case "dynamicToolCall":
      return {
        id: item.id,
        kind: "dynamicToolCall",
        tool: item.tool,
        status: item.status,
        arguments: JSON.stringify(item.arguments),
        success: item.success,
        durationMs: item.durationMs,
      };
    case "collabAgentToolCall":
      return {
        id: item.id,
        kind: "collabAgentToolCall",
        tool: item.tool,
        status: item.status,
        senderThreadId: item.senderThreadId,
        receiverThreadIds: item.receiverThreadIds,
        prompt: item.prompt,
        model: item.model,
        reasoningEffort: item.reasoningEffort,
      };
    case "webSearch":
      return {
        id: item.id,
        kind: "webSearch",
        query: item.query,
        action: item.action ? JSON.stringify(item.action) : null,
      };
    case "imageView":
      return {
        id: item.id,
        kind: "imageView",
        path: item.path,
      };
    case "imageGeneration":
      return {
        id: item.id,
        kind: "imageGeneration",
        status: item.status,
        revisedPrompt: item.revisedPrompt,
        result: item.result,
        savedPath: item.savedPath ?? null,
      };
    case "enteredReviewMode":
      return {
        id: item.id,
        kind: "enteredReviewMode",
        review: item.review,
      };
    case "exitedReviewMode":
      return {
        id: item.id,
        kind: "exitedReviewMode",
        review: item.review,
      };
    case "contextCompaction":
      return {
        id: item.id,
        kind: "contextCompaction",
      };
    case "hookPrompt":
      return {
        id: item.id,
        kind: "hookPrompt",
        fragments: item.fragments.map((f) => f.text),
      };
    default:
      // Handle unknown types (via `as any` casting) by returning null
      return null;
  }
}

function turnErrorToActivityCard(turn: Thread["turns"][number]): ActivityCardModel | null {
  if (turn.status !== "failed" || turn.error === null) {
    return null;
  }

  return {
    id: `${turn.id}:error`,
    kind: "error",
    message: turn.error.message,
    details: turn.error.additionalDetails,
  };
}

function projectTurn(turn: Thread["turns"][number]): TurnBlockModel {
  const userText = turn.items
    .map((item) => userInputToText(item))
    .filter(Boolean)
    .join("\n");
  const rawAssistantText = turn.items
    .filter((item): item is Extract<ThreadItem, { type: "agentMessage" }> => item.type === "agentMessage")
    .map((item) => item.text)
    .join("\n");
  const activityCards = turn.items
    .map((item) => projectThreadItemToActivityCard(item))
    .filter((card): card is ActivityCardModel => card !== null);
  const errorCard = turnErrorToActivityCard(turn);

  if (errorCard !== null) {
    activityCards.push(errorCard);
  }

  // Filter reasoning content from assistantText when reasoning cards exist
  // The app-server sends reasoning via agentMessage/delta AND reasoning/* events
  const hasReasoningCards = activityCards.some((card) => card.kind === "reasoning");
  const assistantText = hasReasoningCards
    ? filterReasoningFromAssistantText(activityCards, rawAssistantText)
    : rawAssistantText;

  return {
    turnId: turn.id,
    status: turn.status,
    userText,
    assistantText,
    activityCards,
    pendingRequestIds: [],
    lastError: turn.error?.message ?? null,
  };
}

export function projectThreadHistory(thread: Pick<Thread, "id" | "turns">): ThreadViewModel {
  return {
    threadId: thread.id,
    timeline: thread.turns.map((turn) => projectTurn(turn)),
    runtime: createDefaultRuntime(),
    draftInput: null,
    retryableInput: null,
  };
}

function upsertActivityCard(cards: ActivityCardModel[], card: ActivityCardModel): ActivityCardModel[] {
  const nextCards = [...cards];
  const existingIndex = nextCards.findIndex((existingCard) => existingCard.id === card.id);

  if (existingIndex === -1) {
    nextCards.push(card);
    return nextCards;
  }

  nextCards[existingIndex] = card;
  return nextCards;
}

/**
 * Filter thinking/reasoning content from assistantText when reasoning cards exist.
 * The app-server sends reasoning content via both agentMessage/delta (which enters assistantText)
 * and reasoning/textDelta (which enters reasoning cards). This function removes the duplicate
 * reasoning content from the start of assistantText.
 */
function filterReasoningFromAssistantText(
  activityCards: ActivityCardModel[],
  assistantText: string,
): string {
  const reasoningCards = activityCards.filter((card): card is ActivityCardModel & { kind: "reasoning" } =>
    card.kind === "reasoning"
  );

  if (reasoningCards.length === 0 || !assistantText) {
    return assistantText;
  }

  // Collect all reasoning content from activity cards
  const reasoningContents = reasoningCards.flatMap((card) => card.content ?? []);
  const reasoningSummaries = reasoningCards.flatMap((card) => card.summary ?? []);

  let filteredText = assistantText;

  // Try to remove reasoning content from the start of assistantText
  // The reasoning content in assistantText typically appears at the start before the actual response
  for (const reasoningContent of reasoningContents) {
    if (!reasoningContent) continue;

    // Find where the actual response starts by looking for the reasoning content
    const reasoningIndex = filteredText.indexOf(reasoningContent);
    if (reasoningIndex === 0) {
      // Reasoning content is at the start, find where it ends and remove it
      filteredText = filteredText.slice(reasoningContent.length).trimStart();
    }
  }

  // Also check summaries
  for (const summary of reasoningSummaries) {
    if (!summary) continue;
    const summaryIndex = filteredText.indexOf(summary);
    if (summaryIndex === 0) {
      filteredText = filteredText.slice(summary.length).trimStart();
    }
  }

  return filteredText;
}

function upsertTurnBlock(
  timeline: TurnBlockModel[],
  nextTurn: Pick<TurnBlockModel, "turnId" | "status" | "userText">,
): TurnBlockModel[] {
  const existingIndex = timeline.findIndex((turn) => turn.turnId === nextTurn.turnId);

  if (existingIndex === -1) {
    return [
      ...timeline,
      createDefaultTurnBlock(nextTurn),
    ];
  }

  return timeline.map((turn, index) =>
    index === existingIndex
      ? {
          ...turn,
          status: nextTurn.status,
          userText: turn.userText || nextTurn.userText,
        }
      : turn,
  );
}

export function applyLiveUiEvent(thread: ThreadViewModel, event: UiEvent): ThreadViewModel {
  const currentThread = ensureThreadViewModel(thread);

  // Handle events without threadId (like mcp_server_status_updated) separately
  if (!("threadId" in event)) {
    // mcp_server_status_updated doesn't attach to a specific turn
    // For now, we just return the current thread state
    // A more complete implementation would update global MCP state
    if (event.type === "mcp_server_status_updated") {
      return currentThread;
    }
    return currentThread;
  }

  if (event.threadId !== currentThread.threadId) {
    return thread;
  }

  switch (event.type) {
    case "thread_hydrated":
      return ensureThreadViewModel(event.thread);
    case "turn_block_started":
      return {
        ...currentThread,
        timeline: upsertTurnBlock(currentThread.timeline, {
          turnId: event.turnId,
          status: "inProgress",
          userText: event.userText,
        }),
        retryableInput: event.userText,
        runtime: {
          ...currentThread.runtime,
          connection: "connected",
          turnState: "running",
          lastError: null,
        },
      };
    case "assistant_text_delta":
      return {
        ...currentThread,
        timeline: currentThread.timeline.map((turn) =>
          turn.turnId === event.turnId ? { ...turn, assistantText: `${turn.assistantText}${event.delta}` } : turn,
        ),
      };
    case "activity_card_upserted":
      return {
        ...currentThread,
        timeline: currentThread.timeline.map((turn) =>
          turn.turnId === event.turnId
            ? { ...turn, activityCards: upsertActivityCard(turn.activityCards, event.card) }
            : turn,
        ),
      };
    case "turn_completed": {
      const updatedTimeline = currentThread.timeline.map((turn) => {
        if (turn.turnId !== event.turnId) {
          return turn;
        }

        let assistantText = turn.assistantText;

        // If this turn has reasoning content, filter out thinking from assistantText
        // Reasoning content appears at the start of assistantText before the actual response
        if (event.hasReasoning && turn.activityCards.some((card) => card.kind === "reasoning")) {
          assistantText = filterReasoningFromAssistantText(turn.activityCards, assistantText);
        }

        return {
          ...turn,
          status: event.status,
          assistantText,
          lastError: event.status === "failed" ? turn.lastError ?? "Turn failed" : turn.lastError,
        };
      });

      return {
        ...currentThread,
        timeline: updatedTimeline,
        runtime: {
          ...currentThread.runtime,
          turnState: event.status === "failed" ? "failed" : "idle",
        },
      };
    }
    case "server_request_pending":
      return {
        ...currentThread,
        runtime: {
          ...currentThread.runtime,
          connection: "connected",
          turnState: "waitingApproval",
          pendingRequests: [...currentThread.runtime.pendingRequests, event.request],
        },
        timeline: currentThread.timeline.map((turn) =>
          turn.turnId === event.request.turnId
            ? {
                ...turn,
                pendingRequestIds: [...turn.pendingRequestIds, event.request.requestId],
              }
            : turn,
        ),
      };
    case "server_request_resolved": {
      const pendingRequests = currentThread.runtime.pendingRequests.filter(
        (request) => request.requestId !== event.requestId,
      );
      return {
        ...currentThread,
        runtime: {
          ...currentThread.runtime,
          turnState: pendingRequests.length > 0 ? "waitingApproval" : "running",
          pendingRequests,
        },
        timeline: currentThread.timeline.map((turn) => ({
          ...turn,
          pendingRequestIds: turn.pendingRequestIds.filter((requestId) => requestId !== event.requestId),
        })),
      };
    }
    case "activity_card_completed":
      return currentThread;
    case "thread_stream_error":
      return {
        ...currentThread,
        runtime: {
          ...currentThread.runtime,
          connection: "disconnected",
          lastError: {
            source: "stream",
            message: event.message,
          },
        },
      };
    case "mcp_list": {
      const mcpCard: ActivityCardModel = {
        id: "mcp-list",
        kind: "mcpList",
        mcps: event.mcps,
      };
      // Prefer inProgress turn, then last turn, else create synthetic one
      const inProgressIdx = currentThread.timeline.findIndex((t) => t.status === "inProgress");
      if (inProgressIdx !== -1) {
        return {
          ...currentThread,
          timeline: currentThread.timeline.map((turn, idx) =>
            idx === inProgressIdx
              ? { ...turn, activityCards: upsertActivityCard(turn.activityCards, mcpCard) }
              : turn,
          ),
        };
      }
      if (currentThread.timeline.length > 0) {
        const lastIdx = currentThread.timeline.length - 1;
        return {
          ...currentThread,
          timeline: currentThread.timeline.map((turn, idx) =>
            idx === lastIdx
              ? { ...turn, activityCards: upsertActivityCard(turn.activityCards, mcpCard) }
              : turn,
          ),
        };
      }
      // Empty timeline: create synthetic turn
      return {
        ...currentThread,
        timeline: [
          {
            turnId: "mcp-list",
            status: "completed" as const,
            userText: "/mcp",
            assistantText: "",
            activityCards: [mcpCard],
            pendingRequestIds: [],
            lastError: null,
          },
        ],
      };
    }
    case "token_usage_updated": {
      const tokenCard: ActivityCardModel = {
        id: `token-usage-${event.turnId}`,
        kind: "tokenUsage",
        totalTokens: event.totalTokens,
        inputTokens: event.inputTokens,
        outputTokens: event.outputTokens,
        cachedInputTokens: event.cachedInputTokens,
        reasoningOutputTokens: event.reasoningOutputTokens,
        modelContextWindow: event.modelContextWindow,
      };
      return {
        ...currentThread,
        timeline: currentThread.timeline.map((turn) =>
          turn.turnId === event.turnId
            ? { ...turn, activityCards: upsertActivityCard(turn.activityCards, tokenCard) }
            : turn,
        ),
      };
    }
    case "hook_started": {
      const hookCard: ActivityCardModel = {
        id: event.hookId,
        kind: "hookEvent",
        hookName: event.hookName,
        handlerType: event.handlerType,
        status: "started",
        durationMs: null,
      };
      // Attach to turn if turnId present
      if (event.turnId) {
        return {
          ...currentThread,
          timeline: currentThread.timeline.map((turn) =>
            turn.turnId === event.turnId
              ? { ...turn, activityCards: upsertActivityCard(turn.activityCards, hookCard) }
              : turn,
          ),
        };
      }
      return currentThread;
    }
    case "hook_completed": {
      // Update existing hook card with completed status
      return {
        ...currentThread,
        timeline: currentThread.timeline.map((turn) => ({
          ...turn,
          activityCards: turn.activityCards.map((card) =>
            card.id === event.hookId && card.kind === "hookEvent"
              ? { ...card, status: event.status as "completed" | "failed", durationMs: event.durationMs }
              : card,
          ),
        })),
      };
    }
    case "terminal_interaction": {
      return {
        ...currentThread,
        timeline: currentThread.timeline.map((turn) =>
          turn.turnId === event.turnId
            ? {
                ...turn,
                activityCards: turn.activityCards.map((card) =>
                  card.id === event.itemId && card.kind === "commandExecution"
                    ? { ...card, processId: event.processId, interactiveMode: true }
                    : card,
                ),
              }
            : turn,
        ),
      };
    }
    case "turn_diff_updated": {
      const diffCard: ActivityCardModel = {
        id: `turn-diff-${event.turnId}`,
        kind: "turnDiff",
        diff: event.diff,
      };
      return {
        ...currentThread,
        timeline: currentThread.timeline.map((turn) =>
          turn.turnId === event.turnId
            ? { ...turn, activityCards: upsertActivityCard(turn.activityCards, diffCard) }
            : turn,
        ),
      };
    }
  }
}
