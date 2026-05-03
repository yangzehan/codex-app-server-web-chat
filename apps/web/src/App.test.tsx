import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { I18nProvider } from "./i18n/i18n";
import { useSessionStore } from "./store/session-store";

const apiMocks = vi.hoisted(() => ({
  fetchBootstrap: vi.fn(),
  fetchProjects: vi.fn(),
  createProject: vi.fn(),
  renameProject: vi.fn(),
  removeProject: vi.fn(),
  fetchThreads: vi.fn(),
  createThread: vi.fn(),
  fetchThread: vi.fn(),
  fetchModels: vi.fn(),
  startTurn: vi.fn(),
  archiveThread: vi.fn(),
  unarchiveThread: vi.fn(),
  readPlugin: vi.fn(),
  respondToServerRequest: vi.fn(),
  subscribeThreadStream: vi.fn(),
  subscribeGlobalStream: vi.fn(),
}));

vi.mock("./lib/api", () => apiMocks);

function renderApp() {
  return render(
    <I18nProvider>
      <App />
    </I18nProvider>,
  );
}

describe("App", () => {
  beforeEach(() => {
    window.localStorage.clear();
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
    apiMocks.fetchProjects.mockResolvedValue([]);
    apiMocks.createProject.mockResolvedValue({ id: "proj_new", name: "workspace", path: "/tmp/workspace", createdAt: 1, updatedAt: 1 });
    apiMocks.renameProject.mockResolvedValue({ id: "proj_1", name: "Renamed", path: "/workspace", createdAt: 1, updatedAt: 2 });
    apiMocks.removeProject.mockResolvedValue(undefined);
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
    apiMocks.fetchModels.mockResolvedValue({
      data: [
        {
          id: "gpt-5.4",
          model: "gpt-5.4",
          displayName: "GPT-5.4",
          description: "Default model",
          hidden: false,
          isDefault: true,
          supportedReasoningEfforts: [],
        },
        {
          id: "gpt-5.5",
          model: "gpt-5.5",
          displayName: "GPT-5.5",
          description: "Larger model",
          hidden: false,
          isDefault: false,
          supportedReasoningEfforts: [],
        },
      ],
      nextCursor: null,
    });
    apiMocks.startTurn.mockResolvedValue({ turnId: "turn_2", userText: "new prompt" });
    apiMocks.archiveThread.mockResolvedValue(undefined);
    apiMocks.unarchiveThread.mockResolvedValue(undefined);
    apiMocks.readPlugin.mockResolvedValue({});
    apiMocks.respondToServerRequest.mockResolvedValue(undefined);
    apiMocks.subscribeThreadStream.mockReturnValue({ close: vi.fn() });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("shows the desktop-style Chinese empty state by default", async () => {
    renderApp();

    expect(await screen.findByText("我们该在 codex-app-server-web-chat 中做什么？")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("问 Codex 任何事。输入 @ 使用插件或提及文件")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "发送" })).toBeDisabled();
  });

  it("persists language changes from the app rail", async () => {
    renderApp();

    fireEvent.click(await screen.findByRole("button", { name: "切换到 English" }));

    expect(await screen.findByText("What should we do in codex-app-server-web-chat?")).toBeInTheDocument();
    expect(window.localStorage.getItem("codex-webchat-locale")).toBe("en-US");
  });

  it("renders primary navigation in the left app rail", async () => {
    renderApp();

    expect(await screen.findByRole("navigation", { name: "主导航" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "搜索线程" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "插件市场" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "MCP 管理" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "设置" })).toBeInTheDocument();
  });

  it("renders project-owned threads under the project after bootstrap", async () => {
    apiMocks.fetchProjects.mockResolvedValue([{ id: "proj_1", name: "Workspace", path: "/workspace", createdAt: 1, updatedAt: 1 }]);
    apiMocks.fetchThreads.mockImplementation((options?: { projectId?: string }) => {
      if (options?.projectId === "proj_1") {
        return Promise.resolve([]);
      }
      return Promise.resolve([
        { threadId: "thr_1", title: "Project thread", preview: "inside", updatedAt: 2, cwd: "/workspace/subdir" },
        { threadId: "thr_2", title: "Quick thread", preview: "outside", updatedAt: 1, cwd: "/tmp/codex" },
      ]);
    });

    renderApp();

    expect(await screen.findByText("Workspace")).toBeInTheDocument();
    const projectThread = await screen.findByRole("button", { name: "Project thread inside" });
    expect(projectThread.closest(".project-group")?.textContent).toContain("Workspace");
    expect(projectThread.closest(".project-group")?.textContent).not.toContain("快速对话");
    expect(await screen.findByRole("button", { name: "Quick thread outside" })).toBeInTheDocument();
  });

  it("creates a new thread scoped to the project from the project add button", async () => {
    apiMocks.fetchProjects.mockResolvedValue([{ id: "proj_1", name: "Workspace", path: "/workspace", createdAt: 1, updatedAt: 1 }]);
    apiMocks.fetchThreads.mockImplementation((options?: { projectId?: string }) => {
      if (options?.projectId === "proj_1") {
        return Promise.resolve([]);
      }
      return Promise.resolve([]);
    });
    apiMocks.createThread.mockResolvedValue({
      threadId: "thr_project",
      title: null,
      preview: "",
      updatedAt: 2,
      cwd: "/workspace",
    });

    renderApp();

    fireEvent.click(await screen.findByRole("button", { name: "新建 Workspace 对话" }));

    await waitFor(() => {
      expect(apiMocks.createThread).toHaveBeenCalledWith({
        projectId: "proj_1",
        model: "gpt-5.4",
        approvalPolicy: "on-failure",
        sandbox: null,
      });
    });
    expect(await screen.findByText("未命名")).toBeInTheDocument();
  });

  it("starts the first composer message in the selected project", async () => {
    apiMocks.fetchProjects.mockResolvedValue([{ id: "proj_1", name: "Workspace", path: "/workspace", createdAt: 1, updatedAt: 1 }]);
    apiMocks.fetchThreads.mockResolvedValue([]);
    apiMocks.createThread.mockResolvedValue({
      threadId: "thr_project",
      title: null,
      preview: "",
      updatedAt: 2,
      cwd: "/workspace",
    });
    apiMocks.startTurn.mockResolvedValue({ turnId: "turn_project", userText: "project prompt" });

    renderApp();

    fireEvent.click(await screen.findByRole("button", { name: "Workspace" }));
    fireEvent.change(await screen.findByLabelText("Message input"), {
      target: { value: "project prompt" },
    });
    fireEvent.click(screen.getByRole("button", { name: "发送" }));

    await waitFor(() => {
      expect(apiMocks.createThread).toHaveBeenCalledWith({
        projectId: "proj_1",
        quickChatTitle: null,
        model: "gpt-5.4",
        approvalPolicy: "on-failure",
        sandbox: null,
      });
      expect(apiMocks.startTurn).toHaveBeenCalledWith("thr_project", "project prompt", {
        model: "gpt-5.4",
        approvalPolicy: "on-failure",
        sandbox: null,
      });
    });
  });

  it("opens search overlay, filters by title, and enters the selected thread", async () => {
    apiMocks.fetchThreads.mockResolvedValue([
      { threadId: "thr_1", title: "Fix sidebar", preview: "alpha", updatedAt: 1, cwd: "/tmp/codex" },
      { threadId: "thr_2", title: "Build database", preview: "beta", updatedAt: 2, cwd: "/tmp/codex" },
    ]);

    renderApp();

    fireEvent.click(await screen.findByRole("button", { name: "搜索线程" }));
    fireEvent.change(screen.getByPlaceholderText("搜索标题关键字"), { target: { value: "database" } });
    expect(screen.queryByText("Fix sidebar")).not.toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole("dialog", { name: "搜索线程" }), { key: "Enter" });

    await waitFor(() => {
      expect(apiMocks.fetchThread).toHaveBeenCalledWith("thr_2");
    });
  });

  it("uses a localized untitled label instead of exposing a missing title thread id", async () => {
    apiMocks.fetchThreads.mockResolvedValue([
      { threadId: "thr_secret_id", title: null, preview: "draft", updatedAt: 1, cwd: "/tmp/codex" },
    ]);

    renderApp();

    expect(await screen.findByText("未命名")).toBeInTheDocument();
    expect(screen.queryByText("thr_secret_id")).not.toBeInTheDocument();
  });

  it("renders thread rows and loads thread detail on click", async () => {
    apiMocks.fetchThreads.mockResolvedValue([
      { threadId: "thr_1", title: "First", preview: "hello", updatedAt: 1 },
      { threadId: "thr_2", title: "Second", preview: "bye", updatedAt: 2 },
    ]);

    renderApp();

    fireEvent.click(await screen.findByRole("button", { name: "First hello" }));

    await waitFor(() => {
      expect(apiMocks.fetchThread).toHaveBeenCalledWith("thr_1");
    });
  });

  it("renders user bubbles on the right and assistant activity under the reply", async () => {
    apiMocks.fetchThreads.mockResolvedValue([
      { threadId: "thr_1", title: "First", preview: "hello", updatedAt: 1 },
    ]);

    renderApp();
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

    renderApp();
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

    renderApp();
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
    renderApp();

    fireEvent.click(await screen.findByRole("button", { name: /模型/ }));
    fireEvent.click(await screen.findByRole("button", { name: /GPT-5.5/ }));
    fireEvent.click(screen.getByRole("button", { name: /默认权限/ }));
    fireEvent.click(await screen.findByRole("button", { name: /按需确认/ }));

    fireEvent.change(await screen.findByLabelText("Message input"), {
      target: { value: "new prompt" },
    });
    fireEvent.click(screen.getByRole("button", { name: "发送" }));

    await waitFor(() => {
      expect(apiMocks.createThread).toHaveBeenCalledWith({
        projectId: null,
        quickChatTitle: "new prompt",
        model: "gpt-5.5",
        approvalPolicy: "on-request",
        sandbox: null,
      });
      expect(apiMocks.startTurn).toHaveBeenCalledWith("thr_new", "new prompt", {
        model: "gpt-5.5",
        approvalPolicy: "on-request",
        sandbox: null,
      });
    });
    expect(await screen.findByText("new prompt")).toBeInTheDocument();
    expect(window.localStorage.getItem("codex-webchat-composer-settings")).toContain("gpt-5.5");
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

    renderApp();
    fireEvent.click(await screen.findByRole("button", { name: "First hello" }));

    expect(await screen.findByRole("button", { name: "重新连接" })).toBeInTheDocument();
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

    renderApp();
    fireEvent.click(await screen.findByRole("button", { name: "First hello" }));
    fireEvent.click(await screen.findByRole("button", { name: "重试上次输入" }));

    await waitFor(() => {
      expect(apiMocks.startTurn).toHaveBeenCalledWith("thr_1", "Retry this command", {
        model: "gpt-5.4",
        approvalPolicy: "on-failure",
        sandbox: null,
      });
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

    renderApp();
    fireEvent.click(await screen.findByRole("button", { name: "First hello" }));

    expect(await screen.findByRole("button", { name: "Accept" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Accept" }));

    await waitFor(() => {
      expect(apiMocks.respondToServerRequest).toHaveBeenCalledWith("thr_1", "req_1", "accept");
    });
  });

  it("relays decline feedback from the approval sheet", async () => {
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

    renderApp();
    fireEvent.click(await screen.findByRole("button", { name: "First hello" }));
    fireEvent.click(await screen.findByText("拒绝并回复"));
    fireEvent.change(screen.getByPlaceholderText("输入你的回复内容..."), {
      target: { value: "Use npm run test:unit instead." },
    });
    fireEvent.click(screen.getByText("确认发送"));

    await waitFor(() => {
      expect(apiMocks.respondToServerRequest).toHaveBeenCalledWith(
        "thr_1",
        "req_1",
        "decline",
        "Use npm run test:unit instead.",
      );
    });

    expect(await screen.findByText("Declined approval")).toBeInTheDocument();
    expect(screen.getByText("Use npm run test:unit instead.")).toBeInTheDocument();
    expect(screen.queryByText("等待批准")).not.toBeInTheDocument();
  });
});
