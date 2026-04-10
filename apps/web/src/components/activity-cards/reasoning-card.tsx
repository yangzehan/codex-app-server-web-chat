export function ReasoningCard({ summary, content }: { summary: string[]; content: string[] }) {
  return (
    <div className="activity-card__stack activity-card__reasoning">
      {summary.length > 0 && <p>{summary.join("\n")}</p>}
      {content.length > 0 && <pre className="activity-card__text">{content.join("\n")}</pre>}
    </div>
  );
}
