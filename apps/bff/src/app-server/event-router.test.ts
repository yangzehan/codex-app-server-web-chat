import { describe, expect, it, vi } from "vitest";
import type { UiEvent } from "@codex-app-server-webchat/shared";
import { ThreadEventRouter } from "./event-router";

describe("ThreadEventRouter", () => {
  it("unsubscribes the previous foreground thread on switch", async () => {
    const unsubscribeThread = vi.fn(async () => undefined);
    const router = new ThreadEventRouter({
      normalizer: { normalize: () => [] },
      unsubscribeThread,
    });

    await router.setForegroundThread("thr_1");
    await router.setForegroundThread("thr_2");

    expect(unsubscribeThread).toHaveBeenCalledWith("thr_1");
  });

  it("routes normalized events only to matching thread subscribers", () => {
    const events: UiEvent[] = [
      {
        type: "assistant_text_delta",
        threadId: "thr_1",
        turnId: "turn_1",
        delta: "hello",
      },
      {
        type: "assistant_text_delta",
        threadId: "thr_2",
        turnId: "turn_2",
        delta: "world",
      },
    ];
    const router = new ThreadEventRouter({
      normalizer: { normalize: () => events },
    });
    const seenA: UiEvent[] = [];
    const seenB: UiEvent[] = [];

    router.subscribe("thr_1", (event) => {
      seenA.push(event);
    });
    router.subscribe("thr_2", (event) => {
      seenB.push(event);
    });

    router.route({ method: "ignored", params: {} });

    expect(seenA).toEqual([events[0]]);
    expect(seenB).toEqual([events[1]]);
  });

  it("removes listeners cleanly on unsubscribe", () => {
    const event: UiEvent = {
      type: "assistant_text_delta",
      threadId: "thr_1",
      turnId: "turn_1",
      delta: "hello",
    };
    const router = new ThreadEventRouter({
      normalizer: { normalize: () => [event] },
    });
    const listener = vi.fn();
    const unsubscribe = router.subscribe("thr_1", listener);

    unsubscribe();
    router.route({ method: "ignored", params: {} });

    expect(listener).not.toHaveBeenCalled();
  });

  it("publishes direct ui events to matching subscribers", () => {
    const router = new ThreadEventRouter({
      normalizer: { normalize: () => [] },
    });
    const listener = vi.fn();

    router.subscribe("thr_1", listener);
    router.publish({
      type: "thread_stream_error",
      threadId: "thr_1",
      message: "boom",
    });

    expect(listener).toHaveBeenCalledWith({
      type: "thread_stream_error",
      threadId: "thr_1",
      message: "boom",
    });
  });
});
