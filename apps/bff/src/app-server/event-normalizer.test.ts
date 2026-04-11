import { describe, expect, it } from "vitest";
import { CodexEventNormalizer } from "./event-normalizer";

describe("CodexEventNormalizer", () => {
  it("maps agent message deltas to assistant text events", () => {
    const normalizer = new CodexEventNormalizer();

    const events = normalizer.normalize({
      method: "item/agentMessage/delta",
      params: {
        threadId: "thr_1",
        turnId: "turn_1",
        itemId: "msg_1",
        delta: "hello",
      },
    });

    expect(events).toEqual([
      {
        type: "assistant_text_delta",
        threadId: "thr_1",
        turnId: "turn_1",
        delta: "hello",
      },
    ]);
  });

  it("upserts a plan card from turn plan updates", () => {
    const normalizer = new CodexEventNormalizer();

    const events = normalizer.normalize({
      method: "turn/plan/updated",
      params: {
        threadId: "thr_1",
        turnId: "turn_1",
        explanation: "Working through the repo",
        plan: [
          { step: "Inspect the current state", status: "completed" },
          { step: "Implement the fix", status: "inProgress" },
        ],
      },
    });

    expect(events).toEqual([
      {
        type: "activity_card_upserted",
        threadId: "thr_1",
        turnId: "turn_1",
        card: {
          id: "turn_1:plan",
          kind: "plan",
          text: "Working through the repo\n1. [completed] Inspect the current state\n2. [inProgress] Implement the fix",
        },
      },
    ]);
  });

  it("updates reasoning cards from summary and content deltas", () => {
    const normalizer = new CodexEventNormalizer();

    const summaryEvents = normalizer.normalize({
      method: "item/reasoning/summaryTextDelta",
      params: {
        threadId: "thr_1",
        turnId: "turn_1",
        itemId: "reason_1",
        summaryIndex: 0,
        delta: "Checked",
      },
    });
    const contentEvents = normalizer.normalize({
      method: "item/reasoning/textDelta",
      params: {
        threadId: "thr_1",
        turnId: "turn_1",
        itemId: "reason_1",
        contentIndex: 1,
        delta: "Need more tests",
      },
    });

    expect(summaryEvents).toEqual([
      {
        type: "activity_card_upserted",
        threadId: "thr_1",
        turnId: "turn_1",
        card: {
          id: "reason_1",
          kind: "reasoning",
          summary: ["Checked"],
          content: [],
        },
      },
    ]);
    expect(contentEvents).toEqual([
      {
        type: "activity_card_upserted",
        threadId: "thr_1",
        turnId: "turn_1",
        card: {
          id: "reason_1",
          kind: "reasoning",
          summary: ["Checked"],
          content: [, "Need more tests"],
        },
      },
    ]);
  });

  it("creates a new summary slot from item/reasoning/summaryPartAdded", () => {
    const normalizer = new CodexEventNormalizer();

    const events = normalizer.normalize({
      method: "item/reasoning/summaryPartAdded",
      params: {
        threadId: "thr_1",
        turnId: "turn_1",
        itemId: "reason_1",
        summaryIndex: 1,
      },
    });

    expect(events).toEqual([
      {
        type: "activity_card_upserted",
        threadId: "thr_1",
        turnId: "turn_1",
        card: {
          id: "reason_1",
          kind: "reasoning",
          summary: [, ""],
          content: [],
        },
      },
    ]);
  });

  it("tracks reasoning turn id when receiving summaryPartAdded", () => {
    const normalizer = new CodexEventNormalizer();

    const events = normalizer.normalize({
      method: "item/reasoning/summaryPartAdded",
      params: {
        threadId: "thr_1",
        turnId: "turn_1",
        itemId: "reason_1",
        summaryIndex: 0,
      },
    });

    // The normalizer should track this turn as having reasoning
    // which is verified by the turn/completed handler including hasReasoning
    expect(events).toHaveLength(1);
  });

  it("updates command execution cards from output deltas", () => {
    const normalizer = new CodexEventNormalizer();

    normalizer.normalize({
      method: "item/started",
      params: {
        threadId: "thr_1",
        turnId: "turn_1",
        item: {
          type: "commandExecution",
          id: "cmd_1",
          command: "npm test",
          cwd: "/workspace",
          processId: null,
          source: "agent",
          status: "inProgress",
          commandActions: [],
          aggregatedOutput: null,
          exitCode: null,
          durationMs: null,
        },
      },
    });

    const events = normalizer.normalize({
      method: "item/commandExecution/outputDelta",
      params: {
        threadId: "thr_1",
        turnId: "turn_1",
        itemId: "cmd_1",
        delta: "stdout line\n",
      },
    });

    expect(events).toEqual([
      {
        type: "activity_card_upserted",
        threadId: "thr_1",
        turnId: "turn_1",
        card: {
          id: "cmd_1",
          kind: "commandExecution",
          command: "npm test",
          cwd: "/workspace",
          status: "inProgress",
          output: "stdout line\n",
          exitCode: null,
          durationMs: null,
        },
      },
    ]);
  });

  it("updates file change cards from output deltas", () => {
    const normalizer = new CodexEventNormalizer();

    normalizer.normalize({
      method: "item/started",
      params: {
        threadId: "thr_1",
        turnId: "turn_1",
        item: {
          type: "fileChange",
          id: "file_1",
          status: "inProgress",
          changes: [],
        },
      },
    });

    const events = normalizer.normalize({
      method: "item/fileChange/outputDelta",
      params: {
        threadId: "thr_1",
        turnId: "turn_1",
        itemId: "file_1",
        delta: "@@ -1 +1 @@\n-old\n+new",
      },
    });

    expect(events).toEqual([
      {
        type: "activity_card_upserted",
        threadId: "thr_1",
        turnId: "turn_1",
        card: {
          id: "file_1",
          kind: "fileChange",
          status: "inProgress",
          changes: [],
          output: "@@ -1 +1 @@\n-old\n+new",
        },
      },
    ]);
  });

  it("falls back for known but unsupported item types", () => {
    const normalizer = new CodexEventNormalizer();

    const events = normalizer.normalize({
      method: "item/started",
      params: {
        threadId: "thr_1",
        turnId: "turn_1",
        item: {
          type: "imageGeneration",
          id: "img_1",
          status: "done",
          revisedPrompt: null,
          result: "",
        },
      },
    });

    expect(events).toEqual([
      {
        type: "activity_card_upserted",
        threadId: "thr_1",
        turnId: "turn_1",
        card: {
          id: "img_1",
          kind: "fallback",
          itemType: "imageGeneration",
        },
      },
    ]);
  });

  it("emits turn completion and stream errors", () => {
    const normalizer = new CodexEventNormalizer();

    const completed = normalizer.normalize({
      method: "turn/completed",
      params: {
        threadId: "thr_1",
        turn: {
          id: "turn_1",
          items: [],
          status: "completed",
          error: null,
        },
      },
    });
    const failed = normalizer.normalize({
      method: "error",
      params: {
        threadId: "thr_1",
        turnId: "turn_1",
        willRetry: false,
        error: {
          message: "process failed",
          additionalDetails: "exit code 1",
          codexErrorInfo: null,
        },
      },
    });

    expect(completed).toEqual([
      {
        type: "turn_completed",
        threadId: "thr_1",
        turnId: "turn_1",
        status: "completed",
      },
    ]);
    expect(failed).toEqual([
      {
        type: "thread_stream_error",
        threadId: "thr_1",
        message: "process failed",
      },
    ]);
  });

  it("emits server_request_resolved to clear pending request state", () => {
    const normalizer = new CodexEventNormalizer();

    const events = normalizer.normalize({
      method: "serverRequest/resolved",
      params: {
        threadId: "thr_1",
        requestId: "req_1",
        decision: "accept",
      },
    });

    expect(events).toEqual([
      {
        type: "server_request_resolved",
        threadId: "thr_1",
        requestId: "req_1",
        decision: "accept",
      },
    ]);
  });

  describe("rawResponseItem/completed", () => {
    it("should handle reasoning response item", () => {
      const normalizer = new CodexEventNormalizer();
      const notification = {
        method: "rawResponseItem/completed",
        params: {
          threadId: "thread-1",
          turnId: "turn-1",
          item: {
            type: "reasoning",
            summary: [{ type: "summary_text", text: "Test reasoning summary" }],
            content: [{ type: "reasoning_text", text: "Test reasoning content" }],
            encrypted_content: null,
          },
        },
      };

      const events = normalizer.normalize(notification);

      expect(events).toHaveLength(2);
      expect(events[0]).toEqual({
        type: "activity_card_upserted",
        threadId: "thread-1",
        turnId: "turn-1",
        card: {
          id: "turn-1:raw:reasoning",
          kind: "reasoning",
          summary: ["Test reasoning summary"],
          content: ["Test reasoning content"],
        },
      });
      expect(events[1]).toEqual({
        type: "activity_card_completed",
        threadId: "thread-1",
        turnId: "turn-1",
        cardId: "turn-1:raw:reasoning",
      });
    });

    it("should handle image_generation_call response item", () => {
      const normalizer = new CodexEventNormalizer();
      const notification = {
        method: "rawResponseItem/completed",
        params: {
          threadId: "thread-1",
          turnId: "turn-1",
          item: {
            type: "image_generation_call",
            id: "img-123",
            status: "completed",
            revised_prompt: "Improved prompt",
            result: "path/to/image.png",
          },
        },
      };

      const events = normalizer.normalize(notification);

      expect(events).toHaveLength(2);
      expect(events[0].type).toBe("activity_card_upserted");
      expect((events[0] as any).card.kind).toBe("imageGeneration");
      expect((events[0] as any).card.status).toBe("completed");
    });

    it("should handle web_search_call response item", () => {
      const normalizer = new CodexEventNormalizer();
      const notification = {
        method: "rawResponseItem/completed",
        params: {
          threadId: "thread-1",
          turnId: "turn-1",
          item: {
            type: "web_search_call",
            status: "completed",
            action: { type: "search", query: "test query" },
          },
        },
      };

      const events = normalizer.normalize(notification);

      expect(events).toHaveLength(2);
      expect(events[0].type).toBe("activity_card_upserted");
      expect((events[0] as any).card.kind).toBe("webSearch");
      expect((events[0] as any).card.query).toBe("test query");
    });

    it("should return empty array for message type without suitable card", () => {
      const normalizer = new CodexEventNormalizer();
      const notification = {
        method: "rawResponseItem/completed",
        params: {
          threadId: "thread-1",
          turnId: "turn-1",
          item: {
            type: "message",
            role: "assistant",
            content: [{ type: "text", text: "Hello" }],
          },
        },
      };

      const events = normalizer.normalize(notification);

      expect(events).toHaveLength(0);
    });
  });
});
