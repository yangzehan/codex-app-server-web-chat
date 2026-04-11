interface PluginCardProps {
  name: string;
  description: string | null;
  marketplaceName: string;
  marketplacePath: string;
  skillsCount: number;
  onInstall?: () => void;
  onUninstall?: () => void;
  isInstalled?: boolean;
}

export function PluginCard({
  name,
  description,
  marketplaceName,
  marketplacePath,
  skillsCount,
  onInstall,
  onUninstall,
  isInstalled,
}: PluginCardProps) {
  return (
    <div className="plugin-card">
      <div className="plugin-header">
        <span className="plugin-name">{name}</span>
        <span className="plugin-marketplace">{marketplaceName}</span>
      </div>
      {description && <p className="plugin-description">{description}</p>}
      <div className="plugin-footer">
        <span className="plugin-skills">{skillsCount} skills</span>
        {isInstalled ? (
          <button onClick={onUninstall} className="plugin-btn plugin-btn--uninstall">
            Uninstall
          </button>
        ) : (
          <button onClick={onInstall} className="plugin-btn plugin-btn--install">
            Install
          </button>
        )}
      </div>
    </div>
  );
}
