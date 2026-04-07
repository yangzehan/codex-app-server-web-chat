import {
  applyLiveUiEvent,
  type McpServerStatus,
  type SkillCwdEntry,
  type ThreadRuntimeState,
  type ThreadViewModel,
  type UiEvent,
} from "@codex-app-server-webchat/shared";
import { create } from "zustand";
import type { ThreadSummary } from "../lib/api";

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
  hydrateThreadIndex(threadIndex: ThreadSummary[]): void;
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
};

export const createSessionStore = () =>
  create<SessionState>((set) => ({
    threadIndex: [],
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
    hydrateThreadIndex(threadIndex) {
      set({ threadIndex });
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
  }));

export const useSessionStore = createSessionStore();
