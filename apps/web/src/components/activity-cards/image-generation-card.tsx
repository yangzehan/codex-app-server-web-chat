export function ImageGenerationCard({
  status,
  revisedPrompt,
  result,
  savedPath,
}: {
  status: string;
  revisedPrompt: string | null;
  result: string;
  savedPath: string | null;
}) {
  return (
    <div className="activity-card__stack activity-card__image-generation">
      <div className="image-generation__header">
        <span className="image-generation__icon">🎨</span>
        <span className="image-generation__label">Image Generation</span>
        <span className="image-generation__status">{status}</span>
      </div>
      <div className="image-generation__preview">
        <img src={result} alt="Generated image" className="image-generation__img" />
      </div>
      {revisedPrompt && (
        <div className="image-generation__prompt">
          <span className="image-generation__prompt-label">Prompt:</span> {revisedPrompt}
        </div>
      )}
    </div>
  );
}
