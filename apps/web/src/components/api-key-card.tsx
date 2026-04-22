import { useState } from "react";

interface ApiKeyCardProps {
  apiKey: string | null;
}

export function ApiKeyCard({ apiKey }: ApiKeyCardProps) {
  const [copied, setCopied] = useState(false);

  const maskedKey = apiKey
    ? `${apiKey.slice(0, 8)}...${apiKey.slice(-4)}`
    : null;

  const handleCopy = async () => {
    if (apiKey) {
      await navigator.clipboard.writeText(apiKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (!apiKey) return null;

  return (
    <div className="api-key-card">
      <h3>API Key</h3>
      <div className="api-key-card__content">
        <code className="api-key-card__key">{maskedKey}</code>
        <div className="api-key-card__actions">
          <button onClick={handleCopy} className="api-key-card__btn">
            {copied ? "已复制!" : "复制"}
          </button>
        </div>
      </div>
    </div>
  );
}
