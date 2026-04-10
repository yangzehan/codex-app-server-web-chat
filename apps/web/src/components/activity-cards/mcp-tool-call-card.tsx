import type { McpToolCallStatus } from "@codex-app-server-webchat/shared";

const STATUS_COLORS: Record<McpToolCallStatus, string> = {
  pending: "var(--text-muted)",
  started: "var(--accent)",
  inProgress: "var(--accent)",
  completed: "var(--success)",
  failed: "var(--error)",
};

function formatJson(str: string): string {
  try {
    return JSON.stringify(JSON.parse(str), null, 2);
  } catch {
    return str;
  }
}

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
      <details className="mcp-tool-call__details">
        <summary className="mcp-tool-call__summary">Arguments</summary>
        <pre className="mcp-tool-call__json">{formatJson(args)}</pre>
      </details>
      {result !== null && (
        <details className="mcp-tool-call__details">
          <summary className="mcp-tool-call__summary">Result</summary>
          <pre className="mcp-tool-call__json mcp-tool-call__json--success">{formatJson(result)}</pre>
        </details>
      )}
      {error !== null && (
        <details className="mcp-tool-call__details">
          <summary className="mcp-tool-call__summary">Error</summary>
          <pre className="mcp-tool-call__json mcp-tool-call__json--error">{error}</pre>
        </details>
      )}
    </div>
  );
}
