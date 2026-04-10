const SEVERITY_COLORS = {
  info: "var(--accent)",
  warning: "var(--warning)",
  error: "var(--error)",
} as const;

export function ConfigWarningCard({
  message,
  severity = "warning",
}: {
  message: string;
  severity?: "info" | "warning" | "error";
}) {
  return (
    <div className="activity-card__stack activity-card__config-warning">
      <div className="config-warning__header">
        <span className="config-warning__icon">⚠️</span>
        <span className="config-warning__label">Config Warning</span>
        <span
          className="config-warning__severity"
          style={{ color: SEVERITY_COLORS[severity] }}
        >
          {severity}
        </span>
      </div>
      <div className="config-warning__message">{message}</div>
    </div>
  );
}
