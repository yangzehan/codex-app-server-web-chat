import type { McpServerStatus } from "@codex-app-server-webchat/shared";

interface McpListCardProps {
  mcps: McpServerStatus[];
}

export function McpListCard({ mcps }: McpListCardProps) {
  const getAuthStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      authenticated: "已连接",
      authenticating: "认证中",
      unauthenticated: "未连接",
      error: "错误",
    };
    return labels[status] || status;
  };

  const getAuthStatusClass = (status: string) => {
    return `mcp-list-card__status--${status}`;
  };

  return (
    <div className="mcp-list-card">
      <div className="mcp-list-card__header">
        <span className="mcp-list-card__title">MCP Servers</span>
        <span className="mcp-list-card__count">{mcps.length}</span>
      </div>
      <div className="mcp-list-card__list">
        {mcps.map((mcp) => (
          <div key={mcp.name} className="mcp-list-card__item">
            <div className="mcp-list-card__item-icon">🔌</div>
            <div className="mcp-list-card__item-info">
              <div className="mcp-list-card__item-name">{mcp.name}</div>
              <div className={`mcp-list-card__status ${getAuthStatusClass(mcp.authStatus)}`}>
                <span className="mcp-list-card__status-dot"></span>
                {getAuthStatusLabel(mcp.authStatus)}
              </div>
            </div>
            <div className="mcp-list-card__item-badges">
              <span className="mcp-list-card__badge">{Object.keys(mcp.tools).length}</span>
              <span className="mcp-list-card__badge">{mcp.resources.length}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
