import {
  applyLiveUiEvent,
  type McpServerStatus,
  type PluginDetail,
  type SkillCwdEntry,
  type ThreadRuntimeState,
  type ThreadViewModel,
  type UiEvent,
} from "@codex-app-server-webchat/shared";
import { create } from "zustand";
import type { ThreadSummary } from "../lib/api";
import { archiveThread as apiArchiveThread, readPlugin, unarchiveThread as apiUnarchiveThread } from "../lib/api";

export interface Plugin {
  id: string;
  marketplaceName: string;
  marketplacePath: string;
  name: string;
  summary: { name: string; description: string | null };
  skills: Array<{ name: string }>;
  isInstalled: boolean;
  enabled: boolean;
  installPolicy: string;
  source: { type: string; path?: string };
}

function createDefaultRuntime(): ThreadRuntimeState {
  return {
    connection: "idle",
    turnState: "idle",
    pendingRequests: [],
    lastError: null,
    lastEventAt: null,
  };
}

function createEmptyThread(threadId: string): ThreadViewModel {
  return {
    threadId,
    timeline: [],
    runtime: createDefaultRuntime(),
    draftInput: null,
    retryableInput: null,
  };
}

type SessionState = {
  threadIndex: ThreadSummary[];
  archivedThreads: ThreadSummary[];
  activeThreadId: string | null;
  threadDetails: Record<string, ThreadViewModel>;
  composerText: string;
  lastError: string | null;
  isLoadingThreads: boolean;
  isLoadingThread: boolean;
  isSubmitting: boolean;
  skills: SkillCwdEntry[];
  skillsLoading: boolean;
  skillsError: string | null;
  fetchSkills(): Promise<void>;
  fetchSkillContent(path: string): Promise<string>;
  mcps: McpServerStatus[];
  mcpsLoading: boolean;
  mcpsError: string | null;
  fetchMcps(): Promise<void>;
  plugins: Plugin[];
  pluginsLoading: boolean;
  pluginsError: string | null;
  pluginDetail: PluginDetail | null;
  fetchPlugins(): Promise<void>;
  fetchPluginDetail(marketplaceName: string, pluginName: string, marketplacePath: string): Promise<PluginDetail>;
  clearPluginDetail(): void;
  installPlugin(marketplaceName: string, marketplacePath: string, pluginName: string, pluginId: string): Promise<void>;
  uninstallPlugin(marketplaceName: string, marketplacePath: string, pluginId: string): Promise<void>;
  installedPlugins: Set<string>;
  setPluginInstalled(pluginId: string, installed: boolean): void;
  hydrateThreadIndex(threadIndex: ThreadSummary[]): void;
  hydrateArchivedThreadIndex(threads: ThreadSummary[]): void;
  upsertThreadSummary(thread: ThreadSummary): void;
  setActiveThreadId(threadId: string | null): void;
  setThreadDetail(threadId: string, thread: ThreadViewModel): void;
  ensureThreadDetail(threadId: string): void;
  applyEvent(event: UiEvent): void;
  patchThreadRuntime(threadId: string, runtime: Partial<ThreadRuntimeState>): void;
  updateComposerText(value: string): void;
  setLastError(message: string | null): void;
  setLoadingThreads(value: boolean): void;
  setLoadingThread(value: boolean): void;
  setSubmitting(value: boolean): void;
  abortTurn(): Promise<void>;
  archiveThread(threadId: string): Promise<void>;
  unarchiveThread(threadId: string): Promise<void>;
};

