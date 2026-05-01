import type { ThreadRuntimeState } from "@codex-app-server-webchat/shared";
import { useI18n, type I18nKey } from "../i18n/i18n";

type RuntimeBannerProps = {
  runtime: ThreadRuntimeState;
  canRetry: boolean;
  onReconnect(): void;
  onRetry(): void;
};

type RuntimeBannerState =
  | {
      labelKey: I18nKey;
      tone: "running" | "waiting" | "failed" | "disconnected";
      action: null | { labelKey: I18nKey; onClick(): void };
    }
  | null;

function resolveBannerState(
  runtime: ThreadRuntimeState,
  canRetry: boolean,
  onReconnect: () => void,
  onRetry: () => void,
): RuntimeBannerState {
  if (runtime.connection === "disconnected" || runtime.connection === "reconnecting") {
    return {
      labelKey: runtime.connection === "reconnecting" ? "runtime.reconnecting" : "runtime.disconnected",
      tone: "disconnected",
      action: { labelKey: runtime.connection === "reconnecting" ? "runtime.reconnecting" : "runtime.reconnect", onClick: onReconnect },
    };
  }

  if (runtime.turnState === "waitingApproval") {
    return {
      labelKey: "runtime.waitingApproval",
      tone: "waiting",
      action: null,
    };
  }

  if (runtime.turnState === "failed") {
    return {
      labelKey: "runtime.failed",
      tone: "failed",
      action: canRetry ? { labelKey: "runtime.retryLastInput", onClick: onRetry } : null,
    };
  }

  if (runtime.turnState === "running") {
    return {
      labelKey: "runtime.running",
      tone: "running",
      action: null,
    };
  }

  return null;
}

export function RuntimeBanner({ runtime, canRetry, onReconnect, onRetry }: RuntimeBannerProps) {
  const { t } = useI18n();
  const banner = resolveBannerState(runtime, canRetry, onReconnect, onRetry);

  if (banner === null) {
    return null;
  }

  return (
    <section className="runtime-banner" data-tone={banner.tone} aria-live="polite">
      <div className="runtime-banner__content">
        <p className="runtime-banner__label">{t(banner.labelKey)}</p>
        {runtime.lastError?.message ? <p className="runtime-banner__detail">{runtime.lastError.message}</p> : null}
      </div>
      {banner.action ? (
        <button className="runtime-banner__action" type="button" onClick={banner.action.onClick}>
          {t(banner.action.labelKey)}
        </button>
      ) : null}
    </section>
  );
}
