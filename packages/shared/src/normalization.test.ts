import { applyLiveUiEvent, projectThreadHistory } from "./normalization";
import { describe, expect, it } from "vitest";

describe("projectThreadHistory", () => {
  it("projects a persisted user message and assistant message into a turn block", () => {
    const result = projectThreadHistory({
      id: "thr_1",
      turns: [
        {
          id: "turn_1",
          status: "completed",
          error: null,
          items: [
            { type: "userMessage", id: "u1", content: [{ type: "text", text: "hi" }] },
            { type: "agentMessage", id: "a1", text: "hello", phase: null, memoryCitation: null },
          ],
        },
      ],
    } as any);

    expect(result.timeline).toHaveLength(1);
    expect(result.timeline[0].userText).toBe("hi");
    expect(result.timeline[0].assistantText).toBe("hello");
  });

  it("falls back for unknown activity item types", () => {
    const result = projectThreadHistory({
      id: "thr_1",
      turns: [
        {
          id: "turn_1",
          status: "completed",
          error: null,
          items: [{ type: "imageGeneration", id: "img1", status: "done", revisedPrompt: null, result: "" }],
        },
      ],
    } as any);

    expect(result.timeline[0].activityCards[0].kind).toBe("fallback");
    expect(result.timeline[0].activityCards[0]).toMatchObject({
      id: "img1",
      kind: "fallback",
      itemType: "imageGeneration",
    });
  });

  it("projects a persisted plan item into a plan activity card", () => {
    const result = projectThreadHistory({
      id: "thr_1",
      turns: [
        {
          id: "turn_1",
          status: "completed",
          error: null,
          items: [{ type: "plan", id: "p1", text: "1. Do A\n2. Do B" }],
        },
      ],
    } as any);

    expect(result.timeline[0].activityCards).toEqual([
      { id: "p1", kind: "plan", text: "1. Do A\n2. Do B" },
    ]);
  });

  it("projects a persisted command execution item into a command activity card", () => {
    const result = projectThreadHistory({
      id: "thr_1",
      turns: [
        {
          id: "turn_1",
          status: "completed",
          error: null,
          items: [
            {
              type: "commandExecution",
              id: "cmd1",
              command: "ls -la",
              cwd: "/workspace",
              processId: "123",
              source: "agent",
              status: "completed",
              commandActions: [],
              aggregatedOutput: "file-a\nfile-b",
              exitCode: 0,
              durationMs: 11,
            },
          ],
        },
      ],
    } as any);

    expect(result.timeline[0].activityCards).toEqual([
      {
        id: "cmd1",
        kind: "commandExecution",
        command: "ls -la",
        cwd: "/workspace",
        status: "completed",
        output: "file-a\nfile-b",
        exitCode: 0,
        durationMs: 11,
      },
    ]);
  });

  it("projects a persisted reasoning item into a reasoning activity card", () => {
    const result = projectThreadHistory({
      id: "thr_1",
      turns: [
        {
          id: "turn_1",
          status: "completed",
          error: null,
          items: [
            {
              type: "reasoning",
              id: "reason1",
              summary: ["Checked schema", "Planned UI"],
              content: ["Need SSE", "Need store updates"],
            },
          ],
        },
      ],
    } as any);

    expect(result.timeline[0].activityCards).toEqual([
      {
        id: "reason1",
        kind: "reasoning",
        summary: ["Checked schema", "Planned UI"],
        content: ["Need SSE", "Need store updates"],
      },
    ]);
  });

  it("projects a persisted file change item into a file change activity card", () => {
    const result = projectThreadHistory({
      id: "thr_1",
      turns: [
        {
          id: "turn_1",
          status: "completed",
          error: null,
          items: [
            {
              type: "fileChange",
              id: "file1",
              status: "completed",
              changes: [{ path: "src/App.tsx", kind: "update", diff: "@@ -1 +1 @@\n-old\n+new" }],
            },
          ],
        },
      ],
    } as any);

    expect(result.timeline[0].activityCards).toEqual([
      {
        id: "file1",
        kind: "fileChange",
        status: "completed",
        changes: [{ path: "src/App.tsx", kind: "update", diff: "@@ -1 +1 @@\n-old\n+new" }],
      },
    ]);
  });

  it("adds an error activity card for failed turns", () => {
    const result = projectThreadHistory({
      id: "thr_1",
      turns: [
        {
          id: "turn_1",
          status: "failed",
          error: {
            message: "Command failed",
            additionalDetails: "exit code 1",
            codexErrorInfo: null,
          },
          items: [],
        },
      ],
    } as any);

    expect(result.timeline[0].activityCards).toEqual([
      {
        id: "turn_1:error",
        kind: "error",
        message: "Command failed",
        details: "exit code 1",
      },
    ]);
  });
});

