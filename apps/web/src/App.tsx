import { startTransition, useEffect, useMemo, useRef, useState } from "react";
import type { ThreadRuntimeState } from "@codex-app-server-webchat/shared";
import {
  createProject,
  createThread,
  fetchBootstrap,
  fetchProjects,
  fetchThread,
  fetchThreads,
  removeProject,
  renameProject,
  respondToServerRequest,
  startTurn,
  subscribeThreadStream,
  type ApprovalPolicy,
  type Project,
  type SandboxMode,
  type ThreadStreamSubscription,
  type ThreadSummary,
} from "./lib/api";
import { ApprovalSheet } from "./components/approval-sheet";
import { getThreadDisplayTitle, ThreadSidebar } from "./components/thread-sidebar";
import { ChatTimeline, type ChatStageLayout } from "./components/chat-timeline";
import { Composer } from "./components/composer";
import { EmptyState } from "./components/empty-state";
import { ErrorState } from "./components/error-state";
import { RuntimeBanner } from "./components/runtime-banner";
import { useSessionStore, type PermissionMode } from "./store/session-store";
import { LogPage } from "./components/log-page";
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
import { useI18n } from "./i18n/i18n";

const DEFAULT_RUNTIME: ThreadRuntimeState = {
  connection: "idle",
  turnState: "idle",
  pendingRequests: [],
  lastError: null,
  lastEventAt: null,
};

function mergeThreadLists(quickThreads: ThreadSummary[], projectThreads: Record<string, ThreadSummary[]>): ThreadSummary[] {
  return [...quickThreads, ...Object.values(projectThreads).flat()].sort((a, b) => b.updatedAt - a.updatedAt);
}

function isThreadInProject(thread: ThreadSummary, project: Project): boolean {
  if (!thread.cwd) {
    return false;
  }
  return thread.cwd === project.path || thread.cwd.startsWith(`${project.path}/`);
}

function groupThreadsByProject(
  allThreads: ThreadSummary[],
  projects: Project[],
  explicitProjectThreads: Record<string, ThreadSummary[]>,
): { quickThreads: ThreadSummary[]; projectThreads: Record<string, ThreadSummary[]> } {
  const assignedThreadIds = new Set<string>();
  const projectThreads: Record<string, ThreadSummary[]> = {};

  for (const project of projects) {
    const byId = new Map<string, ThreadSummary>();
    for (const thread of [...(explicitProjectThreads[project.id] ?? []), ...allThreads.filter((entry) => isThreadInProject(entry, project))]) {
      byId.set(thread.threadId, thread);
      assignedThreadIds.add(thread.threadId);
    }
    projectThreads[project.id] = Array.from(byId.values()).sort((a, b) => b.updatedAt - a.updatedAt);
  }

  return {
    quickThreads: allThreads.filter((thread) => !assignedThreadIds.has(thread.threadId)),
    projectThreads,
  };
}

function titleFromInput(inputText: string): string {
  const normalized = inputText.trim().replace(/\s+/g, " ");
  if (normalized.length <= 80) {
    return normalized;
  }
  return `${normalized.slice(0, 77).trimEnd()}...`;
}

type RuntimeOptions = {
  model?: string | null;
  approvalPolicy?: ApprovalPolicy | null;
  sandbox?: SandboxMode | null;
};

function buildRuntimeOptions(model: string | null, permissionMode: PermissionMode): RuntimeOptions {
  if (permissionMode === "auto") {
    return { model, approvalPolicy: "never", sandbox: "danger-full-access" };
  }
  return { model, approvalPolicy: permissionMode, sandbox: null };
}

