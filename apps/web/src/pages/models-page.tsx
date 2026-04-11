import { useEffect, useState } from "react";
import { fetchModels } from "../lib/api";
import { ModelCard } from "../components/model-card";
import type { Model } from "@codex-app-server-webchat/shared";

interface ModelsResponse {
  data: Model[];
  nextCursor: string | null;
}

export function ModelsPage() {
  const [models, setModels] = useState<Model[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedModelId, setSelectedModelId] = useState<string | null>(null);

  useEffect(() => {
    fetchModels({ includeHidden: false })
      .then((response: ModelsResponse) => {
        setModels(response.data);
        const defaultModel = response.data.find((m) => m.isDefault);
        if (defaultModel) {
          setSelectedModelId(defaultModel.id);
        }
        setLoading(false);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load models");
        setLoading(false);
      });
  }, []);

  const handleSelectModel = (modelId: string) => {
    setSelectedModelId(modelId);
    // TODO: Integrate with settings/context to persist model selection
    console.log("Selected model:", modelId);
  };

  if (loading) return <div className="models-page-loading">Loading models...</div>;
  if (error) return <div className="models-page-error">{error}</div>;

  return (
    <div className="models-page">
      <div className="models-page-header">
        <h2>AI Models</h2>
        <p className="models-page-description">
          Select an AI model for new conversations. This setting can be changed at any time.
        </p>
      </div>
      <div className="models-grid">
        {models.map((model) => (
          <ModelCard
            key={model.id}
            model={model}
            isSelected={selectedModelId === model.id}
            onSelect={handleSelectModel}
          />
        ))}
      </div>
      {models.length === 0 && (
        <div className="models-page-empty">No models available</div>
      )}
    </div>
  );
}
