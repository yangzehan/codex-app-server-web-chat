export function WebSearchCard({
  query,
  action,
}: {
  query: string;
  action: string | null;
}) {
  return (
    <div className="activity-card__stack activity-card__web-search">
      <div className="web-search__header">
        <span className="web-search__icon">🔍</span>
        <span className="web-search__label">Web Search</span>
      </div>
      <div className="web-search__query">"{query}"</div>
      {action && <div className="web-search__action">{action}</div>}
    </div>
  );
}
