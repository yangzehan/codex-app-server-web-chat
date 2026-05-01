import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { ThreadRuntimeState } from "@codex-app-server-webchat/shared";
import { RuntimeBanner } from "./runtime-banner";
import { I18nProvider } from "../i18n/i18n";

function createRuntimeState(overrides: Partial<ThreadRuntimeState> = {}): ThreadRuntimeState {
  return {
    connection: "connected",
    turnState: "idle",
    pendingRequests: [],
    lastError: null,
    lastEventAt: null,
    ...overrides,
  };
}

function renderWithI18n(ui: React.ReactElement) {
  return render(<I18nProvider>{ui}</I18nProvider>);
}

describe("RuntimeBanner", () => {
  it("shows reconnect when the thread is disconnected", () => {
    window.localStorage.setItem("codex-webchat-locale", "en-US");
    renderWithI18n(
      <RuntimeBanner
        runtime={createRuntimeState({ connection: "disconnected" })}
        canRetry={false}
        onReconnect={vi.fn()}
        onRetry={vi.fn()}
      />,
    );

    expect(screen.getByText("Disconnected")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reconnect" })).toBeInTheDocument();
  });

  it("shows retry when the turn failed and input is retryable", () => {
    window.localStorage.setItem("codex-webchat-locale", "en-US");
    renderWithI18n(
      <RuntimeBanner
        runtime={createRuntimeState({ turnState: "failed" })}
        canRetry
        onReconnect={vi.fn()}
        onRetry={vi.fn()}
      />,
    );

    expect(screen.getByText("Failed")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry last input" })).toBeInTheDocument();
  });
});
