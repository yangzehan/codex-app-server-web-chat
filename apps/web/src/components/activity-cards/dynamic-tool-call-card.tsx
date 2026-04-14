import type { DynamicToolCallStatus } from "@codex-app-server-webchat/shared";

const STATUS_COLORS: Record<DynamicToolCallStatus, string> = {
  pending: "var(--text-muted)",
  started: "var(--accent)",
  inProgress: "var(--accent)",
  completed: "var(--success)",
  failed: "var(--error)",
};

export function DynamicToolCallCard({
  tool,
  status,
  arguments: args,
  success,
  durationMs,
}: {
  tool: string;
  status: DynamicToolCallStatus;
  arguments: string;
  success: boolean | null;
  durationMs: number | null;
}) {
  return (
    <div className="activity-card__stack activity-card__dynamic-tool-call">
      <div className="dynamic-tool-call__header">
        <span className="dynamic-tool-call__icon">⚙️</span>
        <span className="dynamic-tool-call__tool">{tool}</span>
        <span
          className="dynamic-tool-call__status"
          style={{ color: STATUS_COLORS[status] }}
        >
          {status}
        </span>
      </div>
      {durationMs !== null && (
        <div className="dynamic-tool-call__duration">{durationMs}ms</div>
      )}
    </div>
  );
}
