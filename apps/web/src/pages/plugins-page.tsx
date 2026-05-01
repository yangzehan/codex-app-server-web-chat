import { useEffect, useState, useMemo } from "react";
import { useSessionStore } from "../store/session-store";
import { useI18n } from "../i18n/i18n";

type FilterType = "all" | "installed" | "available";
type SourceFilterType = "all" | "local" | "official";

export function PluginsPage() {
  const { t } = useI18n();
  const plugins = useSessionStore((state) => state.plugins);
  const pluginsLoading = useSessionStore((state) => state.pluginsLoading);
  const pluginsError = useSessionStore((state) => state.pluginsError);
  const fetchPlugins = useSessionStore((state) => state.fetchPlugins);
  const installPlugin = useSessionStore((state) => state.installPlugin);
  const uninstallPlugin = useSessionStore((state) => state.uninstallPlugin);
  const installedPlugins = useSessionStore((state) => state.installedPlugins);
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState<FilterType>("all");
  const [sourceFilter, setSourceFilter] = useState<SourceFilterType>("all");
  const [loadingPlugins, setLoadingPlugins] = useState<Set<string>>(new Set());
  const [pendingInstall, setPendingInstall] = useState<{
    marketplaceName: string;
    marketplacePath: string;
    pluginName: string;
    pluginId: string;
    pluginDisplayName: string;
  } | null>(null);
  const [errorToast, setErrorToast] = useState<string | null>(null);

  useEffect(() => {
    fetchPlugins();
  }, [fetchPlugins]);

  // Auto-dismiss error toast
  useEffect(() => {
    if (errorToast) {
      const timer = setTimeout(() => setErrorToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [errorToast]);

  const handleBack = () => {
    window.location.href = "/";
  };

  const filteredPlugins = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    let result = plugins;

    if (query) {
      result = result.filter(
        (p) =>
          p.summary.name.toLowerCase().includes(query) ||
          (p.summary.description?.toLowerCase().includes(query) ?? false)
      );
    }

    if (filter === "installed") {
      result = result.filter((p) => installedPlugins.has(p.id));
    } else if (filter === "available") {
      result = result.filter((p) => !installedPlugins.has(p.id));
    }

    // Source filter (local vs official) - mutually exclusive
    if (sourceFilter === "official") {
      result = result.filter((p) => p.marketplaceName === "openai-curated");
    } else if (sourceFilter === "local") {
      result = result.filter((p) => p.marketplaceName !== "openai-curated");
    }

    // Sort: installed plugins first, then alphabetically
    return [...result].sort((a, b) => {
      const aInstalled = installedPlugins.has(a.id);
      const bInstalled = installedPlugins.has(b.id);
      if (aInstalled && !bInstalled) return -1;
      if (!aInstalled && bInstalled) return 1;
      return a.summary.name.localeCompare(b.summary.name);
    });
  }, [plugins, searchQuery, filter, sourceFilter, installedPlugins]);

  const handleInstall = async () => {
    if (!pendingInstall) return;
    const { marketplaceName, marketplacePath, pluginName, pluginId } = pendingInstall;
    setPendingInstall(null);

    setLoadingPlugins((prev) => new Set([...prev, pluginId]));

    try {
      await installPlugin(marketplaceName, marketplacePath, pluginName, pluginId);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "安装失败，请稍后重试";
      setErrorToast(msg);
    } finally {
      setLoadingPlugins((prev) => {
        const next = new Set(prev);
        next.delete(pluginId);
        return next;
      });
    }
  };

  const handleUninstall = async (marketplaceName: string, marketplacePath: string, pluginId: string) => {
    setLoadingPlugins((prev) => new Set([...prev, pluginId]));

    try {
      await uninstallPlugin(marketplaceName, marketplacePath, pluginId);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "卸载失败，请稍后重试";
      setErrorToast(msg);
    } finally {
      setLoadingPlugins((prev) => {
        const next = new Set(prev);
        next.delete(pluginId);
        return next;
      });
    }
  };

  const handlePluginClick = (marketplaceName: string, marketplacePath: string, pluginName: string) => {
    window.location.href = `/plugins/${encodeURIComponent(marketplaceName)}/${encodeURIComponent(pluginName)}/${encodeURIComponent(marketplacePath)}`;
  };

  if (pluginsLoading) {
    return (
      <div className="plugins-page">
        <div className="plugins-page__loading">
          <div className="plugins-page__spinner" />
          <span>{t("page.loading")}</span>
        </div>
      </div>
    );
  }

  if (pluginsError) {
    return (
      <div className="plugins-page">
        <div className="plugins-page__error">{pluginsError}</div>
      </div>
    );
  }

  return (
    <div className="plugins-page">
      <header className="plugins-page__header">
        <button className="back-button" onClick={handleBack}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
          {t("page.back")}
        </button>
        <h1>{t("page.plugins")}</h1>
      </header>

      <div className="plugins-page__toolbar">
        <div className="plugins-page__filter-row">
          <div className="plugins-page__filter-group">
            <div className="plugins-page__filter-tabs">
              <button
                className={`plugins-page__filter-tab${filter === "all" ? " plugins-page__filter-tab--active" : ""}`}
                onClick={() => setFilter("all")}
              >
                全部
              </button>
              <button
                className={`plugins-page__filter-tab${filter === "installed" ? " plugins-page__filter-tab--active" : ""}`}
                onClick={() => setFilter("installed")}
              >
                已安装
              </button>
              <button
                className={`plugins-page__filter-tab${filter === "available" ? " plugins-page__filter-tab--active" : ""}`}
                onClick={() => setFilter("available")}
              >
                可安装
              </button>
            </div>

            <div className="plugins-page__filter-divider" />

            <div className="plugins-page__filter-tabs">
              <button
                className={`plugins-page__filter-tab${sourceFilter === "all" ? " plugins-page__filter-tab--active" : ""}`}
                onClick={() => setSourceFilter("all")}
              >
                全部来源
              </button>
              <button
                className={`plugins-page__filter-tab${sourceFilter === "official" ? " plugins-page__filter-tab--active" : ""}`}
                onClick={() => setSourceFilter("official")}
              >
                <span className="plugins-page__filter-tab-dot plugins-page__filter-tab-dot--official" />
                官方插件
              </button>
              <button
                className={`plugins-page__filter-tab${sourceFilter === "local" ? " plugins-page__filter-tab--active" : ""}`}
                onClick={() => setSourceFilter("local")}
              >
                <span className="plugins-page__filter-tab-dot plugins-page__filter-tab-dot--local" />
                本地插件
              </button>
            </div>
          </div>

          <div className="plugins-page__search">
            <svg className="plugins-page__search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <path d="M21 21l-4.35-4.35" />
          </svg>
          <input
            type="text"
            className="plugins-page__search-input"
            placeholder={t("page.searchPlugins")}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button className="plugins-page__search-clear" onClick={() => setSearchQuery("")}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>
      </div>

      <div className="plugins-page__content">
        {filteredPlugins.length === 0 ? (
          <div className="plugins-page__empty">
            <span className="plugins-page__empty-icon">
              {filter === "installed" ? "📦" : filter === "available" ? "🔍" : "🔍"}
            </span>
            <p>
              {filter === "installed"
                ? "暂无已安装的插件"
                : filter === "available"
                ? "没有找到可用的插件"
                : searchQuery
                ? "没有找到匹配的插件"
                : t("page.noPlugins")}
            </p>
            {sourceFilter !== "all" && (
              <button
                className="plugins-page__empty-clear"
                onClick={() => setSourceFilter("all")}
              >
                清除来源筛选
              </button>
            )}
          </div>
        ) : (
          <div className="plugins-page__grid">
            {filteredPlugins.map((plugin, index) => {
              const isInstalled = installedPlugins.has(plugin.id);
              const isLoading = loadingPlugins.has(plugin.id);
              return (
                <div
                  key={plugin.id}
                  className={`plugin-card${isLoading ? " plugin-card--loading" : ""}`}
                  style={{ animationDelay: `${index * 40}ms` }}
                  onClick={() => handlePluginClick(plugin.marketplaceName, plugin.marketplacePath, plugin.name)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === "Enter" && handlePluginClick(plugin.marketplaceName, plugin.marketplacePath, plugin.name)}
                >
                  {isLoading && (
                    <div className="plugin-card__loading-overlay">
                      <div className="plugin-card__loading-spinner" />
                    </div>
                  )}
                  <div className="plugin-card__body">
                    <div className="plugin-card__icon">
                      {plugin.marketplaceName === "openai-curated" ? (
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                          <circle cx="12" cy="12" r="10" fill="var(--accent)" opacity="0.2" />
                          <path
                            d="M12 6v6l4 2"
                            stroke="var(--accent)"
                            strokeWidth="2"
                            strokeLinecap="round"
                          />
                        </svg>
                      ) : (
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                          <rect x="3" y="3" width="18" height="18" rx="3" fill="var(--accent)" opacity="0.2" />
                          <path d="M9 12h6M12 9v6" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" />
                        </svg>
                      )}
                    </div>
                    <div className="plugin-card__info">
                      <div className="plugin-card__name">{plugin.summary.name}</div>
                      {plugin.summary.description && (
                        <div className="plugin-card__desc">{plugin.summary.description}</div>
                      )}
                    </div>
                  </div>
                  <div className="plugin-card__footer">
                    <div className="plugin-card__meta">
                      <span className="plugin-card__marketplace">{plugin.marketplaceName}</span>
                      {plugin.skills.length > 0 && (
                        <span className="plugin-card__skills">{plugin.skills.length} skills</span>
                      )}
                    </div>
                    <button
                      className={`plugin-card__action${isInstalled ? " plugin-card__action--installed" : ""}`}
                      disabled={isLoading}
                      onClick={() =>
                        isInstalled
                          ? handleUninstall(plugin.marketplaceName, plugin.marketplacePath, plugin.id)
                          : setPendingInstall({
                              marketplaceName: plugin.marketplaceName,
                              marketplacePath: plugin.marketplacePath,
                              pluginName: plugin.name,
                              pluginId: plugin.id,
                              pluginDisplayName: plugin.summary.name,
                            })
                      }
                    >
                      {isLoading ? t("page.processing") : isInstalled ? t("page.uninstall") : t("page.install")}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Install Confirmation Modal */}
      {pendingInstall && (
        <div className="modal-overlay" onClick={() => setPendingInstall(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal__header">
              <h3 className="modal__title">确认安装</h3>
            </div>
            <div className="modal__body">
              <p>确定要安装插件「{pendingInstall.pluginDisplayName}」吗？</p>
            </div>
            <div className="modal__footer">
              <button className="modal__btn modal__btn--secondary" onClick={() => setPendingInstall(null)}>
                取消
              </button>
              <button className="modal__btn modal__btn--primary" onClick={handleInstall}>
                确定安装
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Error Toast */}
      {errorToast && (
        <div className="toast toast--error" onClick={() => setErrorToast(null)}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 8v4M12 16h.01" />
          </svg>
          <span>{errorToast}</span>
          <button className="toast__close" onClick={() => setErrorToast(null)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}
