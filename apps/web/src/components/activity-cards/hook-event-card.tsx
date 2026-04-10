import type { ActivityCardModel } from "@codex-app-server-webchat/shared";

interface Props {
  card: Extract<ActivityCardModel, { kind: "hookEvent" }>;
}

const STATUS_COLORS = {
  started: "var(--accent)",
  completed: "var(--success)",
  failed: "var(--error)",
};

export function HookEventCard({ card }: Props) {
  return (
    <div className="activity-card__stack activity-card__hook-event">
      <div className="hook-event__header">
        <span className="hook-event__icon">🪝</span>
        <span className="hook-event__name">Hook: {card.hookName}</span>
        <span className="hook-event__status" style={{ color: STATUS_COLORS[card.status] }}>
          {card.status}
        </span>
      </div>
      <div className="hook-event__info">
        <span className="hook-event__type">Type: {card.handlerType}</span>
        {card.durationMs !== null && (
          <span className="hook-event__duration">Duration: {card.durationMs}ms</span>
        )}
      </div>
    </div>
  );
}