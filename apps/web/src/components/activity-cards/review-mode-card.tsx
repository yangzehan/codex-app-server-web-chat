export function ReviewModeCard({
  kind,
  review,
}: {
  kind: "enteredReviewMode" | "exitedReviewMode";
  review: string;
}) {
  const isEntered = kind === "enteredReviewMode";

  return (
    <div className={`activity-card__stack activity-card__review-mode activity-card__review-mode--${kind}`}>
      <div className="review-mode__header">
        <span className="review-mode__icon">{isEntered ? "⚠️" : "✅"}</span>
        <span className="review-mode__label">
          {isEntered ? "Entered Review Mode" : "Exited Review Mode"}
        </span>
      </div>
      {review && <div className="review-mode__review">{review}</div>}
    </div>
  );
}
