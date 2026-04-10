import type { ActivityCardModel, TurnStatus } from "@codex-app-server-webchat/shared";
import { PlanCard } from "./activity-cards/plan-card";
import { ReasoningCard } from "./activity-cards/reasoning-card";
import { CommandCard } from "./activity-cards/command-card";
import { FileChangeCard } from "./activity-cards/file-change-card";
import { ErrorCard } from "./activity-cards/error-card";
import { FallbackCard } from "./activity-cards/fallback-card";
import { McpListCard } from "./activity-cards/mcp-list-card";
import { ModelReroutedCard } from "./activity-cards/model-rerouted-card";
import { ConfigWarningCard } from "./activity-cards/config-warning-card";
import { getActivityEyebrow, getActivityKindLabel, getThoughtHeading, getThoughtSummary } from "./activity-copy";

function renderCard(card: ActivityCardModel) {
  switch (card.kind) {
    case "plan":
      return <PlanCard text={card.text} />;
    case "reasoning":
      return <ReasoningCard summary={card.summary} content={card.content} />;
    case "commandExecution":
      return <CommandCard command={card.command} cwd={card.cwd} output={card.output} />;
    case "fileChange":
      return <FileChangeCard output={card.output} changes={card.changes} />;
    case "error":
      return <ErrorCard message={card.message} details={card.details} />;
    case "fallback":
      return <FallbackCard itemType={card.itemType} />;
    case "mcpList":
      return <McpListCard mcps={card.mcps} />;
    case "modelRerouted":
      return <ModelReroutedCard fromModel={card.fromModel} toModel={card.toModel} reason={card.reason} />;
    case "configWarning":
      return <ConfigWarningCard message={card.message} severity={card.severity} />;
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
