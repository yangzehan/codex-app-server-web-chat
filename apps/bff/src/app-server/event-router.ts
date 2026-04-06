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
    const listeners = this.subscribers.get(event.threadId);
    if (!listeners) {
      return;
    }
    for (const listener of listeners) {
      listener(event);
    }
  }
}
