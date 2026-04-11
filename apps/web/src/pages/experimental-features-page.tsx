import { useEffect, useState } from "react";
import { listExperimentalFeatures, setExperimentalFeatureEnablement } from "../lib/api";
import { ExperimentalFeatureCard } from "../components/experimental-feature-card";

interface ExperimentalFeature {
  name: string;
  displayName: string | null;
  description: string | null;
  stage: string;
  enabled: boolean;
  defaultEnabled: boolean;
}

export function ExperimentalFeaturesPage() {
  const [features, setFeatures] = useState<ExperimentalFeature[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    listExperimentalFeatures().then((response: any) => {
      setFeatures(response.data ?? []);
      setLoading(false);
    });
  }, []);

  const handleToggle = async (name: string, enabled: boolean) => {
    setSaving(true);
    const newEnablement = { [name]: enabled };
    await setExperimentalFeatureEnablement(newEnablement);
    setFeatures((prev) =>
      prev.map((f) => (f.name === name ? { ...f, enabled } : f))
    );
    setSaving(false);
  };

  if (loading) return <div>Loading experimental features...</div>;

  return (
    <div className="experimental-features-page">
      <h2>Experimental Features</h2>
      <p className="experimental-features-description">
        Manage experimental features for your codex app-server.
      </p>
      <div className="experimental-features-grid">
        {features.map((feature) => (
          <ExperimentalFeatureCard
            key={feature.name}
            {...feature}
            onToggle={handleToggle}
          />
        ))}
      </div>
      {saving && <div className="saving-indicator">Saving...</div>}
    </div>
  );
}
