import type { ActivityCardModel } from "@codex-app-server-webchat/shared";

interface Props {
  card: Extract<ActivityCardModel, { kind: "tokenUsage" }>;
}

export function TokenUsageCard({ card }: Props) {
  return (
    <div className="activity-card__stack activity-card__token-usage">
      <div className="token-usage__header">
        <span className="token-usage__icon">📊</span>
        <span className="token-usage__title">Token Usage</span>
      </div>
      <div className="token-usage__stats">
        <div className="token-row">
          <span className="token-label">Total:</span>
          <span className="token-value">{card.totalTokens.toLocaleString()}</span>
        </div>
        <div className="token-row">
          <span className="token-label">Input:</span>
          <span className="token-value">{card.inputTokens.toLocaleString()}</span>
        </div>
        <div className="token-row">
          <span className="token-label">Output:</span>
          <span className="token-value">{card.outputTokens.toLocaleString()}</span>
        </div>
        {card.cachedInputTokens > 0 && (
          <div className="token-row">
            <span className="token-label">Cached:</span>
            <span className="token-value">{card.cachedInputTokens.toLocaleString()}</span>
          </div>
        )}
        {card.reasoningOutputTokens > 0 && (
          <div className="token-row">
            <span className="token-label">Reasoning:</span>
            <span className="token-value">{card.reasoningOutputTokens.toLocaleString()}</span>
          </div>
        )}
        {card.modelContextWindow && (
          <div className="token-row">
            <span className="token-label">Context Window:</span>
            <span className="token-value">{card.modelContextWindow.toLocaleString()}</span>
          </div>
        )}
      </div>
    </div>
  );
}