import { useEffect, useState } from "react";
import { fetchAccountRateLimits } from "../lib/api";
import { RateLimitCard } from "../components/rate-limits-card";

interface RateLimitsResponse {
  rateLimits: Record<string, { limit: number; remaining: number; resetAt: string }>;
}

export function RateLimitsPage() {
  const [rateLimits, setRateLimits] = useState<RateLimitsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAccountRateLimits().then((data: any) => {
      setRateLimits(data);
      setLoading(false);
    });
  }, []);

  if (loading) return <div>Loading rate limits...</div>;

  if (!rateLimits?.rateLimits) {
    return <div>No rate limit data available</div>;
  }

  return (
    <div className="rate-limits-page">
      <h2>API Rate Limits</h2>
      <div className="rate-limits-grid">
        {Object.entries(rateLimits.rateLimits).map(([name, window]) => (
          <RateLimitCard key={name} name={name} window={window as any} />
        ))}
      </div>
    </div>
  );
}
