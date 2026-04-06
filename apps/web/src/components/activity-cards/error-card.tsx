export function ErrorCard({ message, details }: { message: string; details: string | null }) {
  return (
    <div className="activity-card__stack">
      <p>{message}</p>
      {details ? <pre className="activity-card__text">{details}</pre> : null}
    </div>
  );
}
