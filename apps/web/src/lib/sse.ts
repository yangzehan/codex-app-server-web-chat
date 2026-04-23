import type { UiEvent } from "@codex-app-server-webchat/shared";

const API_BASE = "/api";

export type ThreadStreamSubscription = {
  close(): void;
};

export function subscribeThreadStream(
  threadId: string,
  onEvent: (event: UiEvent) => void,
  onError?: (message: string) => void,
): ThreadStreamSubscription {
  const source = new EventSource(`${API_BASE}/threads/${encodeURIComponent(threadId)}/stream`);

  source.addEventListener("message", (event) => {
    try {
      onEvent(JSON.parse(event.data) as UiEvent);
    } catch {
      onError?.("Failed to parse thread stream event");
    }
  });

  source.addEventListener("error", () => {
    onError?.("Thread stream disconnected");
  });

  return {
    close() {
      source.close();
    },
  };
}

export function subscribeGlobalStream(
  onEvent: (event: UiEvent) => void,
  onError?: (message: string) => void,
): ThreadStreamSubscription {
  const source = new EventSource(`${API_BASE}/global/stream`);

  source.addEventListener("message", (event) => {
    try {
      onEvent(JSON.parse(event.data) as UiEvent);
    } catch {
      onError?.("Failed to parse global stream event");
    }
  });

  source.addEventListener("error", () => {
    onError?.("Global stream disconnected");
  });

  return {
    close() {
      source.close();
    },
  };
}
