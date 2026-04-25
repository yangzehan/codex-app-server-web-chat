import { startTransition, useEffect, useRef, useState } from "react";
import type { ThreadRuntimeState } from "@codex-app-server-webchat/shared";
import {
  createThread,
  fetchBootstrap,
  fetchThread,
  fetchThreads,
  respondToServerRequest,
  startTurn,
  subscribeThreadStream,
  type ThreadStreamSubscription,
} from "./lib/api";
import { ApprovalSheet } from "./components/approval-sheet";
import { ThreadSidebar } from "./components/thread-sidebar";
import { ChatTimeline, type ChatStageLayout } from "./components/chat-timeline";
import { Composer } from "./components/composer";
import { EmptyState } from "./components/empty-state";
import { ErrorState } from "./components/error-state";
import { RuntimeBanner } from "./components/runtime-banner";
import { useSessionStore } from "./store/session-store";
import { LogPage } from "./components/log-page";
import { SkillsMenu } from "./components/skills-menu";
import { McpMenu } from "./components/mcp-menu";
import { ArchiveMenu } from "./components/archive-menu";
import { SkillsPage } from "./pages/skills-page";
import { SkillDetailPage } from "./pages/skill-detail-page";
import { McpPage } from "./pages/mcp-page";
import { McpDetailPage } from "./pages/mcp-detail-page";
import { PluginsPage } from "./pages/plugins-page";
import { PluginDetailPage } from "./pages/plugin-detail-page";
import { AccountPage } from "./pages/account-page";
import { ConfigPage } from "./pages/config-page";
import { McpModal } from "./components/mcp-modal";
import { SkillsModal } from "./components/skills-modal";

type Route = { type: "home" } | { type: "logs" } | { type: "skills" } | { type: "skillDetail"; skillName: string; cwd: string } | { type: "mcp" } | { type: "mcpDetail"; serverName: string } | { type: "plugins" } | { type: "pluginDetail"; marketplaceName: string; pluginName: string; marketplacePath: string } | { type: "account" } | { type: "config" };

const DEFAULT_RUNTIME: ThreadRuntimeState = {
  connection: "idle",
  turnState: "idle",
  pendingRequests: [],
  lastError: null,
  lastEventAt: null,
};

