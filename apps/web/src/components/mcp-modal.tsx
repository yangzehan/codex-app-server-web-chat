import { useEffect, useState, useMemo, type KeyboardEvent } from "react";
import type { McpServerStatus } from "@codex-app-server-webchat/shared";

interface McpModalProps {
  mcps: McpServerStatus[];
  isOpen: boolean;
  onClose: () => void;
}

export function McpModal({ mcps, isOpen, onClose }: McpModalProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMcp, setSelectedMcp] = useState<McpServerStatus | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSearchQuery("");
      setSelectedMcp(null);
    }
  }, [isOpen]);

  // 键盘事件处理
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        if (selectedMcp) {
          setSelectedMcp(null);
        } else {
          onClose();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, selectedMcp, onClose]);

  const filteredMcps = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return mcps;
    return mcps.filter((mcp) => mcp.name.toLowerCase().includes(query));
  }, [mcps, searchQuery]);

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

  const getAuthStatusClass = (status: string) => {
    return `mcp-modal-card__status--${status}`;
  };

  if (!isOpen) return null;

  return (
    <div className="mcp-modal-overlay" onClick={onClose}>
      <div className="mcp-modal" onClick={(e) => e.stopPropagation()}>
        <header className="mcp-modal__header">
          <h2>MCP 服务器</h2>
          <button className="mcp-modal__close" onClick={onClose}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </header>

        <div className="mcp-modal__search">
          <div className="mcp-modal__search-wrapper">
            <svg className="mcp-modal__search-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <path d="M21 21l-4.35-4.35" />
            </svg>
            <input
              type="text"
              className="mcp-modal__search-input"
              placeholder="搜索 MCP 服务器..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              autoFocus
            />
          </div>
        </div>

        <div className="mcp-modal__content">
          {filteredMcps.length === 0 ? (
            <div className="mcp-modal__empty">
              <span className="mcp-modal__empty-icon">🔌</span>
              <p>暂无可用 MCP 服务器</p>
            </div>
          ) : selectedMcp ? (
            <div className="mcp-modal__detail">
              <button className="mcp-modal__detail-back" onClick={() => setSelectedMcp(null)}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M19 12H5M12 19l-7-7 7-7" />
                </svg>
                返回列表
              </button>
              <h3 className="mcp-modal__detail-title">{selectedMcp.name}</h3>
              <div className={`mcp-modal__detail-status ${getAuthStatusClass(selectedMcp.authStatus)}`}>
                <span className="mcp-modal__detail-status-dot"></span>
                {getAuthStatusLabel(selectedMcp.authStatus)}
              </div>

              <div className="mcp-modal__detail-section">
                <h4>工具 ({Object.keys(selectedMcp.tools).length})</h4>
                <div className="mcp-modal__detail-list">
                  {Object.entries(selectedMcp.tools).map(([name, tool]) => (
                    <div key={name} className="mcp-modal__detail-item">
                      <div className="mcp-modal__detail-item-name">{name}</div>
                      <div className="mcp-modal__detail-item-desc">{tool.description || "无描述"}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mcp-modal__detail-section">
                <h4>资源 ({selectedMcp.resources.length})</h4>
                <div className="mcp-modal__detail-list">
                  {selectedMcp.resources.map((resource, index) => (
                    <div key={index} className="mcp-modal__detail-item">
                      <div className="mcp-modal__detail-item-name">{resource.uri}</div>
                      {resource.description && (
                        <div className="mcp-modal__detail-item-desc">{resource.description}</div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="mcp-modal__grid">
              {filteredMcps.map((mcp, index) => (
                <button
                  key={mcp.name}
                  className="mcp-modal-card"
                  onClick={() => setSelectedMcp(mcp)}
                  style={{ animationDelay: `${index * 30}ms` }}
                >
                  <div className="mcp-modal-card__icon">🔌</div>
                  <div className="mcp-modal-card__content">
                    <div className="mcp-modal-card__name">{mcp.name}</div>
                    <div className={`mcp-modal-card__status ${getAuthStatusClass(mcp.authStatus)}`}>
                      <span className="mcp-modal-card__status-dot"></span>
                      {getAuthStatusLabel(mcp.authStatus)}
                    </div>
                    <div className="mcp-modal-card__meta">
                      <span className="mcp-modal-card__badge">{Object.keys(mcp.tools).length} tools</span>
                      <span className="mcp-modal-card__badge">{mcp.resources.length} resources</span>
                    </div>
                  </div>
                  <div className="mcp-modal-card__arrow">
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
    </div>
  );
}