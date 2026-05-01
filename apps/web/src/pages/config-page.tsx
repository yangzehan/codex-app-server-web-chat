import { useEffect, useState } from "react";
import Editor from "@monaco-editor/react";
import { getConfig, saveConfig, getConfigFile, saveConfigFile, validateConfig, type ConfigData } from "../lib/api";
import { useI18n } from "../i18n/i18n";

type Tab = "system" | "user" | "merged";

function configToToml(config: Record<string, unknown>, prefix: string = ""): string {
  const lines: string[] = [];
  const sortedKeys = Object.keys(config).sort();

  for (const key of sortedKeys) {
    const value = config[key];
    const fullKey = prefix ? `${prefix}.${key}` : key;

    if (value === null || value === undefined) {
      continue;
    }

    if (typeof value === "string") {
      lines.push(`${key} = "${value}"`);
    } else if (typeof value === "number" || typeof value === "boolean") {
      lines.push(`${key} = ${value}`);
    } else if (Array.isArray(value)) {
      if (value.length === 0) {
        lines.push(`${key} = []`);
      } else {
        const items = value.map((v) => {
          if (typeof v === "string") return `"${v}"`;
          return JSON.stringify(v);
        });
        lines.push(`${key} = [${items.join(", ")}]`);
      }
    } else if (typeof value === "object") {
      lines.push(`[${fullKey}]`);
      const nested = configToToml(value as Record<string, unknown>, fullKey);
      if (nested) lines.push(nested);
    }
  }

  return lines.join("\n");
}

export function ConfigPage() {
  const { t } = useI18n();
  const [config, setConfig] = useState<ConfigData | null>(null);
  const [systemContent, setSystemContent] = useState<string>("");
  const [userContent, setUserContent] = useState<string>("");
  const [activeTab, setActiveTab] = useState<Tab>("merged");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const fetchConfig = () => {
    setLoading(true);
    Promise.all([
      getConfig(),
      getConfigFile("system").catch(() => ({ content: "# No system config" })),
      getConfigFile("user").catch(() => ({ content: "# No user config" })),
    ])
      .then(([configData, systemData, userData]: [ConfigData, { content: string }, { content: string }]) => {
        setConfig(configData);
        setSystemContent(systemData.content);
        setUserContent(userData.content);
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  const handleBack = () => {
    window.location.href = "/";
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage(null);

    const content = activeTab === "system" ? systemContent : userContent;

    // Validate TOML first
    try {
      const validation = await validateConfig(content);
      if (!validation.valid) {
        setMessage({ type: "error", text: `TOML format error: ${validation.error}` });
        setSaving(false);
        return;
      }
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "Failed to validate config" });
      setSaving(false);
      return;
    }

    try {
      if (activeTab === "system") {
        await saveConfigFile("system", systemContent);
      } else if (activeTab === "user") {
        await saveConfigFile("user", userContent);
      }
      await saveConfig([], true);
      setMessage({ type: "success", text: "Config saved and hot-reloaded!" });
      fetchConfig();
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "Failed to save config" });
    } finally {
      setSaving(false);
    }
  };

  const handleEditorChange = (value: string | undefined) => {
    if (activeTab === "system") {
      setSystemContent(value || "");
    } else if (activeTab === "user") {
      setUserContent(value || "");
    }
  };

  const getCurrentContent = () => {
    if (activeTab === "system") return systemContent;
    if (activeTab === "user") return userContent;
    return config ? configToToml(config.config as Record<string, unknown>) : "";
  };

  const canEdit = activeTab !== "merged";

  if (loading) {
    return (
      <div className="config-page">
        <div className="config-page__loading">
          <div className="spinner"></div>
          <p>{t("page.loadingConfig")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="config-page">
      <div className="config-page__header">
        <button onClick={handleBack} className="back-button">
          {t("page.back")}
        </button>
        <h1>{t("page.config")}</h1>
        <button onClick={handleSave} className="save-button" disabled={saving || !canEdit}>
          {saving ? "Saving..." : "Save & Reload"}
        </button>
      </div>

      {message && (
        <div className={`config-page__message config-page__message--${message.type}`}>
          {message.text}
        </div>
      )}

      <div className="config-page__tabs">
        <button
          className={`config-page__tab ${activeTab === "system" ? "active" : ""}`}
          onClick={() => setActiveTab("system")}
        >
          System
        </button>
        <button
          className={`config-page__tab ${activeTab === "user" ? "active" : ""}`}
          onClick={() => setActiveTab("user")}
        >
          User
        </button>
        <button
          className={`config-page__tab ${activeTab === "merged" ? "active" : ""}`}
          onClick={() => setActiveTab("merged")}
        >
          Merged
        </button>
      </div>

      <div className="config-page__info">
        {activeTab === "system" && <p>Editing: /etc/codex/config.toml</p>}
        {activeTab === "user" && <p>Editing: ~/.codex/config.toml</p>}
        {activeTab === "merged" && <p>Read-only merged view</p>}
      </div>

      <div className="config-page__editor">
        <Editor
          height="calc(100vh - 220px)"
          defaultLanguage="toml"
          value={getCurrentContent()}
          onChange={handleEditorChange}
          options={{
            readOnly: activeTab === "merged",
            minimap: { enabled: false },
            fontSize: 13,
            lineNumbers: "on",
            scrollBeyondLastLine: false,
            wordWrap: "on",
            automaticLayout: true,
          }}
        />
      </div>
    </div>
  );
}
