import { useEffect } from "react";
import { useSessionStore } from "../store/session-store";

interface PluginDetailPageProps {
  marketplaceName: string;
  pluginName: string;
  marketplacePath: string;
}

export function PluginDetailPage({ marketplaceName, pluginName, marketplacePath }: PluginDetailPageProps) {
  const pluginDetail = useSessionStore((state) => state.pluginDetail);
  const fetchPluginDetail = useSessionStore((state) => state.fetchPluginDetail);
  const clearPluginDetail = useSessionStore((state) => state.clearPluginDetail);

  useEffect(() => {
    fetchPluginDetail(marketplaceName, pluginName, marketplacePath);
    return () => clearPluginDetail();
  }, [marketplaceName, pluginName, marketplacePath, fetchPluginDetail, clearPluginDetail]);

  const handleBack = () => {
    window.location.href = "/plugins";
  };

  if (!pluginDetail) {
    return (
      <div className="plugin-detail-page">
        <header className="detail-header">
          <button className="back-button" onClick={handleBack} aria-label="Back">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M12.5 15L7.5 10L12.5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
          <span className="header-title">Loading...</span>
        </header>
        <div className="detail-content">
          <div className="loading-card">Loading plugin details...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="plugin-detail-page">
      <header className="detail-header">
        <button className="back-button" onClick={handleBack} aria-label="Back">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M12.5 15L7.5 10L12.5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
        <span className="header-title">{pluginDetail.summary.name}</span>
      </header>

      <main className="detail-content">
        {/* Basic Info Card */}
        <section className="detail-card">
          <h2 className="card-title">About</h2>
          <div className="info-item">
            <span className="info-label">Name</span>
            <span className="info-value">{pluginDetail.summary.name}</span>
          </div>
          {pluginDetail.description && (
            <div className="info-item">
              <span className="info-label">Description</span>
              <span className="info-value description">{pluginDetail.description}</span>
            </div>
          )}
          <div className="info-item">
            <span className="info-label">Marketplace</span>
            <span className="info-value secondary">{pluginDetail.marketplaceName}</span>
          </div>
          <div className="info-item">
            <span className="info-label">Path</span>
            <span className="info-value secondary path">{pluginDetail.marketplacePath}</span>
          </div>
        </section>

        {/* Skills Card */}
        {pluginDetail.skills.length > 0 && (
          <section className="detail-card">
            <h2 className="card-title">Skills</h2>
            <ul className="item-list">
              {pluginDetail.skills.map((skill, index) => (
                <li key={index} className="list-item">
                  <svg className="item-icon" width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <path d="M10 2L12.5 7.5L18 10L12.5 12.5L10 18L7.5 12.5L2 10L7.5 7.5L10 2Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  <span>{skill.name}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Apps Card */}
        {pluginDetail.apps.length > 0 && (
          <section className="detail-card">
            <h2 className="card-title">Apps</h2>
            <ul className="item-list">
              {pluginDetail.apps.map((app, index) => (
                <li key={index} className="list-item">
                  <svg className="item-icon" width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <rect x="3" y="3" width="14" height="14" rx="2" stroke="currentColor" strokeWidth="1.5"/>
                    <path d="M7 10H13M10 7V13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                  </svg>
                  <span>{app.name}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* MCP Servers Card */}
        {pluginDetail.mcpServers.length > 0 && (
          <section className="detail-card">
            <h2 className="card-title">MCP Servers</h2>
            <ul className="item-list">
              {pluginDetail.mcpServers.map((server, index) => (
                <li key={index} className="list-item">
                  <svg className="item-icon" width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <rect x="2" y="4" width="16" height="12" rx="2" stroke="currentColor" strokeWidth="1.5"/>
                    <path d="M6 8H14M6 12H10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                  </svg>
                  <span>{server}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}
