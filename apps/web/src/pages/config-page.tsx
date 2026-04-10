import { useEffect, useState } from "react";
import { fetchConfig, fetchConfigRequirements } from "../lib/api";

export function ConfigPage() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [config, setConfig] = useState<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [requirements, setRequirements] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetchConfig(), fetchConfigRequirements()]).then(([configData, reqData]) => {
      setConfig(configData);
      setRequirements(reqData);
      setLoading(false);
    });
  }, []);

  if (loading) return <div>Loading config...</div>;

  return (
    <div className="config-page">
      <h2>Configuration</h2>
      <section className="config-section">
        <h3>Current Config</h3>
        <pre className="config-display">{JSON.stringify(config, null, 2)}</pre>
      </section>
      {requirements && (
        <section className="config-section">
          <h3>Config Requirements</h3>
          <pre className="config-display">{JSON.stringify(requirements, null, 2)}</pre>
        </section>
      )}
    </div>
  );
}
