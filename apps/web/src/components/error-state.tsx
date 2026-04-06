export function ErrorState({ message, onDismiss }: { message: string; onDismiss(): void }) {
  return (
    <div className="error-state" role="alert">
      <p>{message}</p>
      <button type="button" onClick={onDismiss}>
        Dismiss
      </button>
    </div>
  );
}
