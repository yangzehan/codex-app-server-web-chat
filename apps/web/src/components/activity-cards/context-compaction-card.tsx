export function ContextCompactionCard() {
  return (
    <div className="activity-card__stack activity-card__context-compaction">
      <div className="context-compaction__header">
        <span className="context-compaction__icon">📄</span>
        <span className="context-compaction__label">Context Compaction</span>
      </div>
      <div className="context-compaction__message">
        Conversation context has been summarized to make room for new messages.
      </div>
    </div>
  );
}
