import type { ActivityCardModel, TurnStatus } from "@codex-app-server-webchat/shared";
import { PlanCard } from "./activity-cards/plan-card";
import { ReasoningCard } from "./activity-cards/reasoning-card";
import { CommandCard } from "./activity-cards/command-card";
import { FileChangeCard } from "./activity-cards/file-change-card";
import { ErrorCard } from "./activity-cards/error-card";
import { FallbackCard } from "./activity-cards/fallback-card";
import { McpListCard } from "./activity-cards/mcp-list-card";
import { McpToolCallCard } from "./activity-cards/mcp-tool-call-card";
import { DynamicToolCallCard } from "./activity-cards/dynamic-tool-call-card";
import { CollabAgentCard } from "./activity-cards/collab-agent-card";
import { WebSearchCard } from "./activity-cards/web-search-card";
import { ImageViewCard } from "./activity-cards/image-view-card";
import { ImageGenerationCard } from "./activity-cards/image-generation-card";
import { ReviewModeCard } from "./activity-cards/review-mode-card";
import { ContextCompactionCard } from "./activity-cards/context-compaction-card";
import { HookPromptCard } from "./activity-cards/hook-prompt-card";
import { HookEventCard } from "./activity-cards/hook-event-card";
import { TokenUsageCard } from "./activity-cards/token-usage-card";
import { TurnDiffCard } from "./activity-cards/turn-diff-card";
import { getActivityEyebrow, getActivityKindLabel, getThoughtHeading, getThoughtSummary } from "./activity-copy";

function renderCard(card: ActivityCardModel) {
  switch (card.kind) {
    case "plan":
      return <PlanCard text={card.text} />;
    case "reasoning":
      return <ReasoningCard summary={card.summary} content={card.content} />;
    case "commandExecution":
      return <CommandCard command={card.command} cwd={card.cwd} output={card.output} processId={card.processId} interactiveMode={card.interactiveMode} />;
    case "fileChange":
      return <FileChangeCard output={card.output} changes={card.changes} />;
    case "error":
      return <ErrorCard message={card.message} details={card.details} />;
    case "fallback":
      return <FallbackCard itemType={card.itemType} />;
    case "mcpList":
      return <McpListCard mcps={card.mcps} />;
    case "mcpToolCall":
      return <McpToolCallCard {...card} />;
    case "dynamicToolCall":
      return <DynamicToolCallCard {...card} />;
    case "collabAgentToolCall":
      return <CollabAgentCard {...card} />;
    case "webSearch":
      return <WebSearchCard {...card} />;
    case "imageView":
      return <ImageViewCard {...card} />;
    case "imageGeneration":
      return <ImageGenerationCard {...card} />;
    case "enteredReviewMode":
    case "exitedReviewMode":
      return <ReviewModeCard kind={card.kind} review={card.review} />;
    case "contextCompaction":
      return <ContextCompactionCard />;
    case "hookPrompt":
      return <HookPromptCard fragments={card.fragments} />;
    case "tokenUsage":
      return <TokenUsageCard card={card} />;
    case "hookEvent":
      return <HookEventCard card={card} />;
    case "turnDiff":
      return <TurnDiffCard card={card} />;
  }
}

export function ActivityPanel({
  activityCards,
  status = "completed",
}: {
  activityCards: ActivityCardModel[];
  status?: TurnStatus;
}) {
  const eventSummary = `${activityCards.length} process event${activityCards.length === 1 ? "" : "s"}`;

  if (activityCards.length === 0) {
    return null;
  }

  return (
    <section className="activity-group activity-panel" data-testid="activity-group">
      <div className="activity-panel__header">
        <span className="activity-panel__eyebrow">{getActivityEyebrow(status)}</span>
        <h3 className="activity-panel__title">{getThoughtHeading(status, activityCards)}</h3>
        <p className="activity-panel__summary">
          {getThoughtSummary(activityCards)}
          <span className="activity-panel__summary-separator" aria-hidden="true">
            {" "}
            ·{" "}
          </span>
          {eventSummary}
        </p>
      </div>
      <div className="activity-group__body">
        <div className="activity-panel__cards">
          {activityCards.map((card) => (
            <div key={card.id} className="activity-card" data-testid="activity-item">
              <p className="activity-card__kind">{getActivityKindLabel(card.kind)}</p>
              {renderCard(card)}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
