import { useEffect, useState, useMemo } from "react";
import { useSessionStore } from "../store/session-store";
import { useI18n } from "../i18n/i18n";

export function McpPage() {
  const { t } = useI18n();
  const mcps = useSessionStore((state) => state.mcps);
  const mcpsLoading = useSessionStore((state) => state.mcpsLoading);
  const mcpsError = useSessionStore((state) => state.mcpsError);
  const fetchMcps = useSessionStore((state) => state.fetchMcps);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    fetchMcps();
  }, [fetchMcps]);

  const handleBack = () => {
    window.location.href = "/";
  };

  const navigateToMcpDetail = (serverName: string) => {
    const path = `/mcp/${encodeURIComponent(serverName)}`;
    window.location.href = path;
  };

  const getAuthStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      authenticated: "已连接",
      authenticating: "认证中",
      notLoggedIn: "未登录",
      bearerToken: "Bearer Token",
      oAuth: "OAuth",
      error: "错误",
      unsupported: "不支持",
    };
    return labels[status] || status;
  };

  const getAuthStatusClass = (status: string) => {
    return `mcp-card__status--${status}`;
  };

  const filteredMcps = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return mcps;
    return mcps.filter((mcp) => mcp.name.toLowerCase().includes(query));
  }, [mcps, searchQuery]);

  if (mcpsLoading) {
    return (
      <div className="mcp-page">
        <div className="mcp-page__loading">
          <div className="mcp-page__spinner"></div>
          <span>{t("page.loading")}</span>
        </div>
      </div>
    );
  }

  if (mcpsError) {
    return (
      <div className="mcp-page">
        <div className="mcp-page__error">{mcpsError}</div>
      </div>
    );
  }

  return (
    <div className="mcp-page">
      <header className="mcp-page__header">
        <button className="back-button" onClick={handleBack}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
          {t("page.back")}
        </button>
        <h1>{t("page.mcp")}</h1>
      </header>

      <div className="mcp-page__search">
        <div className="mcp-page__search-wrapper">
          <svg className="mcp-page__search-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <path d="M21 21l-4.35-4.35" />
          </svg>
          <input
            type="text"
            className="mcp-page__search-input"
            placeholder={t("page.searchMcp")}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            autoFocus
          />
        </div>
      </div>

      <div className="mcp-page__content">
        {filteredMcps.length === 0 ? (
          <div className="mcp-page__empty">
            <span className="mcp-page__empty-icon">🔌</span>
            <p>{t("page.noMcp")}</p>
          </div>
        ) : (
          <div className="mcp-page__grid">
            {filteredMcps.map((mcp, index) => (
              <button
                key={mcp.name}
                className="mcp-card"
                onClick={() => navigateToMcpDetail(mcp.name)}
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <div className="mcp-card__icon">🔌</div>
                <div className="mcp-card__content">
                  <div className="mcp-card__name">{mcp.name}</div>
                  <div className={`mcp-card__status ${getAuthStatusClass(mcp.authStatus)}`}>
                    <span className="mcp-card__status-dot"></span>
                    {getAuthStatusLabel(mcp.authStatus)}
                  </div>
                  <div className="mcp-card__meta">
                    <span className="mcp-card__badge">{Object.keys(mcp.tools).length} tools</span>
                    <span className="mcp-card__badge">{mcp.resources.length} resources</span>
                  </div>
                </div>
                <div className="mcp-card__arrow">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M9 18l6-6-6-6" />
                  </svg>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
