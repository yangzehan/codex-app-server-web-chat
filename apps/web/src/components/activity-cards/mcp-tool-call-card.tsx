import type { McpToolCallStatus } from "@codex-app-server-webchat/shared";

const STATUS_COLORS: Record<McpToolCallStatus, string> = {
  pending: "var(--text-muted)",
  started: "var(--accent)",
  inProgress: "var(--accent)",
  completed: "var(--success)",
  failed: "var(--error)",
};

export function McpToolCallCard({
  server,
  tool,
  status,
  arguments: args,
  result,
  error,
  durationMs,
}: {
  server: string;
  tool: string;
  status: McpToolCallStatus;
  arguments: string;
  result: string | null;
  error: string | null;
  durationMs: number | null;
}) {
  return (
    <div className="activity-card__stack activity-card__mcp-tool-call">
      <div className="mcp-tool-call__header">
        <span className="mcp-tool-call__icon">🔌</span>
        <span className="mcp-tool-call__server">{server}</span>
        <span className="mcp-tool-call__divider">/</span>
        <span className="mcp-tool-call__tool">{tool}</span>
        <span
          className="mcp-tool-call__status"
          style={{ color: STATUS_COLORS[status] }}
        >
          {status}
        </span>
      </div>
      {durationMs !== null && (
        <div className="mcp-tool-call__duration">{durationMs}ms</div>
      )}
    </div>
  );
}
