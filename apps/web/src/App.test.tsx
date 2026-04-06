import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { useSessionStore } from "./store/session-store";

const apiMocks = vi.hoisted(() => ({
  fetchBootstrap: vi.fn(),
  fetchThreads: vi.fn(),
  createThread: vi.fn(),
  fetchThread: vi.fn(),
  startTurn: vi.fn(),
  respondToServerRequest: vi.fn(),
  subscribeThreadStream: vi.fn(),
}));

vi.mock("./lib/api", () => apiMocks);

describe("App", () => {
  beforeEach(() => {
    useSessionStore.setState({
      threadIndex: [],
      activeThreadId: null,
      threadDetails: {},
      composerText: "",
      lastError: null,
      isLoadingThreads: false,
      isLoadingThread: false,
      isSubmitting: false,
    });
    apiMocks.fetchBootstrap.mockResolvedValue({
      initialize: {
        userAgent: "codex",
        codexHome: "/tmp/codex",
        platformFamily: "unix",
        platformOs: "linux",
      },
      defaultModel: "gpt-5.4",
      capabilities: {
        transport: "stdio",
        approvalsMode: "auto-decline",
        streamProtocol: "sse",
      },
    });
    apiMocks.fetchThreads.mockResolvedValue([]);
    apiMocks.createThread.mockResolvedValue({
      threadId: "thr_new",
      title: "New thread",
      preview: "",
      updatedAt: 1,
    });
    apiMocks.fetchThread.mockResolvedValue({
      threadId: "thr_1",
      timeline: [
        {
          turnId: "turn_1",
          status: "completed",
          userText: "hello",
          assistantText: "world",
          activityCards: [
            {
              id: "plan_1",
              kind: "plan",
              text: "1. Inspect\n2. Build",
            },
          ],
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
    });
    apiMocks.startTurn.mockResolvedValue({ turnId: "turn_2", userText: "new prompt" });
    apiMocks.respondToServerRequest.mockResolvedValue(undefined);
    apiMocks.subscribeThreadStream.mockReturnValue({ close: vi.fn() });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("shows the empty state when no active thread exists", async () => {
    render(<App />);

    expect(await screen.findByText("Choose a thread")).toBeInTheDocument();
  });

  it("renders thread rows and loads thread detail on click", async () => {
    apiMocks.fetchThreads.mockResolvedValue([
      { threadId: "thr_1", title: "First", preview: "hello", updatedAt: 1 },
      { threadId: "thr_2", title: "Second", preview: "bye", updatedAt: 2 },
    ]);

    render(<App />);

    fireEvent.click(await screen.findByRole("button", { name: "First hello" }));

    await waitFor(() => {
      expect(apiMocks.fetchThread).toHaveBeenCalledWith("thr_1");
    });
  });

  it("renders user bubbles on the right and assistant activity under the reply", async () => {
    apiMocks.fetchThreads.mockResolvedValue([
      { threadId: "thr_1", title: "First", preview: "hello", updatedAt: 1 },
    ]);

    render(<App />);
    fireEvent.click(await screen.findByRole("button", { name: "First hello" }));

    expect(await screen.findByTestId("user-bubble")).toHaveTextContent("hello");
    expect(await screen.findByTestId("assistant-message")).toHaveTextContent("world");
    expect(screen.getByRole("button", { name: "Open thoughts" })).toBeInTheDocument();
  });

  it("keeps the composer aligned with the message column when the reasoning rail is open", async () => {
    apiMocks.fetchThreads.mockResolvedValue([
      { threadId: "thr_1", title: "First", preview: "hello", updatedAt: 1 },
    ]);
    apiMocks.fetchThread.mockResolvedValue({
      threadId: "thr_1",
      timeline: [
        {
          turnId: "turn_live",
          status: "inProgress",
          userText: "show the current execution plan",
          assistantText: "",
          activityCards: [
            {
              id: "plan_live",
              kind: "plan",
              text: "1. Inspect layout\n2. Align composer",
            },
          ],
          pendingRequestIds: [],
          lastError: null,
        },
      ],
      runtime: {
        connection: "connected",
        turnState: "running",
        pendingRequests: [],
        lastError: null,
        lastEventAt: null,
      },
      draftInput: null,
      retryableInput: "show the current execution plan",
    });

    render(<App />);
    fireEvent.click(await screen.findByRole("button", { name: "First hello" }));

    await waitFor(() => {
      expect(screen.getByRole("region", { name: "Reasoning details" })).toBeInTheDocument();
      expect(document.querySelector(".main-panel__composer")).toHaveAttribute("data-chat-layout", "edge-rail");
    });
  });

  it("locks scrolling to the timeline and keeps the composer docked to the viewport bottom", async () => {
    apiMocks.fetchThreads.mockResolvedValue([
      { threadId: "thr_1", title: "First", preview: "hello", updatedAt: 1 },
    ]);

    render(<App />);
    fireEvent.click(await screen.findByRole("button", { name: "First hello" }));

    await waitFor(() => {
      expect(document.querySelector(".main-panel")).toHaveAttribute("data-shell-layout", "sticky-composer");
      expect(document.querySelector(".main-panel")).toHaveAttribute("data-shell-primitive", "flex-column");
      expect(document.querySelector(".timeline-panel")).toHaveAttribute("data-scroll-region", "timeline");
      expect(document.querySelector(".main-panel__composer")).toHaveAttribute("data-stick-to-edge", "bottom");
      expect(document.querySelector(".main-panel__composer")).toHaveAttribute("data-chat-bias", "left-soft");
    });
  });

  it("starts a turn from the composer and inserts the user bubble", async () => {
    render(<App />);

    fireEvent.change(await screen.findByLabelText("Message input"), {
      target: { value: "new prompt" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));

    await waitFor(() => {
      expect(apiMocks.startTurn).toHaveBeenCalledWith("thr_new", "new prompt");
    });
    expect(await screen.findByText("new prompt")).toBeInTheDocument();
  });

  it("shows reconnect when the active thread stream disconnects", async () => {
    const stream = { close: vi.fn() };
    apiMocks.fetchThreads.mockResolvedValue([
      { threadId: "thr_1", title: "First", preview: "hello", updatedAt: 1 },
    ]);
    apiMocks.subscribeThreadStream.mockImplementation((_threadId, _onEvent, onError) => {
      onError?.("Thread stream disconnected");
      return stream;
    });

    render(<App />);
    fireEvent.click(await screen.findByRole("button", { name: "First hello" }));

    expect(await screen.findByRole("button", { name: "Reconnect" })).toBeInTheDocument();
  });

  it("retries the last input from the runtime banner", async () => {
    apiMocks.fetchThreads.mockResolvedValue([
      { threadId: "thr_1", title: "First", preview: "hello", updatedAt: 1 },
    ]);
    apiMocks.fetchThread.mockResolvedValue({
      threadId: "thr_1",
      timeline: [
        {
          turnId: "turn_failed",
          status: "failed",
          userText: "hello",
          assistantText: "",
          activityCards: [],
          pendingRequestIds: [],
          lastError: "Turn failed",
        },
      ],
      runtime: {
        connection: "connected",
        turnState: "failed",
        pendingRequests: [],
        lastError: {
          source: "turn",
          message: "Turn failed",
        },
        lastEventAt: null,
      },
      draftInput: null,
      retryableInput: "Retry this command",
    });

    render(<App />);
    fireEvent.click(await screen.findByRole("button", { name: "First hello" }));
    fireEvent.click(await screen.findByRole("button", { name: "Retry last input" }));

    await waitFor(() => {
      expect(apiMocks.startTurn).toHaveBeenCalledWith("thr_1", "Retry this command");
    });
  });

  it("shows approval actions and relays an approval decision", async () => {
    apiMocks.fetchThreads.mockResolvedValue([
      { threadId: "thr_1", title: "First", preview: "hello", updatedAt: 1 },
    ]);
    apiMocks.fetchThread.mockResolvedValue({
      threadId: "thr_1",
      timeline: [
        {
          turnId: "turn_waiting",
          status: "inProgress",
          userText: "run tests",
          assistantText: "",
          activityCards: [],
          pendingRequestIds: ["req_1"],
          lastError: null,
        },
      ],
      runtime: {
        connection: "connected",
        turnState: "waitingApproval",
        pendingRequests: [
          {
            requestId: "req_1",
            threadId: "thr_1",
            turnId: "turn_waiting",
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
      draftInput: null,
      retryableInput: "run tests",
    });

    render(<App />);
    fireEvent.click(await screen.findByRole("button", { name: "First hello" }));

    expect(await screen.findByRole("button", { name: "Accept" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Accept" }));

    await waitFor(() => {
      expect(apiMocks.respondToServerRequest).toHaveBeenCalledWith("thr_1", "req_1", "accept");
    });
  });
});
