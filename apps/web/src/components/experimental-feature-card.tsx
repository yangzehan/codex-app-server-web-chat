interface ExperimentalFeatureCardProps {
  name: string;
  displayName: string | null;
  description: string | null;
  stage: string;
  enabled: boolean;
  defaultEnabled: boolean;
  onToggle: (name: string, enabled: boolean) => void;
}

export function ExperimentalFeatureCard({
  name,
  displayName,
  description,
  stage,
  enabled,
  defaultEnabled,
  onToggle,
}: ExperimentalFeatureCardProps) {
  return (
    <div className="experimental-feature-card">
      <div className="experimental-feature-header">
        <span className="experimental-feature-name">{displayName ?? name}</span>
        <span className={`experimental-feature-stage stage--${stage.toLowerCase()}`}>
          {stage}
        </span>
      </div>
      {description && (
        <div className="experimental-feature-description">{description}</div>
      )}
      <div className="experimental-feature-footer">
        <label className="experimental-feature-toggle">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => onToggle(name, e.target.checked)}
          />
          <span>Enabled</span>
        </label>
        {enabled !== defaultEnabled && (
          <span className="experimental-feature-modified">Modified</span>
        )}
      </div>
    </div>
  );
}
