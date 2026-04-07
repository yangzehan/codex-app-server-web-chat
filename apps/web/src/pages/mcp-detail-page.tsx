import { useEffect, useMemo } from "react";
import { useSessionStore } from "../store/session-store";

interface McpDetailPageProps {
  serverName: string;
}

export function McpDetailPage({ serverName }: McpDetailPageProps) {
  const mcps = useSessionStore((state) => state.mcps);
  const fetchMcps = useSessionStore((state) => state.fetchMcps);

  useEffect(() => {
    if (mcps.length === 0) {
      fetchMcps();
    }
  }, [mcps.length, fetchMcps]);

  const mcp = useMemo(() => {
    return mcps.find((m) => m.name === serverName);
  }, [mcps, serverName]);

  const handleBack = () => {
    window.location.href = "/mcp";
  };

  if (!mcp) {
    return (
      <div className="mcp-detail-page">
        <div className="mcp-detail-page__loading">加载中...</div>
      </div>
    );
  }

  const getAuthStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      authenticated: "已连接",
      authenticating: "认证中",
      unauthenticated: "未连接",
      error: "错误",
    };
    return labels[status] || status;
  };

  return (
    <div className="mcp-detail-page">
      <header className="mcp-detail-page__header">
        <button className="back-button" onClick={handleBack}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
          返回
        </button>
        <h1>{mcp.name}</h1>
        <span className={`mcp-detail-page__status mcp-detail-page__status--${mcp.authStatus}`}>
          {getAuthStatusLabel(mcp.authStatus)}
        </span>
      </header>

      <div className="mcp-detail-page__content">
        <section className="mcp-detail-page__section">
          <h2>Tools ({Object.keys(mcp.tools).length})</h2>
          <div className="mcp-detail-page__list">
            {Object.entries(mcp.tools).map(([name, tool]) => (
              <div key={name} className="mcp-detail-page__item">
                <div className="mcp-detail-page__item-name">{name}</div>
                <div className="mcp-detail-page__item-desc">{tool.description || "No description"}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="mcp-detail-page__section">
          <h2>Resources ({mcp.resources.length})</h2>
          <div className="mcp-detail-page__list">
            {mcp.resources.map((resource) => (
              <div key={resource.uri} className="mcp-detail-page__item">
                <div className="mcp-detail-page__item-name">{resource.name || resource.uri}</div>
                <div className="mcp-detail-page__item-desc">{resource.description || "No description"}</div>
                <div className="mcp-detail-page__item-meta">{resource.uri}</div>
              </div>
            ))}
          </div>
        </section>

        {mcp.resourceTemplates.length > 0 && (
          <section className="mcp-detail-page__section">
            <h2>Resource Templates ({mcp.resourceTemplates.length})</h2>
            <div className="mcp-detail-page__list">
              {mcp.resourceTemplates.map((template, index) => (
                <div key={index} className="mcp-detail-page__item">
                  <div className="mcp-detail-page__item-name">{template.name || template.uriTemplate}</div>
                  <div className="mcp-detail-page__item-desc">{template.description || "No description"}</div>
                  <div className="mcp-detail-page__item-meta">{template.uriTemplate}</div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
