import { describe, expect, it } from "vitest";
import { applyLiveUiEvent } from "./normalization";
import type { ThreadViewModel } from "./view-model";

function createThread(): ThreadViewModel {
  return {
    threadId: "thr_1",
    timeline: [],
    runtime: {
      connection: "idle",
      turnState: "idle",
      pendingRequests: [],
      lastError: null,
      lastEventAt: null,
    },
    draftInput: null,
    retryableInput: null,
  };
}

describe("applyLiveUiEvent", () => {
  it("replaces the thread on hydration", () => {
    const next = applyLiveUiEvent(createThread(), {
      type: "thread_hydrated",
      threadId: "thr_1",
      thread: {
        threadId: "thr_1",
        timeline: [
          {
            turnId: "turn_1",
            status: "completed",
            userText: "hi",
            assistantText: "hello",
            activityCards: [],
            pendingRequestIds: [],
            lastError: null,
          },
        ],
        runtime: {
          connection: "idle",
          turnState: "idle",
          pendingRequests: [],
          lastError: null,
          lastEventAt: null,
        },
        draftInput: null,
        retryableInput: null,
      },
    });

    expect(next.timeline).toHaveLength(1);
    expect(next.timeline[0]?.assistantText).toBe("hello");
  });

  it("starts a new turn block and appends assistant deltas", () => {
    const started = applyLiveUiEvent(createThread(), {
      type: "turn_block_started",
      threadId: "thr_1",
      turnId: "turn_1",
      userText: "hi",
    });
    const updated = applyLiveUiEvent(started, {
      type: "assistant_text_delta",
      threadId: "thr_1",
      turnId: "turn_1",
      delta: "hello",
    });

    expect(updated.timeline).toEqual([
      {
        turnId: "turn_1",
        status: "inProgress",
        userText: "hi",
        assistantText: "hello",
        activityCards: [],
        pendingRequestIds: [],
        lastError: null,
      },
    ]);
  });

  it("reuses an existing turn block when the same turn starts again", () => {
    const locallyStarted = applyLiveUiEvent(createThread(), {
      type: "turn_block_started",
      threadId: "thr_1",
      turnId: "turn_1",
      userText: "hi",
    });
    const startedAgainFromStream = applyLiveUiEvent(locallyStarted, {
      type: "turn_block_started",
      threadId: "thr_1",
      turnId: "turn_1",
      userText: "",
    });

    expect(startedAgainFromStream.timeline).toEqual([
      {
        turnId: "turn_1",
        status: "inProgress",
        userText: "hi",
        assistantText: "",
        activityCards: [],
        pendingRequestIds: [],
        lastError: null,
      },
    ]);
  });

  it("upserts activity cards for the active turn", () => {
    const started = applyLiveUiEvent(createThread(), {
      type: "turn_block_started",
      threadId: "thr_1",
      turnId: "turn_1",
      userText: "hi",
    });
    const inserted = applyLiveUiEvent(started, {
      type: "activity_card_upserted",
      threadId: "thr_1",
      turnId: "turn_1",
      card: {
        id: "plan_1",
        kind: "plan",
        text: "1. Inspect\n2. Build",
      },
    });
    const updated = applyLiveUiEvent(inserted, {
      type: "activity_card_upserted",
      threadId: "thr_1",
      turnId: "turn_1",
      card: {
        id: "plan_1",
        kind: "plan",
        text: "1. Inspect\n2. Build\n3. Verify",
      },
    });

    expect(updated.timeline[0]?.activityCards).toEqual([
      {
        id: "plan_1",
        kind: "plan",
        text: "1. Inspect\n2. Build\n3. Verify",
      },
    ]);
  });

  it("marks a turn as completed and ignores activity completion events", () => {
    const started = applyLiveUiEvent(createThread(), {
      type: "turn_block_started",
      threadId: "thr_1",
      turnId: "turn_1",
      userText: "hi",
    });
    const completedCard = applyLiveUiEvent(started, {
      type: "activity_card_completed",
      threadId: "thr_1",
      turnId: "turn_1",
      cardId: "plan_1",
    });
    const completedTurn = applyLiveUiEvent(completedCard, {
      type: "turn_completed",
      threadId: "thr_1",
      turnId: "turn_1",
      status: "completed",
    });

    expect(completedTurn.timeline[0]?.status).toBe("completed");
    expect(completedTurn.timeline[0]?.activityCards).toEqual([]);
  });
});
