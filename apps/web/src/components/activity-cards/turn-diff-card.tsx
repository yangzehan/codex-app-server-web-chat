import type { ActivityCardModel } from "@codex-app-server-webchat/shared";

interface Props {
  card: Extract<ActivityCardModel, { kind: "turnDiff" }>;
}

export function TurnDiffCard({ card }: Props) {
  return (
    <div className="activity-card__stack activity-card__turn-diff">
      <div className="turn-diff__header">
        <span className="turn-diff__icon">📝</span>
        <span className="turn-diff__title">Turn Diff</span>
      </div>
      <pre className="turn-diff__content">{card.diff}</pre>
    </div>
  );
}