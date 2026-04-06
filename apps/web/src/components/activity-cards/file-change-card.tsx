export function FileChangeCard({
  output,
  changes,
}: {
  output?: string;
  changes: Array<{ path: string; diff: string }>;
}) {
  return (
    <div className="activity-card__stack">
      {changes.length > 0 ? (
        changes.map((change) => (
          <div key={change.path}>
            <p>{change.path}</p>
            <pre className="activity-card__text">{change.diff}</pre>
          </div>
        ))
      ) : output ? (
        <pre className="activity-card__text">{output}</pre>
      ) : (
        <p className="activity-card__muted">Waiting for file change output…</p>
      )}
    </div>
  );
}
