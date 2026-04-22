interface RateLimitCardProps {
  usedPercent: number;
  windowDurationMins: number | null;
  resetsAt: number | null;
}

export function RateLimitCard({ usedPercent, windowDurationMins, resetsAt }: RateLimitCardProps) {
  const getProgressColor = (percent: number) => {
    if (percent < 50) return "green";
    if (percent < 80) return "yellow";
    return "red";
  };

  const formatResetsAt = (timestamp: number | null) => {
    if (!timestamp) return null;
    return new Date(timestamp * 1000).toLocaleTimeString();
  };

  return (
    <div className="rate-limit-card">
      <h3>API 速率限制</h3>
      <div className="rate-limit-card__progress">
        <div
          className={`rate-limit-card__bar rate-limit-card__bar--${getProgressColor(usedPercent)}`}
          style={{ width: `${Math.min(usedPercent, 100)}%` }}
        />
      </div>
      <div className="rate-limit-card__info">
        <span>已使用 {usedPercent}%</span>
        {windowDurationMins && <span>窗口: {windowDurationMins} 分钟</span>}
        {resetsAt && <span>重置时间: {formatResetsAt(resetsAt)}</span>}
      </div>
    </div>
  );
}