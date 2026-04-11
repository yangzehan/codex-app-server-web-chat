import type { Model } from "@codex-app-server-webchat/shared";

interface ModelCardProps {
  model: Model;
  isSelected: boolean;
  onSelect: (modelId: string) => void;
}

export function ModelCard({ model, isSelected, onSelect }: ModelCardProps) {
  return (
    <div
      className={`model-card ${isSelected ? "model-card--selected" : ""}`}
      onClick={() => onSelect(model.id)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          onSelect(model.id);
        }
      }}
    >
      <div className="model-card-header">
        <span className="model-card-name">{model.displayName || model.model}</span>
        {model.isDefault && <span className="model-card-badge">Default</span>}
        {model.hidden && <span className="model-card-badge model-card-badge--hidden">Hidden</span>}
      </div>
      <div className="model-card-description">{model.description}</div>
      <div className="model-card-footer">
        <span className="model-card-id">{model.model}</span>
        {model.supportedReasoningEfforts.length > 0 && (
          <span className="model-card-reasoning">
            Supports reasoning
          </span>
        )}
      </div>
    </div>
  );
}
