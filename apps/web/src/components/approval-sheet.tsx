import { useState } from "react";
import type { PendingServerRequest } from "@codex-app-server-webchat/shared";
import type { ServerRequestDecision } from "../lib/api";
import { generateRequestGroupId } from "../lib/api";
import { useI18n } from "../i18n/i18n";

type ApprovalSheetProps = {
  request: PendingServerRequest | null;
  isSubmitting: boolean;
  onRespond(decision: ServerRequestDecision, input?: string): void;
};

export function ApprovalSheet({ request, isSubmitting, onRespond }: ApprovalSheetProps) {
  const { t } = useI18n();
  const [declineInput, setDeclineInput] = useState("");
  const [showDeclineInput, setShowDeclineInput] = useState(false);

  if (request === null) {
    return null;
  }

  const groupId = generateRequestGroupId(request);

  const handleAccept = () => {
    onRespond("accept");
  };

  const handleAcceptForSession = () => {
    onRespond("acceptForSession");
  };

  const handleCancel = () => {
    onRespond("cancel");
  };

  const handleDecline = () => {
    if (showDeclineInput) {
      // 提交拒绝输入
      onRespond("decline", declineInput);
      setShowDeclineInput(false);
      setDeclineInput("");
    } else {
      // 显示输入框
      setShowDeclineInput(true);
    }
  };

  const handleCancelDeclineInput = () => {
    setShowDeclineInput(false);
    setDeclineInput("");
  };

  return (
    <aside className="approval-sheet" aria-label="Approval request">
      <header className="approval-sheet__header">
        <p className="approval-sheet__eyebrow">Runtime decision</p>
        <h3 className="approval-sheet__title">{t("approval.title")}</h3>
        {"reason" in request && request.reason ? <p className="approval-sheet__summary">{request.reason}</p> : null}
        <p className="approval-sheet__group-id">{t("approval.requestId")}: {groupId}</p>
      </header>
      
      <div className="approval-sheet__body">
        {request.kind === "commandApproval" ? (
          <div className="approval-sheet__stack">
            <p className="approval-sheet__label">{t("approval.command")}</p>
            <pre className="approval-sheet__code">{request.command}</pre>
            <p className="approval-sheet__label">{t("approval.workingDir")}</p>
            <p className="approval-sheet__value">{request.cwd}</p>
          </div>
        ) : request.kind === "fileChangeApproval" ? (
          <div className="approval-sheet__stack">
            <p className="approval-sheet__label">{t("approval.fileChanges")}</p>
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
            <p className="approval-sheet__label">{t("approval.request")}</p>
            <p className="approval-sheet__value">{request.kind === "mcpElicitation" ? request.message : t("approval.permissionsChange")}</p>
          </div>
        )}
      </div>
      
      {/* 拒绝并输入区域 */}
      {showDeclineInput && (
        <div className="approval-sheet__decline-input">
          <label htmlFor="decline-reason" className="approval-sheet__input-label">
            {t("approval.declineInputLabel")}
          </label>
          <textarea
            id="decline-reason"
            className="approval-sheet__input"
            value={declineInput}
            onChange={(e) => setDeclineInput(e.target.value)}
            placeholder={t("approval.declineInputPlaceholder")}
            rows={3}
          />
          <div className="approval-sheet__input-actions">
            <button
              className="approval-sheet__button approval-sheet__button--secondary"
              type="button"
              onClick={handleCancelDeclineInput}
            >
              {t("approval.cancel")}
            </button>
            <button
              className="approval-sheet__button approval-sheet__button--danger"
              type="button"
              disabled={isSubmitting}
              onClick={handleDecline}
            >
              {t("approval.confirmDecline")}
            </button>
          </div>
        </div>
      )}

      {/* 4个审批选项卡片 - 仅在没有显示拒绝输入时显示 */}
      {!showDeclineInput && (
        <div className="approval-sheet__options">
          <button
            className="approval-option approval-option--primary"
            type="button"
            disabled={isSubmitting}
            onClick={handleAccept}
          >
            <span className="approval-option__icon">✓</span>
            <span className="approval-option__text">
              <span className="approval-option__title">{t("approval.option1")}</span>
              <span className="approval-option__desc">{t("approval.option1Desc")}</span>
            </span>
          </button>

          <button
            className="approval-option approval-option--session"
            type="button"
            disabled={isSubmitting}
            onClick={handleAcceptForSession}
          >
            <span className="approval-option__icon">⟳</span>
            <span className="approval-option__text">
              <span className="approval-option__title">{t("approval.option2")}</span>
              <span className="approval-option__desc">{t("approval.option2Desc")}</span>
            </span>
          </button>

          <button
            className="approval-option approval-option--danger"
            type="button"
            disabled={isSubmitting}
            onClick={handleCancel}
          >
            <span className="approval-option__icon">⊘</span>
            <span className="approval-option__text">
              <span className="approval-option__title">{t("approval.option3")}</span>
              <span className="approval-option__desc">{t("approval.option3Desc")}</span>
            </span>
          </button>

          <button
            className="approval-option approval-option--secondary"
            type="button"
            disabled={isSubmitting}
            onClick={handleDecline}
          >
            <span className="approval-option__icon">↩</span>
            <span className="approval-option__text">
              <span className="approval-option__title">{t("approval.option4")}</span>
              <span className="approval-option__desc">{t("approval.option4Desc")}</span>
            </span>
          </button>
        </div>
      )}

      {!showDeclineInput && (
        <footer className="approval-sheet__footer">
          <p className="approval-sheet__hint">{t("approval.hint") || "选择任意选项以继续对话"}</p>
        </footer>
      )}
    </aside>
  );
}
