export function CommandCard({
  command,
  cwd,
  output,
}: {
  command: string;
  cwd: string;
  output: string;
}) {
  return (
    <div className="activity-card__stack">
      <p>{command}</p>
      <p className="activity-card__muted">{cwd}</p>
      {output ? <pre className="activity-card__text">{output}</pre> : null}
    </div>
  );
}
