interface CreditsCardProps {
  hasCredits: boolean;
  unlimited: boolean;
  balance: string | null;
}

export function CreditsCard({ hasCredits, unlimited, balance }: CreditsCardProps) {
  return (
    <div className="credits-card">
      <h3>积分余额</h3>
      <div className="credits-card__content">
        <div className="credits-card__status">
          {unlimited ? (
            <span className="credits-card__badge credits-card__badge--unlimited">无限</span>
          ) : hasCredits ? (
            <span className="credits-card__badge credits-card__badge--active">有积分</span>
          ) : (
            <span className="credits-card__badge credits-card__badge--empty">无积分</span>
          )}
        </div>
        {!unlimited && balance && (
          <div className="credits-card__balance">
            余额: {balance}
          </div>
        )}
      </div>
    </div>
  );
}