export default function App() {
  const threadIndex = useSessionStore((state) => state.threadIndex);
  const activeThreadId = useSessionStore((state) => state.activeThreadId);
  const threadDetails = useSessionStore((state) => state.threadDetails);
  const composerText = useSessionStore((state) => state.composerText);
  const lastError = useSessionStore((state) => state.lastError);
  const isLoadingThreads = useSessionStore((state) => state.isLoadingThreads);
  const isLoadingThread = useSessionStore((state) => state.isLoadingThread);
  const isSubmitting = useSessionStore((state) => state.isSubmitting);
  const hydrateThreadIndex = useSessionStore((state) => state.hydrateThreadIndex);
  const upsertThreadSummary = useSessionStore((state) => state.upsertThreadSummary);
  const setActiveThreadId = useSessionStore((state) => state.setActiveThreadId);
  const setThreadDetail = useSessionStore((state) => state.setThreadDetail);
  const ensureThreadDetail = useSessionStore((state) => state.ensureThreadDetail);
  const applyEvent = useSessionStore((state) => state.applyEvent);
  const patchThreadRuntime = useSessionStore((state) => state.patchThreadRuntime);
  const updateComposerText = useSessionStore((state) => state.updateComposerText);
  const setLastError = useSessionStore((state) => state.setLastError);
  const setLoadingThreads = useSessionStore((state) => state.setLoadingThreads);
  const setLoadingThread = useSessionStore((state) => state.setLoadingThread);
  const setSubmitting = useSessionStore((state) => state.setSubmitting);
  const abortTurn = useSessionStore((state) => state.abortTurn);
  const archiveThread = useSessionStore((state) => state.archiveThread);
  const unarchiveThread = useSessionStore((state) => state.unarchiveThread);
  const archivedThreads = useSessionStore((state) => state.archivedThreads);
  const hydrateArchivedThreadIndex = useSessionStore((state) => state.hydrateArchivedThreadIndex);
  const streamRef = useRef<ThreadStreamSubscription | null>(null);
  const [chatLayout, setChatLayout] = useState<ChatStageLayout>("centered");
  const [reconnectVersion, setReconnectVersion] = useState(0);
  const [respondingRequestId, setRespondingRequestId] = useState<string | null>(null);
  const [showMcpModal, setShowMcpModal] = useState(false);
  const [showSkillsModal, setShowSkillsModal] = useState(false);
  const mcps = useSessionStore((state) => state.mcps);
  const mcpsLoading = useSessionStore((state) => state.mcpsLoading);
  const fetchMcps = useSessionStore((state) => state.fetchMcps);
  const skills = useSessionStore((state) => state.skills);
  const skillsLoading = useSessionStore((state) => state.skillsLoading);
  const fetchSkills = useSessionStore((state) => state.fetchSkills);

  // 打开 MCP Modal 时加载数据
  useEffect(() => {
    if (showMcpModal && mcps.length === 0 && !mcpsLoading) {
      fetchMcps();
    }
  }, [showMcpModal, mcps.length, mcpsLoading, fetchMcps]);

  // 打开 Skills Modal 时加载数据
  useEffect(() => {
    if (showSkillsModal && skills.length === 0 && !skillsLoading) {
      fetchSkills();
    }
  }, [showSkillsModal, skills.length, skillsLoading, fetchSkills]);

  // Use URL-based page detection that works with SSR
  const path = typeof window !== "undefined" ? window.location.pathname : "/";
  const currentPage = path === "/logs" ? "logs"
    : path === "/skills" ? "skills"
    : path === "/mcp" ? "mcp"
    : path === "/plugins" ? "plugins"
    : path === "/account" ? "account"
    : path === "/config" ? "config"
    : path.match(/^\/skills\/(.+)\/(.+)$/) ? "skillDetail"
    : path.match(/^\/mcp\/(.+)$/) ? "mcpDetail"
    : path.match(/^\/plugins\/[^\/]+\/[^\/]+\/.+$/) ? "pluginDetail"
    : "home";

  const skillDetailMatch = path.match(/^\/skills\/(.+)\/(.+)$/);
  const skillDetailParams = skillDetailMatch
    ? { cwd: decodeURIComponent(skillDetailMatch[1]), skillName: decodeURIComponent(skillDetailMatch[2]) }
    : null;

  const mcpDetailMatch = path.match(/^\/mcp\/(.+)$/);
  const mcpDetailParams = mcpDetailMatch
    ? { serverName: decodeURIComponent(mcpDetailMatch[1]) }
    : null;

  const pluginDetailMatch = path.match(/^\/plugins\/([^\/]+)\/([^\/]+)\/(.+)$/);
  const pluginDetailParams = pluginDetailMatch
    ? {
        marketplaceName: decodeURIComponent(pluginDetailMatch[1]),
        pluginName: decodeURIComponent(pluginDetailMatch[2]),
        marketplacePath: "/" + decodeURIComponent(pluginDetailMatch[3]),
      }
    : null;

  // Listen to popstate for browser back/forward - only for client-side navigation
  useEffect(() => {
    const handlePopstate = () => {
      // Force reload on back/forward for now
      window.location.reload();
    };
    window.addEventListener("popstate", handlePopstate);
    return () => window.removeEventListener("popstate", handlePopstate);
  }, []);

  const navigate = (path: string) => {
    window.location.href = path;
  };

  // Early return for page-based rendering
  if (currentPage === "logs") {
    return <LogPage />;
  }

  if (currentPage === "skills") {
    return <SkillsPage />;
  }

  if (currentPage === "skillDetail" && skillDetailParams) {
    return <SkillDetailPage cwd={skillDetailParams.cwd} skillName={skillDetailParams.skillName} />;
  }

  if (currentPage === "mcp") {
    return <McpPage />;
  }

  if (currentPage === "mcpDetail" && mcpDetailParams) {
    return <McpDetailPage serverName={mcpDetailParams.serverName} />;
  }

  if (currentPage === "pluginDetail" && pluginDetailParams) {
    return <PluginDetailPage marketplaceName={pluginDetailParams.marketplaceName} pluginName={pluginDetailParams.pluginName} marketplacePath={pluginDetailParams.marketplacePath} />;
  }

  if (currentPage === "plugins") {
    return <PluginsPage />;
  }

  if (currentPage === "account") {
    return <AccountPage />;
  }

  if (currentPage === "config") {
    return <ConfigPage />;
  }

  const activeThread = activeThreadId ? threadDetails[activeThreadId] ?? null : null;
  const activeThreadSummary = activeThreadId ? threadIndex.find((thread) => thread.threadId === activeThreadId) ?? null : null;
  const activeRuntime = activeThread?.runtime ?? DEFAULT_RUNTIME;
  const activePendingRequest = activeRuntime.pendingRequests[0] ?? null;
  const hasActiveThread = activeThread !== null;
  const composerLayout: ChatStageLayout = activeThread ? chatLayout : "centered";
  const composerBias = composerLayout === "centered" ? "left-soft" : "aligned";

  useEffect(() => {
    let cancelled = false;

    setLoadingThreads(true);
    fetchBootstrap()
      .then(() => Promise.all([fetchThreads(), fetchThreads({ archived: true })]))
      .then(([threads, archived]) => {
        if (cancelled) {
          return;
        }
        startTransition(() => {
          hydrateThreadIndex(threads);
          hydrateArchivedThreadIndex(archived);
        });
      })
      .catch((error) => {
        if (!cancelled) {
          setLastError(error instanceof Error ? error.message : "Failed to bootstrap session");
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingThreads(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [hydrateThreadIndex, hydrateArchivedThreadIndex, setLastError, setLoadingThreads]);

  useEffect(() => {
    streamRef.current?.close();
    streamRef.current = null;

    if (!activeThreadId || !hasActiveThread) {
      return;
    }

    patchThreadRuntime(activeThreadId, { connection: "connected", lastError: null });
    streamRef.current = subscribeThreadStream(
      activeThreadId,
      (event) => {
        startTransition(() => {
          applyEvent(event);
        });
      },
      (message) => {
        startTransition(() => {
          applyEvent({
            type: "thread_stream_error",
            threadId: activeThreadId,
            message,
          });
        });
      },
    );

    return () => {
      streamRef.current?.close();
      streamRef.current = null;
    };
  }, [activeThreadId, applyEvent, hasActiveThread, patchThreadRuntime, reconnectVersion]);

  async function handleSelectThread(threadId: string) {
    setActiveThreadId(threadId);
    if (threadDetails[threadId]) {
      return;
    }

    setLoadingThread(true);
    try {
      const thread = await fetchThread(threadId);
      startTransition(() => {
        setThreadDetail(threadId, thread);
      });
    } catch (error) {
      setLastError(error instanceof Error ? error.message : "Failed to load thread");
    } finally {
      setLoadingThread(false);
    }
  }

  async function handleCreateThread() {
    setSubmitting(true);
    try {
      const thread = await createThread();
      startTransition(() => {
        upsertThreadSummary(thread);
        ensureThreadDetail(thread.threadId);
        setActiveThreadId(thread.threadId);
      });
    } catch (error) {
      setLastError(error instanceof Error ? error.message : "Failed to create thread");
    } finally {
      setSubmitting(false);
    }
  }

  async function submitInput(inputText: string) {
    const trimmed = inputText.trim();
    if (!trimmed) {
      return;
    }

    // 处理 /mcp 命令 - 发送时弹出 Modal
    if (trimmed === "/mcp") {
      setShowMcpModal(true);
      updateComposerText("");
      return;
    }

    // 处理 /skills 命令 - 发送时弹出 Modal
    if (trimmed === "/skills") {
      setShowSkillsModal(true);
      updateComposerText("");
      return;
    }

    setSubmitting(true);
    setLastError(null);

    try {
      let threadId = activeThreadId;

      if (!threadId) {
        const thread = await createThread();
        startTransition(() => {
          upsertThreadSummary(thread);
          ensureThreadDetail(thread.threadId);
          setActiveThreadId(thread.threadId);
        });
        threadId = thread.threadId;
      }

      if (!threadId) {
        return;
      }

      const result = await startTurn(threadId, trimmed);
      startTransition(() => {
        ensureThreadDetail(threadId);
        applyEvent({
          type: "turn_block_started",
          threadId,
          turnId: result.turnId,
          userText: result.userText,
        });
        updateComposerText("");
      });
    } catch (error) {
      setLastError(error instanceof Error ? error.message : "Failed to start turn");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit() {
    await submitInput(composerText);
  }

  function handleReconnect() {
    if (!activeThreadId) {
      return;
    }

    patchThreadRuntime(activeThreadId, {
      connection: "reconnecting",
      lastError: null,
    });
    setReconnectVersion((value) => value + 1);
  }

  async function handleRetry() {
    if (!activeThread?.retryableInput) {
      return;
    }

    await submitInput(activeThread.retryableInput);
  }

  async function handleRespondToRequest(decision: "accept" | "decline") {
    if (!activeThreadId || !activePendingRequest) {
      return;
    }

    setRespondingRequestId(activePendingRequest.requestId);

    try {
      await respondToServerRequest(activeThreadId, activePendingRequest.requestId, decision);
    } catch (error) {
      setLastError(error instanceof Error ? error.message : "Failed to respond to approval request");
    } finally {
      setRespondingRequestId(null);
    }
  }

  return (
    <div className="app-shell">
      <ThreadSidebar
        threads={threadIndex}
        activeThreadId={activeThreadId}
        isLoading={isLoadingThreads}
        onCreateThread={handleCreateThread}
        onSelectThread={handleSelectThread}
        onArchiveThread={archiveThread}
      />
      <main className="main-panel" data-shell-layout="sticky-composer" data-shell-primitive="flex-column">
        <header className="main-panel__header">
          <div>
            <p className="eyebrow">Chat workspace</p>
            <h2 className="main-panel__title">{activeThreadSummary?.title ?? "Web Chat"}</h2>
          </div>
          <div className="header-actions">
            <McpMenu onNavigate={navigate} />
            <SkillsMenu onNavigate={navigate} />
            <button
              className="header-action-btn"
              onClick={() => navigate("/plugins")}
              title="Plugins"
            >
              Plugins
            </button>
            <button
              className="header-action-btn"
              onClick={() => navigate("/account")}
              title="Account"
            >
              Account
            </button>
            <button
              className="header-action-btn"
              onClick={() => navigate("/config")}
              title="Config"
            >
              Config
            </button>
            <ArchiveMenu
              archivedThreads={archivedThreads}
              isLoading={isLoadingThreads}
              onUnarchive={unarchiveThread}
            />
          </div>
          <p className="main-panel__meta">
            {activeThread ? `${activeThread.timeline.length} turn${activeThread.timeline.length === 1 ? "" : "s"}` : "Threaded assistant workspace"}
          </p>
        </header>
        {lastError ? <ErrorState message={lastError} onDismiss={() => setLastError(null)} /> : null}
        {activeThread ? (
          <RuntimeBanner
            runtime={activeRuntime}
            canRetry={Boolean(activeThread.retryableInput)}
            onReconnect={handleReconnect}
            onRetry={handleRetry}
          />
        ) : null}
        <section className="timeline-panel" data-scroll-region="timeline">
          {!activeThreadId ? (
            <EmptyState title="Choose a thread" description="Select a thread from the left sidebar or create a new one." />
          ) : isLoadingThread && !activeThread ? (
            <EmptyState title="Loading thread" description="Fetching the latest history for the selected thread." />
          ) : (
            <>
              <ApprovalSheet
                request={activePendingRequest}
                isSubmitting={respondingRequestId === activePendingRequest?.requestId}
                onRespond={handleRespondToRequest}
              />
              <ChatTimeline timeline={activeThread?.timeline ?? []} onLayoutChange={setChatLayout} />
            </>
          )}
        </section>
        <div
          className="main-panel__composer"
          data-chat-bias={composerBias}
          data-chat-layout={composerLayout}
          data-stick-to-edge="bottom"
        >
          <Composer
            value={composerText}
            disabled={isSubmitting}
            isStreaming={activeRuntime.turnState === "running"}
            onChange={updateComposerText}
            onSubmit={handleSubmit}
            onAbort={abortTurn}
          />
        </div>
      </main>
      <McpModal
        mcps={mcps}
        isOpen={showMcpModal}
        onClose={() => setShowMcpModal(false)}
      />
      <SkillsModal
        skills={skills}
        isOpen={showSkillsModal}
        onClose={() => setShowSkillsModal(false)}
      />
    </div>
  );
}
