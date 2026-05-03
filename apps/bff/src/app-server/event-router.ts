import type { UiEvent } from "@codex-app-server-webchat/shared";

type NotificationEnvelope = {
  method: string;
  params: unknown;
};

type EventNormalizerLike = {
  normalize(notification: NotificationEnvelope): UiEvent[];
};

type ThreadEventRouterOptions = {
  normalizer: EventNormalizerLike;
  unsubscribeThread?: (threadId: string) => Promise<void>;
};

type ThreadListener = (event: UiEvent) => void;

export class ThreadEventRouter {
  private readonly subscribers = new Map<string, Set<ThreadListener>>();
  private readonly globalSubscribers = new Set<ThreadListener>();
  private foregroundThreadId: string | null = null;

  constructor(private readonly options: ThreadEventRouterOptions) {}

  subscribe(threadId: string, listener: ThreadListener): () => void {
    const listeners = this.subscribers.get(threadId) ?? new Set<ThreadListener>();
    listeners.add(listener);
    this.subscribers.set(threadId, listeners);

    return () => {
      const current = this.subscribers.get(threadId);
      if (!current) {
        return;
      }
      current.delete(listener);
      if (current.size === 0) {
        this.subscribers.delete(threadId);
      }
    };
  }

  subscribeGlobal(listener: ThreadListener): () => void {
    this.globalSubscribers.add(listener);
    return () => {
      this.globalSubscribers.delete(listener);
    };
  }

  async setForegroundThread(threadId: string): Promise<void> {
    if (this.foregroundThreadId && this.foregroundThreadId !== threadId) {
      await this.options.unsubscribeThread?.(this.foregroundThreadId);
    }
    this.foregroundThreadId = threadId;
  }

  route(notification: NotificationEnvelope): UiEvent[] {
    const events = this.options.normalizer.normalize(notification);

    for (const event of events) {
      this.publish(event);
    }

    return events;
  }

  publish(event: UiEvent): void {
    console.log("[event-router] publish called:", JSON.stringify(event));
    // Publish to thread-specific subscribers (if event has threadId)
    if ("threadId" in event && event.threadId) {
      const listeners = this.subscribers.get(event.threadId);
      if (listeners) {
        for (const listener of listeners) {
          listener(event);
        }
      }
    }

    // Publish to global subscribers (for events like account_login_completed)
    for (const listener of this.globalSubscribers) {
      listener(event);
    }
  }
}
