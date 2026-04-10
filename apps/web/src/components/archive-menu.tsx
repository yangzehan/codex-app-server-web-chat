import { useState, useRef, useEffect } from "react";
import type { ThreadSummary } from "../lib/api";

type ArchiveMenuProps = {
  archivedThreads: ThreadSummary[];
  isLoading: boolean;
  onUnarchive: (threadId: string) => void;
};

export function ArchiveMenu({ archivedThreads, isLoading, onUnarchive }: ArchiveMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menu when clicking outside
  useEffect(() => {
    if (!isOpen) return;

    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  return (
    <div className="archive-menu" ref={menuRef}>
      <button
        className="archive-menu__trigger"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Archived threads"
        aria-expanded={isOpen}
      >
        <span className="archive-menu__icon">📦</span>
        <span className="archive-menu__label">Archive</span>
        {archivedThreads.length > 0 && (
          <span className="archive-menu__badge">{archivedThreads.length}</span>
        )}
      </button>

      {isOpen && (
        <div className="archive-menu__dropdown">
          <div className="archive-menu__header">
            <span className="archive-menu__title">Archived Threads</span>
          </div>

          <div className="archive-menu__content">
            {isLoading ? (
              <div className="archive-menu__empty">Loading...</div>
            ) : archivedThreads.length === 0 ? (
              <div className="archive-menu__empty">No archived threads</div>
            ) : (
              <div className="archive-menu__list">
                {archivedThreads.map((thread) => (
                  <div key={thread.threadId} className="archive-menu__item">
                    <div className="archive-menu__item-info">
                      <span className="archive-menu__item-title">
                        {thread.title ?? "Untitled"}
                      </span>
                      <span className="archive-menu__item-preview">
                        {thread.preview || "No preview"}
                      </span>
                    </div>
                    <button
                      className="archive-menu__item-restore"
                      onClick={() => {
                        onUnarchive(thread.threadId);
                        setIsOpen(false);
                      }}
                      title="Restore thread"
                    >
                      ↩
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
