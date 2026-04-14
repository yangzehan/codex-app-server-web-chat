export function ImageViewCard({ path }: { path: string }) {
  const filename = path.split("/").pop() ?? path;

  return (
    <div className="activity-card__stack activity-card__image-view">
      <div className="image-view__header">
        <span className="image-view__icon">🖼️</span>
        <span className="image-view__label">Image View</span>
      </div>
      <div className="image-view__preview">
        <img src={`file://${path}`} alt={filename} className="image-view__img" />
      </div>
      <div className="image-view__filename">{filename}</div>
    </div>
  );
}
