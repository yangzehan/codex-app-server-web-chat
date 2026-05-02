import type { PendingServerRequest } from "@codex-app-server-webchat/shared";

type ApprovalSheetProps = {
  request: PendingServerRequest | null;
  isSubmitting: boolean;
  onRespond(decision: "accept" | "decline"): void;
};

export function ApprovalSheet({ request, isSubmitting, onRespond }: ApprovalSheetProps) {
  if (request === null) {
    return null;
  }

  return (
    <aside className="approval-sheet" aria-label="Approval request">
      <header className="approval-sheet__header">
        <p className="approval-sheet__eyebrow">Runtime decision</p>
        <h3 className="approval-sheet__title">Waiting for approval</h3>
        {"reason" in request && request.reason ? <p className="approval-sheet__summary">{request.reason}</p> : null}
      </header>
      <div className="approval-sheet__body">
        {request.kind === "commandApproval" ? (
          <div className="approval-sheet__stack">
            <p className="approval-sheet__label">Command</p>
            <pre className="approval-sheet__code">{request.command}</pre>
            <p className="approval-sheet__label">Working directory</p>
            <p className="approval-sheet__value">{request.cwd}</p>
          </div>
        ) : request.kind === "fileChangeApproval" ? (
          <div className="approval-sheet__stack">
            <p className="approval-sheet__label">File changes</p>
            <ul className="approval-sheet__changes">
              {request.changesSummary.map((change) => (
                <li key={change.kind + ":" + change.path} className="approval-sheet__change">
                  <span>{change.path}</span>
                  <span className="approval-sheet__change-kind">{change.kind}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="approval-sheet__stack">
            <p className="approval-sheet__label">Request</p>
            <p className="approval-sheet__value">{request.kind === "mcpElicitation" ? request.message : "Permissions change"}</p>
          </div>
        )}
      </div>
      <footer className="approval-sheet__actions">
        <button
          className="approval-sheet__button approval-sheet__button--secondary"
          type="button"
          disabled={isSubmitting}
          onClick={() => onRespond("decline")}
        >
          Decline
        </button>
        <button
          className="approval-sheet__button approval-sheet__button--primary"
          type="button"
          disabled={isSubmitting}
          onClick={() => onRespond("accept")}
        >
          Accept
        </button>
      </footer>
    </aside>
  );
}
