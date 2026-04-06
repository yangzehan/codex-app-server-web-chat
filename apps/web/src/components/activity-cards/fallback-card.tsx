export function FallbackCard({ itemType }: { itemType: string }) {
  return <p className="activity-card__muted">Unsupported activity: {itemType}</p>;
}
