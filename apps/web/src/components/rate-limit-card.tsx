interface RateLimitCardProps {
  label: string;
  limitId?: string | null;
  limitName?: string | null;
  planType?: string | null;
  usedPercent: number;
  resetsAt: number | null;
}

export function RateLimitCard({ label, limitId, limitName, planType, usedPercent, resetsAt }: RateLimitCardProps) {
  const getProgressColor = (percent: number) => {
    if (percent < 50) return "green";
    if (percent < 80) return "yellow";
    return "red";
  };

  const formatResetsAt = (timestamp: number | null) => {
    if (!timestamp) return null;
    return new Date(timestamp * 1000).toLocaleString();
  };

  const formatRemainingTime = (timestamp: number | null) => {
    if (!timestamp) return null;
    const now = Date.now();
    const resetTime = timestamp * 1000;
    if (resetTime <= now) return "已重置";

    const diffMs = resetTime - now;
    const diffMins = Math.floor(diffMs / 60000);
    const hours = Math.floor(diffMins / 60);
    const mins = diffMins % 60;

    if (hours > 0) {
      return `剩余 ${hours}h ${mins}m`;
    }
    return `剩余 ${mins}m`;
  };

  return (
    <div className="rate-limit-card">
      <h3>{label}</h3>
      <div className="rate-limit-card__meta">
        {limitId && <span>ID: {limitId}</span>}
        {limitName && <span>名称: {limitName}</span>}
        {planType && <span>计划: {planType}</span>}
      </div>
      <div className="rate-limit-card__progress">
        <div
          className={`rate-limit-card__bar rate-limit-card__bar--${getProgressColor(usedPercent)}`}
          style={{ width: `${Math.min(usedPercent, 100)}%` }}
        />
      </div>
      <div className="rate-limit-card__info">
        <span>已使用 {usedPercent}%</span>
        {resetsAt && <span>{formatRemainingTime(resetsAt)}</span>}
        {resetsAt && <span>重置于 {formatResetsAt(resetsAt)}</span>}
      </div>
    </div>
  );
}