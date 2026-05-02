import { describe, expect, it } from "vitest";
import type { ThreadViewModel, UiEvent } from "@codex-app-server-webchat/shared";
import { createSessionStore } from "./session-store";

const baseThread: ThreadViewModel = {
  threadId: "thread-1",
  timeline: [
    {
      turnId: "turn-1",
      status: "completed",
      userText: "Start",
      assistantText: "Ready",
      activityCards: [],
      pendingRequestIds: [],
      lastError: null,
    },
  ],
  runtime: {
    connection: "connected",
    turnState: "idle",
    pendingRequests: [],
    lastError: null,
    lastEventAt: null,
  },
  draftInput: null,
  retryableInput: null,
};

describe("session store", () => {
  it("hydrates a thread index into sidebar state", () => {
    const store = createSessionStore();
    store.getState().hydrateThreadIndex([
      {
        threadId: "thread-1",
        title: null,
        preview: "Start",
        updatedAt: 1,
      },
    ]);

    expect(store.getState().threadIndex).toEqual([
      {
        threadId: "thread-1",
        title: null,
        preview: "Start",
        updatedAt: 1,
      },
    ]);
  });

  it("loads a thread detail model", () => {
    const store = createSessionStore();
    store.getState().setThreadDetail(baseThread.threadId, baseThread);

    expect(store.getState().threadDetails["thread-1"]).toEqual(baseThread);
  });

  it("applies assistant_text_delta to the current timeline", () => {
    const store = createSessionStore();
    store.getState().setThreadDetail(baseThread.threadId, baseThread);

    const deltaEvent: UiEvent = {
      type: "assistant_text_delta",
      threadId: "thread-1",
      turnId: "turn-1",
      delta: "!",
    };

    store.getState().applyEvent(deltaEvent);

    expect(store.getState().threadDetails["thread-1"]?.timeline[0]?.assistantText).toBe("Ready!");
  });

  it("applies activity_card_upserted to the current timeline", () => {
    const store = createSessionStore();
    store.getState().setThreadDetail(baseThread.threadId, baseThread);

    const cardEvent: UiEvent = {
      type: "activity_card_upserted",
      threadId: "thread-1",
      turnId: "turn-1",
      card: {
        id: "card-1",
        kind: "plan",
        text: "Plan text",
      },
    };

    store.getState().applyEvent(cardEvent);

    expect(store.getState().threadDetails["thread-1"]?.timeline[0]?.activityCards).toEqual([cardEvent.card]);
  });

  it("stores pending approval requests in runtime state", () => {
    const store = createSessionStore();
    store.getState().setThreadDetail(baseThread.threadId, baseThread);

    store.getState().applyEvent({
      type: "server_request_pending",
      threadId: "thread-1",
      request: {
        requestId: "req-1",
        threadId: "thread-1",
        turnId: "turn-1",
        kind: "commandApproval",
        itemId: "cmd-1",
        command: "npm test",
        cwd: "/workspace",
        reason: "Needs approval",
        availableDecisions: ["accept", "decline"],
      },
    });

    expect(store.getState().threadDetails["thread-1"]?.runtime.turnState).toBe("waitingApproval");
    expect(store.getState().threadDetails["thread-1"]?.runtime.pendingRequests).toHaveLength(1);
  });

  it("clears pending requests when approval resolves", () => {
    const store = createSessionStore();
    store.getState().setThreadDetail(baseThread.threadId, {
      ...baseThread,
      runtime: {
        ...baseThread.runtime,
        turnState: "waitingApproval",
        pendingRequests: [
          {
            requestId: "req-1",
            threadId: "thread-1",
            turnId: "turn-1",
            kind: "commandApproval",
            itemId: "cmd-1",
            command: "npm test",
            cwd: "/workspace",
            reason: "Needs approval",
            availableDecisions: ["accept", "decline"],
          },
        ],
      },
      timeline: [
        {
          ...baseThread.timeline[0],
          pendingRequestIds: ["req-1"],
        },
      ],
    });

    store.getState().applyEvent({
      type: "server_request_resolved",
      threadId: "thread-1",
      requestId: "req-1",
    });

    expect(store.getState().threadDetails["thread-1"]?.runtime.pendingRequests).toEqual([]);
    expect(store.getState().threadDetails["thread-1"]?.runtime.turnState).toBe("running");
  });

  it("stores disconnected stream state", () => {
    const store = createSessionStore();
    store.getState().setThreadDetail(baseThread.threadId, baseThread);

    store.getState().applyEvent({
      type: "thread_stream_error",
      threadId: "thread-1",
      message: "Thread stream disconnected",
    });

    expect(store.getState().threadDetails["thread-1"]?.runtime.connection).toBe("disconnected");
    expect(store.getState().threadDetails["thread-1"]?.runtime.lastError).toMatchObject({
      source: "stream",
      message: "Thread stream disconnected",
    });
  });

  it("preserves retryable input for retry actions", () => {
    const store = createSessionStore();
    store.getState().setThreadDetail(baseThread.threadId, baseThread);

    store.getState().applyEvent({
      type: "turn_block_started",
      threadId: "thread-1",
      turnId: "turn-2",
      userText: "Retry this",
    });

    expect(store.getState().threadDetails["thread-1"]?.retryableInput).toBe("Retry this");
    expect(store.getState().threadDetails["thread-1"]?.runtime.turnState).toBe("running");
  });

  it("persists the auto permission mode", () => {
    window.localStorage.clear();
    const store = createSessionStore();

    store.getState().setSelectedPermissionMode("auto");

    expect(store.getState().selectedPermissionMode).toBe("auto");
    expect(JSON.parse(window.localStorage.getItem("codex-webchat-composer-settings") ?? "{}")).toMatchObject({
      selectedPermissionMode: "auto",
    });
  });

  it("migrates the previous approval policy setting", () => {
    window.localStorage.setItem(
      "codex-webchat-composer-settings",
      JSON.stringify({ selectedModelId: "gpt-5.4", selectedApprovalPolicy: "never" }),
    );
    const store = createSessionStore();

    expect(store.getState().selectedModelId).toBe("gpt-5.4");
    expect(store.getState().selectedPermissionMode).toBe("never");
  });
});
