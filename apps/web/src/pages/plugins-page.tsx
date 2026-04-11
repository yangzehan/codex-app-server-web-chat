import { useEffect, useState } from "react";
import { listPlugins, installPlugin, uninstallPlugin } from "../lib/api";
import { PluginCard } from "../components/plugin-card";

interface Plugin {
  marketplaceName: string;
  marketplacePath: string;
  summary: { name: string; description: string | null };
  skills: Array<{ name: string }>;
}

export function PluginsPage() {
  const [plugins, setPlugins] = useState<Plugin[]>([]);
  const [loading, setLoading] = useState(true);
  const [installed, setInstalled] = useState<Set<string>>(new Set());

  useEffect(() => {
    listPlugins().then((response: any) => {
      setPlugins(response.data ?? []);
      setInstalled(new Set(response.data?.filter((p: Plugin) => p.isInstalled).map((p: Plugin) => p.marketplacePath) ?? []));
      setLoading(false);
    });
  }, []);

  const handleInstall = async (marketplaceName: string, marketplacePath: string) => {
    await installPlugin(marketplaceName, marketplacePath);
    setInstalled((prev) => new Set([...prev, marketplacePath]));
  };

  const handleUninstall = async (marketplaceName: string, marketplacePath: string) => {
    await uninstallPlugin(marketplaceName, marketplacePath);
    setInstalled((prev) => {
      const next = new Set(prev);
      next.delete(marketplacePath);
      return next;
    });
  };

  if (loading) return <div>Loading plugins...</div>;

  return (
    <div className="plugins-page">
      <h2>Plugins</h2>
      <div className="plugins-grid">
        {plugins.map((plugin) => (
          <PluginCard
            key={plugin.marketplacePath}
            name={plugin.summary.name}
            description={plugin.summary.description}
            marketplaceName={plugin.marketplaceName}
            marketplacePath={plugin.marketplacePath}
            skillsCount={plugin.skills.length}
            isInstalled={installed.has(plugin.marketplacePath)}
            onInstall={() => handleInstall(plugin.marketplaceName, plugin.marketplacePath)}
            onUninstall={() => handleUninstall(plugin.marketplaceName, plugin.marketplacePath)}
          />
        ))}
      </div>
    </div>
  );
}
