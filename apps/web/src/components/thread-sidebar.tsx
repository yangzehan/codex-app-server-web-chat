import { useState, useRef, useEffect } from "react";
import type { ThreadSummary } from "../lib/api";

type ThreadSidebarProps = {
  threads: ThreadSummary[];
  activeThreadId: string | null;
  isLoading: boolean;
  onCreateThread(): void;
  onSelectThread(threadId: string): void;
  onArchiveThread(threadId: string): void;
};

export function ThreadSidebar({
  threads,
  activeThreadId,
  isLoading,
  onCreateThread,
  onSelectThread,
  onArchiveThread,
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
            <ThreadRow
              key={thread.threadId}
              thread={thread}
              isActive={thread.threadId === activeThreadId}
              onSelect={() => onSelectThread(thread.threadId)}
              onArchive={() => onArchiveThread(thread.threadId)}
            />
          ))
        )}
      </div>
    </aside>
  );
}

type ThreadRowProps = {
  thread: ThreadSummary;
  isActive: boolean;
  onSelect(): void;
  onArchive(): void;
};

function ThreadRow({ thread, isActive, onSelect, onArchive }: ThreadRowProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menu when clicking outside
  useEffect(() => {
    if (!menuOpen) return;

    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [menuOpen]);

  return (
    <div className={`thread-sidebar__row ${isActive ? "thread-sidebar__row--active" : ""}`}>
      <button
        className="thread-sidebar__row-main"
        type="button"
        onClick={onSelect}
      >
        <span className="thread-sidebar__row-title">{thread.title ?? thread.threadId}</span>
        <span className="thread-sidebar__row-preview">{thread.preview || "No preview yet"}</span>
      </button>
      <div className="thread-sidebar__row-menu" ref={menuRef}>
        <button
          className="thread-sidebar__row-menu-button"
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setMenuOpen(!menuOpen);
          }}
          aria-label="Thread options"
        >
          ⋮
        </button>
        {menuOpen && (
          <div className="thread-sidebar__row-dropdown">
            <button
              className="thread-sidebar__row-dropdown-item thread-sidebar__row-dropdown-item--destructive"
              type="button"
              onClick={() => {
                onArchive();
                setMenuOpen(false);
              }}
            >
              Archive thread
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
