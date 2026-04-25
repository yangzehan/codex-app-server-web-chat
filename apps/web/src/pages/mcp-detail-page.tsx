import { useEffect, useMemo, useState } from "react";
import { useSessionStore } from "../store/session-store";
import { authenticateMcp, getStoredMcpToken, storeMcpToken } from "../lib/api";

interface McpDetailPageProps {
  serverName: string;
}

export function McpDetailPage({ serverName }: McpDetailPageProps) {
  const mcps = useSessionStore((state) => state.mcps);
  const fetchMcps = useSessionStore((state) => state.fetchMcps);
  const [bearerToken, setBearerToken] = useState("");
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState(false);
  const [storedToken, setStoredToken] = useState<string | null>(null);

  // Load stored token on mount
  useEffect(() => {
    const token = getStoredMcpToken(serverName);
    setStoredToken(token);
  }, [serverName]);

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

  const handleAuthenticate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bearerToken.trim()) {
      setAuthError("请输入 Bearer Token");
      return;
    }

    setIsAuthenticating(true);
    setAuthError(null);
    setAuthSuccess(false);

    try {
      // Store token and authenticate
      storeMcpToken(serverName, bearerToken);
      const result = await authenticateMcp(serverName, bearerToken);

      if (result.success) {
        setStoredToken(bearerToken);
        setBearerToken("");
        setAuthSuccess(true);
        // Refresh MCP list to see updated status
        setTimeout(() => fetchMcps(), 1500);
      } else {
        setAuthError(result.error || "认证失败");
        setAuthSuccess(false);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "认证失败");
    } finally {
      setIsAuthenticating(false);
    }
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
      notLoggedIn: "未登录",
      bearerToken: "需要 Token",
      oAuth: "OAuth",
      error: "错误",
      unsupported: "不支持",
    };
    return labels[status] || status;
  };

  const needsAuthentication = mcp.authStatus === "bearerToken" || mcp.authStatus === "notLoggedIn";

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
        {needsAuthentication && !authSuccess && (
          <section className="mcp-detail-page__section">
            <h2>认证</h2>
            <div className="mcp-auth-form">
              <p className="mcp-auth-form__description">
                {storedToken
                  ? "已存储 Token。当此 MCP 服务需要认证时会自动使用。"
                  : "此 MCP 服务器需要 Bearer Token 认证。请输入您的 API Token。"}
              </p>
              {storedToken && (
                <div className="mcp-auth-form__stored">
                  <span className="mcp-auth-form__stored-label">已存储 Token:</span>
                  <code className="mcp-auth-form__stored-preview">
                    {storedToken.substring(0, 8)}...{storedToken.substring(storedToken.length - 4)}
                  </code>
                </div>
              )}
              <form onSubmit={handleAuthenticate}>
                <input
                  type="password"
                  className="mcp-auth-form__input"
                  placeholder="输入新的 Bearer Token 替换当前存储..."
                  value={bearerToken}
                  onChange={(e) => setBearerToken(e.target.value)}
                  disabled={isAuthenticating}
                />
                {authError && (
                  <p className={authError.includes("Token stored") ? "mcp-auth-form__info" : "mcp-auth-form__error"}>
                    {authError}
                  </p>
                )}
                <button
                  type="submit"
                  className="mcp-auth-form__submit"
                  disabled={isAuthenticating}
                >
                  {isAuthenticating ? "验证中..." : storedToken ? "更新 Token" : "保存并验证"}
                </button>
              </form>
              {storedToken && (
                <p className="mcp-auth-form__hint">
                  提示: 当你在聊天中使用此 MCP 服务时，Token 会自动发送进行认证
                </p>
              )}
            </div>
          </section>
        )}

        {authSuccess && (
          <section className="mcp-detail-page__section">
            <div className="mcp-auth-success">
              <span className="mcp-auth-success__icon">✓</span>
              <span>认证成功！</span>
            </div>
          </section>
        )}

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
