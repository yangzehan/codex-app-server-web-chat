import { EventEmitter } from "node:events";
import { describe, expect, it, vi } from "vitest";
import { handleThreadStream } from "./stream";

describe("handleThreadStream", () => {
  it("writes SSE events and cleans up on disconnect", async () => {
    const requestRaw = new EventEmitter() as EventEmitter & { once: EventEmitter["once"] };
    const write = vi.fn();
    const end = vi.fn();
    const setHeader = vi.fn();
    let listener: ((event: any) => void) | null = null;
    const unsubscribe = vi.fn();
    const router = {
      setForegroundThread: vi.fn(async () => undefined),
      subscribe: vi.fn((_threadId: string, next: (event: any) => void) => {
        listener = next;
        return unsubscribe;
      }),
    };

    await handleThreadStream(
      {
        params: { threadId: "thr_1" },
        headers: {},
        raw: requestRaw,
      } as any,
      {
        raw: { write, end, setHeader },
        hijack: vi.fn(),
      } as any,
      router,
    );

    if (listener) {
      listener({
        type: "assistant_text_delta",
        threadId: "thr_1",
        turnId: "turn_1",
        delta: "hello",
      });
    }
    requestRaw.emit("close");

    expect(router.setForegroundThread).toHaveBeenCalledWith("thr_1");
    expect(setHeader).toHaveBeenCalledWith("content-type", "text/event-stream; charset=utf-8");
    expect(write).toHaveBeenCalledWith(
      'data: {"type":"assistant_text_delta","threadId":"thr_1","turnId":"turn_1","delta":"hello"}\n\n',
    );
    expect(unsubscribe).toHaveBeenCalled();
    expect(end).toHaveBeenCalled();
  });
});
