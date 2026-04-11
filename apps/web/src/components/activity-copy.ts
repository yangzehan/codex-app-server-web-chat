import type { ActivityCardModel, TurnStatus } from "@codex-app-server-webchat/shared";

const activityKindLabels: Record<ActivityCardModel["kind"], string> = {
  plan: "Plan",
  reasoning: "Reasoning",
  commandExecution: "Commands",
  fileChange: "File edits",
  error: "Errors",
  fallback: "Events",
  mcpList: "MCP Servers",
  mcpToolCall: "MCP Tool",
  dynamicToolCall: "Dynamic Tool",
  collabAgentToolCall: "Collab Agent",
  webSearch: "Web Search",
  imageView: "Image View",
  imageGeneration: "Image Generation",
  hookPrompt: "Hook Prompt",
  enteredReviewMode: "Review Mode",
  exitedReviewMode: "Review Mode",
  contextCompaction: "Context Compaction",
};

function truncate(value: string, maxLength: number) {
  if (value.length <= maxLength) {
    return value;
  }

  return `${value.slice(0, maxLength - 1).trimEnd()}…`;
}

export function getThoughtHeading(status: TurnStatus, activityCards: ActivityCardModel[]) {
  if (status === "inProgress") {
    return "Thinking";
  }

  if (activityCards.some((card) => card.kind === "reasoning")) {
    return "Thoughts";
  }

  return "Activity";
}

export function getActivityEyebrow(status: TurnStatus) {
  return status === "inProgress" ? "Live reasoning" : "Reasoning details";
}

export function getActivityKindLabel(kind: ActivityCardModel["kind"]) {
  return activityKindLabels[kind];
}

export function getThoughtSummary(activityCards: ActivityCardModel[]) {
  const reasoningCard = activityCards.find((card) => card.kind === "reasoning");

  if (reasoningCard?.summary[0]) {
    return truncate(reasoningCard.summary[0], 96);
  }

  if (reasoningCard?.content[0]) {
    return truncate(reasoningCard.content[0], 96);
  }

  const labels = Array.from(new Set(activityCards.map((card) => activityKindLabels[card.kind])));
  if (labels.length === 0) {
    return "No process details yet";
  }

  return labels.join(" + ");
}
