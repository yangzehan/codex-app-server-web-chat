import type { ActivityCardModel } from "@codex-app-server-webchat/shared";

type ApprovalDecisionCardModel = Extract<ActivityCardModel, { kind: "approvalDecision" }>;

const decisionLabels: Record<ApprovalDecisionCardModel["decision"], string> = {
  accept: "Accepted approval",
  acceptForSession: "Accepted for session",
  decline: "Declined approval",
  cancel: "Canceled approval",
};

export function ApprovalDecisionCard({ card }: { card: ApprovalDecisionCardModel }) {
  const resolvedAt = new Date(card.resolvedAt).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="activity-card__stack">
      <p>{decisionLabels[card.decision]}</p>
      <p className="activity-card__muted">{card.summary} · {resolvedAt}</p>
      {card.input ? <pre className="activity-card__text">{card.input}</pre> : null}
    </div>
  );
}
