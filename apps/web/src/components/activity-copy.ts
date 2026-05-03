import type { ActivityCardModel, TurnStatus } from "@codex-app-server-webchat/shared";

const activityKindLabels: Record<ActivityCardModel["kind"], string> = {
  plan: "Plan",
  reasoning: "Reasoning",
  commandExecution: "Commands",
  fileChange: "File edits",
  error: "Errors",
  fallback: "Events",
  mcpList: "MCP Servers",
  approvalDecision: "Approval",
  guardianReview: "Guardian review",
  windowsWarning: "Windows warning",
  mcpToolCall: "MCP tool",
  dynamicToolCall: "Tool call",
  collabAgentToolCall: "Agent",
  webSearch: "Web search",
  imageView: "Image",
  imageGeneration: "Image generation",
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
  return activityKindLabels[kind] ?? "Events";
}

export function getThoughtSummary(activityCards: ActivityCardModel[]) {
  const reasoningCard = activityCards.find((card) => card.kind === "reasoning");

  if (reasoningCard?.summary[0]) {
    return truncate(reasoningCard.summary[0], 96);
  }

  if (reasoningCard?.content[0]) {
    return truncate(reasoningCard.content[0], 96);
  }

  const labels = Array.from(new Set(activityCards.map((card) => getActivityKindLabel(card.kind))));
  if (labels.length === 0) {
    return "No process details yet";
  }

  return labels.join(" + ");
}