export const createSessionStore = () =>
  create<SessionState>((set, get) => ({
    threadIndex: [],
    archivedThreads: [],
    activeThreadId: null,
    threadDetails: {},
    composerText: "",
    lastError: null,
    isLoadingThreads: false,
    isLoadingThread: false,
    isSubmitting: false,
    skills: [],
    skillsLoading: false,
    skillsError: null,
    mcps: [],
    mcpsLoading: false,
    mcpsError: null,
    plugins: [],
    pluginsLoading: false,
    pluginsError: null,
    pluginDetail: null,
    installedPlugins: new Set<string>(),
    async fetchSkills() {
      set({ skillsLoading: true, skillsError: null });
      try {
        const { fetchSkills: apiFetchSkills } = await import("../lib/api");
        const response = await apiFetchSkills();
        const data = (response as { data?: SkillCwdEntry[] }).data ?? [];
        set({ skills: data, skillsLoading: false });
      } catch (error) {
        set({
          skillsError: error instanceof Error ? error.message : "Failed to fetch skills",
          skillsLoading: false,
        });
      }
    },
    async fetchSkillContent(path: string) {
      const { fetchSkillContent: apiFetchSkillContent } = await import("../lib/api");
      return apiFetchSkillContent(path);
    },
    async fetchMcps() {
      set({ mcpsLoading: true, mcpsError: null });
      try {
        const { fetchMcpList } = await import("../lib/api");
        const data = await fetchMcpList();
        set({ mcps: data, mcpsLoading: false });
      } catch (error) {
        set({
          mcpsError: error instanceof Error ? error.message : "Failed to fetch MCP servers",
          mcpsLoading: false,
        });
      }
    },
    async fetchPlugins() {
      set({ pluginsLoading: true, pluginsError: null });
      try {
        const { listPlugins } = await import("../lib/api");
        const response = await listPlugins() as { marketplaces?: Array<{
          name: string;
          path: string;
          interface?: { displayName?: string };
          plugins?: Array<{
            id: string;
            name: string;
            source?: { type?: string; path?: string };
            installed?: boolean;
            enabled?: boolean;
            installPolicy?: string;
            interface?: { displayName?: string; shortDescription?: string; longDescription?: string };
          }>;
        }> };

        const plugins: Plugin[] = [];
        for (const marketplace of response.marketplaces ?? []) {
          for (const plugin of marketplace.plugins ?? []) {
            plugins.push({
              id: plugin.id ?? plugin.name,
              marketplaceName: marketplace.name,
              marketplacePath: marketplace.path,
              name: plugin.name,
              summary: {
                name: plugin.interface?.displayName ?? plugin.name,
                description: plugin.interface?.shortDescription ?? plugin.interface?.longDescription ?? null,
              },
              skills: [],
              isInstalled: plugin.installed ?? false,
              enabled: plugin.enabled ?? false,
              installPolicy: plugin.installPolicy ?? "AVAILABLE",
              source: { type: plugin.source?.type ?? "unknown", path: plugin.source?.path },
            });
          }
        }

        const installed = new Set(plugins.filter((p) => p.isInstalled).map((p) => p.id));
        set({ plugins, installedPlugins: installed, pluginsLoading: false });
      } catch (error) {
        set({
          pluginsError: error instanceof Error ? error.message : "Failed to fetch plugins",
          pluginsLoading: false,
        });
      }
    },
    async fetchPluginDetail(marketplaceName: string, pluginName: string, marketplacePath: string): Promise<PluginDetail> {
      const response = await readPlugin(marketplaceName, pluginName, marketplacePath);
      this.pluginDetail = response as PluginDetail;
      return this.pluginDetail;
    },
    clearPluginDetail() {
      this.pluginDetail = null;
    },
    async installPlugin(marketplaceName: string, marketplacePath: string, pluginName: string, pluginId: string) {
      const { installPlugin: apiInstallPlugin } = await import("../lib/api");
      await apiInstallPlugin(marketplaceName, marketplacePath, pluginName);
      set((state) => ({
        installedPlugins: new Set([...state.installedPlugins, pluginId]),
      }));
    },
    async uninstallPlugin(marketplaceName: string, marketplacePath: string, pluginId: string) {
      const { uninstallPlugin: apiUninstallPlugin } = await import("../lib/api");
      await apiUninstallPlugin(marketplaceName, marketplacePath, pluginId);
      set((state) => {
        const next = new Set(state.installedPlugins);
        next.delete(pluginId);
        return { installedPlugins: next };
      });
    },
    setPluginInstalled(pluginId: string, installed: boolean) {
      set((state) => {
        const next = new Set(state.installedPlugins);
        if (installed) {
          next.add(pluginId);
        } else {
          next.delete(pluginId);
        }
        return { installedPlugins: next };
      });
    },
    hydrateThreadIndex(threadIndex) {
      set({ threadIndex });
    },
    hydrateArchivedThreadIndex(threads) {
      set({ archivedThreads: threads });
    },
    upsertThreadSummary(thread) {
      set((state) => {
        const next = state.threadIndex.filter((entry) => entry.threadId !== thread.threadId);
        return { threadIndex: [thread, ...next] };
      });
    },
    setActiveThreadId(threadId) {
      set({ activeThreadId: threadId });
    },
    setThreadDetail(threadId, thread) {
      set((state) => ({
        threadDetails: {
          ...state.threadDetails,
          [threadId]: thread,
        },
      }));
    },
    ensureThreadDetail(threadId) {
      set((state) => {
        if (state.threadDetails[threadId]) {
          return state;
        }

        return {
          threadDetails: {
            ...state.threadDetails,
            [threadId]: createEmptyThread(threadId),
          },
        };
      });
    },
    applyEvent(event) {
      set((state) => {
        const existing = state.threadDetails[event.threadId] ?? createEmptyThread(event.threadId);

        return {
          threadDetails: {
            ...state.threadDetails,
            [event.threadId]: applyLiveUiEvent(existing, event),
          },
        };
      });
    },
    patchThreadRuntime(threadId, runtime) {
      set((state) => {
        const existing = state.threadDetails[threadId] ?? createEmptyThread(threadId);
        return {
          threadDetails: {
            ...state.threadDetails,
            [threadId]: {
              ...existing,
              runtime: {
                ...existing.runtime,
                ...runtime,
              },
            },
          },
        };
      });
    },
    updateComposerText(value) {
      set({ composerText: value });
    },
    setLastError(message) {
      set({ lastError: message });
    },
    setLoadingThreads(value) {
      set({ isLoadingThreads: value });
    },
    setLoadingThread(value) {
      set({ isLoadingThread: value });
    },
    setSubmitting(value) {
      set({ isSubmitting: value });
    },
    abortTurn: async () => {
      const { abortTurn: apiAbortTurn } = await import("../lib/api");
      const threadId = get().activeThreadId;
      if (!threadId) return;
      try {
        await apiAbortTurn(threadId);
      } catch {
        // Ignore abort errors - the turn may have already completed
      }
      // Update runtime state to idle so UI resets immediately
      const state = get();
      const thread = state.threadDetails[threadId];
      if (thread) {
        set({
          isSubmitting: false,
          threadDetails: {
            ...state.threadDetails,
            [threadId]: {
              ...thread,
              runtime: {
                ...thread.runtime,
                turnState: "idle",
              },
            },
          },
        });
      } else {
        set({ isSubmitting: false });
      }
    },
    archiveThread: async (threadId: string) => {
      await apiArchiveThread(threadId);
      // Remove from thread index
      set((state) => ({
        threadIndex: state.threadIndex.filter((t) => t.threadId !== threadId),
        // If archiving the active thread, clear it
        activeThreadId: state.activeThreadId === threadId ? null : state.activeThreadId,
      }));
    },
    unarchiveThread: async (threadId: string) => {
      await apiUnarchiveThread(threadId);
      // Remove from archived threads and add back to thread index
      set((state) => {
        const thread = state.archivedThreads.find((t) => t.threadId === threadId);
        if (!thread) return state;
        return {
          archivedThreads: state.archivedThreads.filter((t) => t.threadId !== threadId),
          threadIndex: [thread, ...state.threadIndex],
        };
      });
    },
  }));

export const useSessionStore = createSessionStore();
