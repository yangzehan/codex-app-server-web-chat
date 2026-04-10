import { useState } from "react";
import {
  externalAgentConfigDetect,
  externalAgentConfigImport,
  gitDiffToRemote,
} from "../lib/api";

interface DetectedConfig {
  itemType: string;
  description: string;
  cwd: string | null;
}

export function ExternalAgentConfigPage() {
  const [loading, setLoading] = useState(false);
  const [detectedConfigs, setDetectedConfigs] = useState<DetectedConfig[]>([]);
  const [gitDiffResult, setGitDiffResult] = useState<string>("");
  const [selectedConfigs, setSelectedConfigs] = useState<Set<number>>(new Set());

  const handleDetect = async () => {
    setLoading(true);
    try {
      const result = await externalAgentConfigDetect({
        includeHome: true,
      }) as any;
      if (result?.items) {
        setDetectedConfigs(result.items);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleImport = async () => {
    if (selectedConfigs.size === 0) return;
    setLoading(true);
    try {
      const itemsToImport = detectedConfigs
        .filter((_, idx) => selectedConfigs.has(idx))
        .map((config) => ({
          itemType: config.itemType,
          description: config.description,
          cwd: config.cwd,
        }));
      await externalAgentConfigImport({ migrationItems: itemsToImport });
      alert("Import successful!");
    } finally {
      setLoading(false);
    }
  };

  const handleGitDiff = async () => {
    setLoading(true);
    try {
      const result = await gitDiffToRemote({ cwd: "." }) as any;
      setGitDiffResult(result?.diff || "No changes");
    } finally {
      setLoading(false);
    }
  };

  const toggleConfig = (idx: number) => {
    setSelectedConfigs((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) {
        next.delete(idx);
      } else {
        next.add(idx);
      }
      return next;
    });
  };

  return (
    <div className="external-agent-config-page">
      <h2>External Agent Configuration</h2>

      <div className="actions">
        <button onClick={handleDetect} disabled={loading}>
          Detect Configurations
        </button>
        <button onClick={handleGitDiff} disabled={loading}>
          Git Diff to Remote
        </button>
        <button
          onClick={handleImport}
          disabled={loading || selectedConfigs.size === 0}
        >
          Import Selected ({selectedConfigs.size})
        </button>
      </div>

      {detectedConfigs.length > 0 && (
        <div className="detected-configs">
          <h3>Detected Configurations</h3>
          {detectedConfigs.map((config, idx) => (
            <div
              key={idx}
              className={`config-item ${selectedConfigs.has(idx) ? "selected" : ""}`}
              onClick={() => toggleConfig(idx)}
            >
              <input
                type="checkbox"
                checked={selectedConfigs.has(idx)}
                onChange={() => toggleConfig(idx)}
              />
              <span className="item-type">{config.itemType}</span>
              <span className="description">{config.description}</span>
              {config.cwd && <span className="cwd">{config.cwd}</span>}
            </div>
          ))}
        </div>
      )}

      {gitDiffResult && (
        <div className="git-diff">
          <h3>Git Diff to Remote</h3>
          <pre>{gitDiffResult}</pre>
        </div>
      )}
    </div>
  );
}
