import type { ThreadRuntimeState } from "@codex-app-server-webchat/shared";

type RuntimeBannerProps = {
  runtime: ThreadRuntimeState;
  canRetry: boolean;
  onReconnect(): void;
  onRetry(): void;
};

type RuntimeBannerState =
  | {
      label: string;
      tone: "running" | "waiting" | "failed" | "disconnected";
      action: null | { label: string; onClick(): void };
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
      label: runtime.connection === "reconnecting" ? "Disconnected" : "Disconnected",
      tone: "disconnected",
      action: { label: runtime.connection === "reconnecting" ? "Reconnecting…" : "Reconnect", onClick: onReconnect },
    };
  }

  if (runtime.turnState === "waitingApproval") {
    return {
      label: "Waiting for approval",
      tone: "waiting",
      action: null,
    };
  }

  if (runtime.turnState === "failed") {
    return {
      label: "Failed",
      tone: "failed",
      action: canRetry ? { label: "Retry last input", onClick: onRetry } : null,
    };
  }

  if (runtime.turnState === "running") {
    return {
      label: "Running",
      tone: "running",
      action: null,
    };
  }

  return null;
}

export function RuntimeBanner({ runtime, canRetry, onReconnect, onRetry }: RuntimeBannerProps) {
  const banner = resolveBannerState(runtime, canRetry, onReconnect, onRetry);

  if (banner === null) {
    return null;
  }

  return (
    <section className="runtime-banner" data-tone={banner.tone} aria-live="polite">
      <div className="runtime-banner__content">
        <p className="runtime-banner__label">{banner.label}</p>
        {runtime.lastError?.message ? <p className="runtime-banner__detail">{runtime.lastError.message}</p> : null}
      </div>
      {banner.action ? (
        <button className="runtime-banner__action" type="button" onClick={banner.action.onClick}>
          {banner.action.label}
        </button>
      ) : null}
    </section>
  );
}
