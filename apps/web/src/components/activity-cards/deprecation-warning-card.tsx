import type { ActivityCardModel } from "@codex-app-server-webchat/shared";

interface Props {
  card: Extract<ActivityCardModel, { kind: "deprecationWarning" }>;
}

export function DeprecationWarningCard({ card }: Props) {
  return (
    <div className="activity-card__stack activity-card__deprecation-warning">
      <div className="deprecation-warning__header">
        <span className="deprecation-warning__icon">⚠️</span>
        <span className="deprecation-warning__title">Deprecation Warning</span>
      </div>
      <div className="deprecation-warning__summary">{card.summary}</div>
      {card.details && (
        <div className="deprecation-warning__details">
          <div className="details-label">Details:</div>
          <pre className="details-content">{card.details}</pre>
        </div>
      )}
    </div>
  );
}
