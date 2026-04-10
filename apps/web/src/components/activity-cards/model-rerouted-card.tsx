export function ModelReroutedCard({
  fromModel,
  toModel,
  reason,
}: {
  fromModel: string;
  toModel: string;
  reason: string;
}) {
  return (
    <div className="activity-card__stack activity-card__model-rerouted">
      <div className="model-rerouted__header">
        <span className="model-rerouted__icon">🔄</span>
        <span className="model-rerouted__label">Model Rerouted</span>
      </div>
      <div className="model-rerouted__models">
        <span className="model-rerouted__from">{fromModel}</span>
        <span className="model-rerouted__arrow">→</span>
        <span className="model-rerouted__to">{toModel}</span>
      </div>
      {reason && <div className="model-rerouted__reason">{reason}</div>}
    </div>
  );
}
