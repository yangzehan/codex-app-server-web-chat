import type { ActivityCardModel, TurnStatus } from "@codex-app-server-webchat/shared";
import { getThoughtHeading, getThoughtSummary } from "./activity-copy";

export function AssistantTurnBlock({
  assistantText,
  activityCards,
  status,
  isActivityOpen,
  onToggleActivity,
}: {
  assistantText: string;
  activityCards: ActivityCardModel[];
  status: TurnStatus;
  isActivityOpen: boolean;
  onToggleActivity(): void;
}) {
  return (
    <div className="bubble-row bubble-row--assistant">
      <div className="assistant-turn">
        {activityCards.length > 0 ? (
          <button
            className={`thought-strip ${isActivityOpen ? "thought-strip--active" : ""}`}
            type="button"
            aria-expanded={isActivityOpen}
            aria-label={`${isActivityOpen ? "Close" : "Open"} thoughts`}
            onClick={onToggleActivity}
          >
            <span className="thought-strip__dot" aria-hidden="true" />
            <span className="thought-strip__label">{getThoughtHeading(status, activityCards)}</span>
            <span className="thought-strip__summary">{getThoughtSummary(activityCards)}</span>
          </button>
        ) : null}
        <div className="assistant-message" data-testid="assistant-message">
          {assistantText ? (
            assistantText
          ) : (
            <span className="assistant-message__placeholder">Thinking through the next step…</span>
          )}
        </div>
      </div>
    </div>
  );
}
