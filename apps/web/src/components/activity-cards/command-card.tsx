export function CommandCard({
  command,
  cwd,
  output,
  processId,
  interactiveMode,
}: {
  command: string;
  cwd: string;
  output: string;
  processId?: string | null;
  interactiveMode?: boolean;
}) {
  return (
    <div className="activity-card__stack">
      <p>
        {command}
        {interactiveMode && <span className="command-card__interactive"> [Interactive]</span>}
      </p>
      <p className="activity-card__muted">{cwd}</p>
      {output ? <pre className="activity-card__text">{output}</pre> : null}
    </div>
  );
}
