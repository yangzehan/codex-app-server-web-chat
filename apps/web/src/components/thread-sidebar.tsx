import type { ThreadSummary } from "../lib/api";

type ThreadSidebarProps = {
  threads: ThreadSummary[];
  activeThreadId: string | null;
  isLoading: boolean;
  onCreateThread(): void;
  onSelectThread(threadId: string): void;
};

export function ThreadSidebar({
  threads,
  activeThreadId,
  isLoading,
  onCreateThread,
  onSelectThread,
}: ThreadSidebarProps) {
  return (
    <aside className="thread-sidebar">
      <div className="thread-sidebar__header">
        <div>
          <p className="eyebrow">Codex App Server</p>
          <h1 className="thread-sidebar__title">Web Chat</h1>
        </div>
        <button className="thread-sidebar__action" type="button" onClick={onCreateThread}>
          New Thread
        </button>
      </div>
      <div className="thread-sidebar__list">
        {isLoading ? (
          <div className="thread-sidebar__empty">Loading threads…</div>
        ) : threads.length === 0 ? (
          <div className="thread-sidebar__empty">No threads yet.</div>
        ) : (
          threads.map((thread) => (
            <button
              key={thread.threadId}
              className={`thread-sidebar__row ${
                thread.threadId === activeThreadId ? "thread-sidebar__row--active" : ""
              }`}
              type="button"
              onClick={() => onSelectThread(thread.threadId)}
            >
              <span className="thread-sidebar__row-title">{thread.title ?? thread.threadId}</span>
              <span className="thread-sidebar__row-preview">{thread.preview || "No preview yet"}</span>
            </button>
          ))
        )}
      </div>
    </aside>
  );
}
