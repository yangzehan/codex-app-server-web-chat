import { type KeyboardEvent } from "react";

type ComposerProps = {
  value: string;
  disabled: boolean;
  onChange(value: string): void;
  onSubmit(): void;
};

export function Composer({ value, disabled, onChange, onSubmit }: ComposerProps) {
  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      onSubmit();
    }
  }

  return (
    <div className="composer">
      <textarea
        aria-label="Message input"
        className="composer__input"
        disabled={disabled}
        placeholder="Send a message to the active thread"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
      />
      <div className="composer__footer">
        <p className="composer__hint">Enter to send. Shift + Enter for a new line.</p>
        <button className="composer__submit" type="button" disabled={disabled || !value.trim()} onClick={onSubmit}>
          Send
        </button>
      </div>
    </div>
  );
}
