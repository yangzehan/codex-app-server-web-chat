interface RateLimitWindow {
  limit: number;
  remaining: number;
  resetAt: string;
}

interface RateLimitCardProps {
  name: string;
  window: RateLimitWindow;
}

export function RateLimitCard({ name, window }: RateLimitCardProps) {
  const percentage = Math.round((window.remaining / window.limit) * 100);

  return (
    <div className="rate-limit-card">
      <div className="rate-limit-header">
        <span className="rate-limit-name">{name}</span>
        <span className="rate-limit-percentage">{percentage}%</span>
      </div>
      <div className="rate-limit-bar">
        <div
          className="rate-limit-fill"
          style={{ width: `${percentage}%` }}
        />
      </div>
      <div className="rate-limit-details">
        {window.remaining} / {window.limit} remaining
      </div>
    </div>
  );
}