describe("applyLiveUiEvent", () => {
  it("tracks pending approval requests in thread runtime and turn state", () => {
    const result = applyLiveUiEvent(
      {
        threadId: "thr_1",
        timeline: [
          {
            turnId: "turn_1",
            status: "inProgress",
            userText: "run it",
            assistantText: "",
            activityCards: [],
          },
        ],
      } as any,
      {
        type: "server_request_pending",
        threadId: "thr_1",
        request: {
          requestId: "req_1",
          threadId: "thr_1",
          turnId: "turn_1",
          kind: "commandApproval",
          itemId: "cmd_1",
          command: "npm test",
          cwd: "/workspace",
          reason: "Needs approval",
          availableDecisions: ["accept", "decline"],
        },
      } as any,
    );

    expect(result.runtime.turnState).toBe("waitingApproval");
    expect(result.runtime.pendingRequests).toHaveLength(1);
    expect(result.runtime.pendingRequests[0]).toMatchObject({
      requestId: "req_1",
      kind: "commandApproval",
    });
    expect(result.timeline[0].pendingRequestIds).toEqual(["req_1"]);
  });

  it("clears pending approval requests when resolved", () => {
    const result = applyLiveUiEvent(
      {
        threadId: "thr_1",
        timeline: [
          {
            turnId: "turn_1",
            status: "inProgress",
            userText: "run it",
            assistantText: "",
            activityCards: [],
            pendingRequestIds: ["req_1"],
          },
        ],
        runtime: {
          connection: "connected",
          turnState: "waitingApproval",
          pendingRequests: [
            {
              requestId: "req_1",
              threadId: "thr_1",
              turnId: "turn_1",
              kind: "commandApproval",
              itemId: "cmd_1",
              command: "npm test",
              cwd: "/workspace",
              reason: "Needs approval",
              availableDecisions: ["accept", "decline"],
            },
          ],
          lastError: null,
          lastEventAt: null,
        },
      } as any,
      {
        type: "server_request_resolved",
        threadId: "thr_1",
        requestId: "req_1",
      } as any,
    );

    expect(result.runtime.turnState).toBe("running");
    expect(result.runtime.pendingRequests).toEqual([]);
    expect(result.timeline[0].pendingRequestIds).toEqual([]);
  });

  it("records declined approval feedback as an activity card and clears the pending request", () => {
    const result = applyLiveUiEvent(
      {
        threadId: "thr_1",
        timeline: [
          {
            turnId: "turn_1",
            status: "inProgress",
            userText: "run it",
            assistantText: "",
            activityCards: [],
            pendingRequestIds: ["req_1"],
          },
        ],
        runtime: {
          connection: "connected",
          turnState: "waitingApproval",
          pendingRequests: [
            {
              requestId: "req_1",
              threadId: "thr_1",
              turnId: "turn_1",
              kind: "commandApproval",
              itemId: "cmd_1",
              command: "npm test",
              cwd: "/workspace",
              reason: "Needs approval",
              availableDecisions: ["accept", "decline"],
            },
          ],
          lastError: null,
          lastEventAt: null,
        },
      } as any,
      {
        type: "approval_decision_recorded",
        threadId: "thr_1",
        request: {
          requestId: "req_1",
          threadId: "thr_1",
          turnId: "turn_1",
          kind: "commandApproval",
          itemId: "cmd_1",
          command: "npm test",
          cwd: "/workspace",
          reason: "Needs approval",
          availableDecisions: ["accept", "decline"],
        },
        decision: "decline",
        input: "Use npm run test:unit instead.",
        resolvedAt: 123,
      } as any,
    );

    expect(result.runtime.pendingRequests).toEqual([]);
    expect(result.runtime.turnState).toBe("running");
    expect(result.timeline[0].pendingRequestIds).toEqual([]);
    expect(result.timeline[0].activityCards).toEqual([
      {
        id: "approval:req_1",
        kind: "approvalDecision",
        decision: "decline",
        requestKind: "commandApproval",
        summary: "npm test",
        input: "Use npm run test:unit instead.",
        resolvedAt: 123,
      },
    ]);
  });

  it("stores thread stream errors in runtime state", () => {
    const result = applyLiveUiEvent(
      {
        threadId: "thr_1",
        timeline: [],
      } as any,
      {
        type: "thread_stream_error",
        threadId: "thr_1",
        message: "Thread stream disconnected",
      },
    );

    expect(result.runtime.connection).toBe("disconnected");
    expect(result.runtime.lastError).toMatchObject({
      source: "stream",
      message: "Thread stream disconnected",
    });
  });

  it("records retryable input when a turn block starts", () => {
    const result = applyLiveUiEvent(
      {
        threadId: "thr_1",
        timeline: [],
      } as any,
      {
        type: "turn_block_started",
        threadId: "thr_1",
        turnId: "turn_1",
        userText: "retry me",
      },
    );

    expect(result.retryableInput).toBe("retry me");
    expect(result.runtime.turnState).toBe("running");
  });
});