export default function App() {
  const { t } = useI18n();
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
  const [projects, setProjects] = useState<Project[]>([]);
  const [quickThreads, setQuickThreads] = useState<ThreadSummary[]>([]);
  const [projectThreads, setProjectThreads] = useState<Record<string, ThreadSummary[]>>({});
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const mcps = useSessionStore((state) => state.mcps);
  const mcpsLoading = useSessionStore((state) => state.mcpsLoading);
  const fetchMcps = useSessionStore((state) => state.fetchMcps);
  const skills = useSessionStore((state) => state.skills);
  const skillsLoading = useSessionStore((state) => state.skillsLoading);
  const fetchSkills = useSessionStore((state) => state.fetchSkills);
  const selectedModelId = useSessionStore((state) => state.selectedModelId);
  const selectedPermissionMode = useSessionStore((state) => state.selectedPermissionMode);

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
  const mcpDetailParams = mcpDetailMatch ? { serverName: decodeURIComponent(mcpDetailMatch[1]) } : null;
  const pluginDetailMatch = path.match(/^\/plugins\/([^\/]+)\/([^\/]+)\/(.+)$/);
  const pluginDetailParams = pluginDetailMatch
    ? {
        marketplaceName: decodeURIComponent(pluginDetailMatch[1]),
        pluginName: decodeURIComponent(pluginDetailMatch[2]),
        marketplacePath: "/" + decodeURIComponent(pluginDetailMatch[3]),
      }
    : null;

  const activeThread = activeThreadId ? threadDetails[activeThreadId] ?? null : null;
  const activeThreadSummary = activeThreadId ? threadIndex.find((thread) => thread.threadId === activeThreadId) ?? null : null;
  const activeRuntime = activeThread?.runtime ?? DEFAULT_RUNTIME;
  const activePendingRequest = activeRuntime.pendingRequests[0] ?? null;
  const hasActiveThread = activeThread !== null;
  const composerLayout: ChatStageLayout = activeThread ? chatLayout : "centered";
  const composerBias = composerLayout === "centered" ? "left-soft" : "aligned";
  const activeProjectName = useMemo(() => {
    if (!activeProjectId) return "codex-app-server-web-chat";
    return projects.find((project) => project.id === activeProjectId)?.name ?? "codex-app-server-web-chat";
  }, [activeProjectId, projects]);

  useEffect(() => {
    if (showMcpModal && mcps.length === 0 && !mcpsLoading) {
      fetchMcps();
    }
  }, [showMcpModal, mcps.length, mcpsLoading, fetchMcps]);

  useEffect(() => {
    if (showSkillsModal && skills.length === 0 && !skillsLoading) {
      fetchSkills();
    }
  }, [showSkillsModal, skills.length, skillsLoading, fetchSkills]);

  useEffect(() => {
    const handlePopstate = () => {
      window.location.reload();
    };
    window.addEventListener("popstate", handlePopstate);
    return () => window.removeEventListener("popstate", handlePopstate);
  }, []);

  const navigate = (targetPath: string) => {
    window.location.href = targetPath;
  };

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoadingThreads(true);
      try {
        await fetchBootstrap();
        const loadedProjects = await fetchProjects();
        const allThreads = await fetchThreads();
        const archived = await fetchThreads({ archived: true });
        const projectThreadPairs = await Promise.all(
          loadedProjects.map(async (project) => [project.id, await fetchThreads({ projectId: project.id })] as const),
        );
        if (cancelled) return;

        const groupedThreads = groupThreadsByProject(allThreads, loadedProjects, Object.fromEntries(projectThreadPairs));
        const nextQuickThreads = groupedThreads.quickThreads;
        const nextProjectThreads = groupedThreads.projectThreads;
        setProjects(loadedProjects);
        setQuickThreads(nextQuickThreads);
        setProjectThreads(nextProjectThreads);
        startTransition(() => {
          hydrateThreadIndex(mergeThreadLists(nextQuickThreads, nextProjectThreads));
          hydrateArchivedThreadIndex(archived);
        });
      } catch (error) {
        if (!cancelled) {
          setLastError(error instanceof Error ? error.message : "Failed to bootstrap session");
        }
      } finally {
        if (!cancelled) {
          setLoadingThreads(false);
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [hydrateArchivedThreadIndex, hydrateThreadIndex, setLastError, setLoadingThreads]);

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
          applyEvent({ type: "thread_stream_error", threadId: activeThreadId, message });
        });
      },
    );

    return () => {
      streamRef.current?.close();
      streamRef.current = null;
    };
  }, [activeThreadId, applyEvent, hasActiveThread, patchThreadRuntime, reconnectVersion]);

  function addThreadToGroup(thread: ThreadSummary, projectId: string | null) {
    if (projectId) {
      setProjectThreads((current) => ({
        ...current,
        [projectId]: [thread, ...(current[projectId] ?? []).filter((entry) => entry.threadId !== thread.threadId)],
      }));
    } else {
      setQuickThreads((current) => [thread, ...current.filter((entry) => entry.threadId !== thread.threadId)]);
    }
    upsertThreadSummary(thread);
  }

  function applyFirstInputTitle(threadId: string, projectId: string | null, inputText: string) {
    const title = titleFromInput(inputText);
    const updatedAt = Date.now();
    const updateThread = (thread: ThreadSummary): ThreadSummary => {
      if (thread.threadId !== threadId || thread.title?.trim()) {
        return thread;
      }
      return {
        ...thread,
        title,
        preview: thread.preview || inputText,
        updatedAt,
      };
    };

    if (projectId) {
      setProjectThreads((current) => {
        const nextThreads = (current[projectId] ?? []).map(updateThread);
        return { ...current, [projectId]: nextThreads };
      });
    } else {
      setQuickThreads((current) => current.map(updateThread));
    }

    const existing = threadIndex.find((thread) => thread.threadId === threadId);
    if (existing && !existing.title?.trim()) {
      upsertThreadSummary({ ...existing, title, preview: existing.preview || inputText, updatedAt });
    }
  }

  async function handleSelectThread(threadId: string, projectId: string | null = activeProjectId) {
    setActiveProjectId(projectId);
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

  async function handleCreateThread(projectId: string | null = activeProjectId) {
    setActiveProjectId(projectId);
    if (!projectId) {
      setActiveThreadId(null);
      updateComposerText("");
      return;
    }

    setSubmitting(true);
    try {
      const thread = await createThread({ projectId, ...buildRuntimeOptions(selectedModelId, selectedPermissionMode) });
      startTransition(() => {
        addThreadToGroup(thread, projectId);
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
    if (!trimmed) return;

    if (trimmed === "/mcp") {
      setShowMcpModal(true);
      updateComposerText("");
      return;
    }

    if (trimmed === "/skills") {
      setShowSkillsModal(true);
      updateComposerText("");
      return;
    }

    setSubmitting(true);
    setLastError(null);

    try {
      let threadId = activeThreadId;
      let threadProjectId = activeProjectId;

      if (!threadId) {
        const thread = await createThread({
          projectId: threadProjectId,
          quickChatTitle: threadProjectId ? null : trimmed,
          ...buildRuntimeOptions(selectedModelId, selectedPermissionMode),
        });
        const titledThread = {
          ...thread,
          title: thread.title || titleFromInput(trimmed),
          preview: thread.preview || trimmed,
        };
        startTransition(() => {
          addThreadToGroup(titledThread, threadProjectId);
          ensureThreadDetail(thread.threadId);
          setActiveThreadId(thread.threadId);
        });
        threadId = thread.threadId;
      }

      if (!threadId) return;

      const result = await startTurn(threadId, trimmed, buildRuntimeOptions(selectedModelId, selectedPermissionMode));
      startTransition(() => {
        applyFirstInputTitle(threadId, threadProjectId, trimmed);
        ensureThreadDetail(threadId);
        applyEvent({ type: "turn_block_started", threadId, turnId: result.turnId, userText: result.userText });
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

  async function handleArchiveThread(threadId: string) {
    await archiveThread(threadId);
    setQuickThreads((current) => current.filter((thread) => thread.threadId !== threadId));
    setProjectThreads((current) => Object.fromEntries(
      Object.entries(current).map(([projectId, threads]) => [projectId, threads.filter((thread) => thread.threadId !== threadId)]),
    ));
  }

  async function handleCreateProject(projectPath: string, name?: string | null) {
    try {
      const project = await createProject({ path: projectPath, name });
      const threads = await fetchThreads({ projectId: project.id });
      setProjects((current) => [project, ...current]);
      setProjectThreads((current) => ({ ...current, [project.id]: threads }));
      hydrateThreadIndex(mergeThreadLists(quickThreads, { ...projectThreads, [project.id]: threads }));
    } catch (error) {
      setLastError(error instanceof Error ? error.message : "Failed to create project");
    }
  }

  async function handleRenameProject(projectId: string, name: string) {
    try {
      const project = await renameProject(projectId, name);
      setProjects((current) => current.map((entry) => (entry.id === projectId ? project : entry)));
    } catch (error) {
      setLastError(error instanceof Error ? error.message : "Failed to rename project");
    }
  }

  async function handleRemoveProject(projectId: string) {
    try {
      await removeProject(projectId);
      setProjects((current) => current.filter((project) => project.id !== projectId));
      setProjectThreads((current) => {
        const next = { ...current };
        delete next[projectId];
        hydrateThreadIndex(mergeThreadLists(quickThreads, next));
        return next;
      });
      if (activeProjectId === projectId) {
        setActiveProjectId(null);
        setActiveThreadId(null);
      }
    } catch (error) {
      setLastError(error instanceof Error ? error.message : "Failed to remove project");
    }
  }

  function handleReconnect() {
    if (!activeThreadId) return;
    patchThreadRuntime(activeThreadId, { connection: "reconnecting", lastError: null });
    setReconnectVersion((value) => value + 1);
  }

  async function handleRetry() {
    if (!activeThread?.retryableInput) return;
    await submitInput(activeThread.retryableInput);
  }

  async function handleRespondToRequest(decision: "accept" | "decline" | "acceptForSession" | "cancel", input?: string) {
    if (!activeThreadId || !activePendingRequest) return;
    const request = activePendingRequest;
    setRespondingRequestId(request.requestId);
    try {
      await respondToServerRequest(activeThreadId, request.requestId, decision, input);
      startTransition(() => {
        applyEvent({
          type: "approval_decision_recorded",
          threadId: activeThreadId,
          request,
          decision,
          input: input ?? null,
          resolvedAt: Date.now(),
        });
      });
    } catch (error) {
      setLastError(error instanceof Error ? error.message : "Failed to respond to approval request");
      startTransition(() => {
        applyEvent({ type: "server_request_resolved", threadId: activeThreadId, requestId: request.requestId });
      });
    } finally {
      setRespondingRequestId(null);
    }
  }

  if (currentPage === "logs") return <LogPage />;
  if (currentPage === "skills") return <SkillsPage />;
  if (currentPage === "skillDetail" && skillDetailParams) return <SkillDetailPage cwd={skillDetailParams.cwd} skillName={skillDetailParams.skillName} />;
  if (currentPage === "mcp") return <McpPage />;
  if (currentPage === "mcpDetail" && mcpDetailParams) return <McpDetailPage serverName={mcpDetailParams.serverName} />;
  if (currentPage === "pluginDetail" && pluginDetailParams) {
    return <PluginDetailPage marketplaceName={pluginDetailParams.marketplaceName} pluginName={pluginDetailParams.pluginName} marketplacePath={pluginDetailParams.marketplacePath} />;
  }
  if (currentPage === "plugins") return <PluginsPage />;
  if (currentPage === "account") return <AccountPage />;
  if (currentPage === "config") return <ConfigPage />;

  return (
    <div className="app-shell">
      <ThreadSidebar
        projects={projects}
        quickThreads={quickThreads}
        projectThreads={projectThreads}
        activeProjectId={activeProjectId}
        activeThreadId={activeThreadId}
        isLoading={isLoadingThreads}
        onCreateThread={handleCreateThread}
        onSelectProject={setActiveProjectId}
        onSelectThread={handleSelectThread}
        onArchiveThread={handleArchiveThread}
        onCreateProject={handleCreateProject}
        onRenameProject={handleRenameProject}
        onRemoveProject={handleRemoveProject}
        onNavigate={navigate}
      />
      <main className="main-panel" data-shell-layout="sticky-composer" data-shell-primitive="flex-column">
        <header className="main-panel__header">
          <div>
            <p className="eyebrow">{t("chat.workspace")}</p>
            <h2 className="main-panel__title">{activeThreadSummary ? getThreadDisplayTitle(activeThreadSummary) : t("chat.titleFallback")}</h2>
          </div>
          <div className="header-actions">
            <ArchiveMenu archivedThreads={archivedThreads} isLoading={isLoadingThreads} onUnarchive={unarchiveThread} />
          </div>
          <p className="main-panel__meta">
            {activeThread ? `${activeThread.timeline.length} turn${activeThread.timeline.length === 1 ? "" : "s"}` : activeProjectName}
          </p>
        </header>
        {lastError ? <ErrorState message={lastError} onDismiss={() => setLastError(null)} /> : null}
        {activeThread ? <RuntimeBanner runtime={activeRuntime} canRetry={Boolean(activeThread.retryableInput)} onReconnect={handleReconnect} onRetry={handleRetry} /> : null}
        <section className="timeline-panel" data-scroll-region="timeline">
          {!activeThreadId ? (
            <EmptyState title={t("chat.emptyTitle", { project: activeProjectName })} description={t("chat.emptyDescription")} />
          ) : isLoadingThread && !activeThread ? (
            <EmptyState title={t("chat.loadingTitle")} description={t("chat.loadingDescription")} />
          ) : (
            <>
              <ApprovalSheet request={activePendingRequest} isSubmitting={respondingRequestId === activePendingRequest?.requestId} onRespond={handleRespondToRequest} />
              <ChatTimeline timeline={activeThread?.timeline ?? []} onLayoutChange={setChatLayout} />
            </>
          )}
        </section>
        <div className="main-panel__composer" data-chat-bias={composerBias} data-chat-layout={composerLayout} data-stick-to-edge="bottom">
          <Composer value={composerText} disabled={isSubmitting} isStreaming={activeRuntime.turnState === "running"} onChange={updateComposerText} onSubmit={handleSubmit} onAbort={abortTurn} />
        </div>
      </main>
      <McpModal mcps={mcps} isOpen={showMcpModal} onClose={() => setShowMcpModal(false)} />
      <SkillsModal skills={skills} isOpen={showSkillsModal} onClose={() => setShowSkillsModal(false)} />
    </div>
  );
}
