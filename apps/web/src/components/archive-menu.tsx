import { useState, useRef, useEffect } from "react";
import { Archive, RotateCcw } from "lucide-react";
import type { ThreadSummary } from "../lib/api";
import { useI18n } from "../i18n/i18n";

type ArchiveMenuProps = {
  archivedThreads: ThreadSummary[];
  isLoading: boolean;
  onUnarchive: (threadId: string) => void;
};

export function ArchiveMenu({ archivedThreads, isLoading, onUnarchive }: ArchiveMenuProps) {
  const { t } = useI18n();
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
        aria-label={t("archive.label")}
        aria-expanded={isOpen}
      >
        <Archive size={15} aria-hidden="true" />
        <span className="archive-menu__label">{t("archive.trigger")}</span>
        {archivedThreads.length > 0 && (
          <span className="archive-menu__badge">{archivedThreads.length}</span>
        )}
      </button>

      {isOpen && (
        <div className="archive-menu__dropdown">
          <div className="archive-menu__header">
            <span className="archive-menu__title">{t("archive.label")}</span>
          </div>

          <div className="archive-menu__content">
            {isLoading ? (
              <div className="archive-menu__empty">{t("archive.loading")}</div>
            ) : archivedThreads.length === 0 ? (
              <div className="archive-menu__empty">{t("archive.empty")}</div>
            ) : (
              <div className="archive-menu__list">
                {archivedThreads.map((thread) => (
                  <div key={thread.threadId} className="archive-menu__item">
                    <div className="archive-menu__item-info">
                      <span className="archive-menu__item-title">
                        {thread.title ?? t("app.sidebar.untitled")}
                      </span>
                      <span className="archive-menu__item-preview">
                        {thread.preview || t("app.sidebar.noPreview")}
                      </span>
                    </div>
                    <button
                      className="archive-menu__item-restore"
                      onClick={() => {
                        onUnarchive(thread.threadId);
                        setIsOpen(false);
                      }}
                      title={t("archive.restore")}
                    >
                      <RotateCcw size={14} aria-hidden="true" />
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
