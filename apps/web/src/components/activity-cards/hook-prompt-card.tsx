export function HookPromptCard({ fragments }: { fragments: string[] }) {
  return (
    <div className="activity-card__stack activity-card__hook-prompt">
      <div className="hook-prompt__header">
        <span className="hook-prompt__icon">📎</span>
        <span className="hook-prompt__label">System Prompt</span>
      </div>
      {fragments.map((fragment, i) => (
        <div key={i} className="hook-prompt__fragment">
          {fragment}
        </div>
      ))}
    </div>
  );
}
