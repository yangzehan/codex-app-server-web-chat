import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bot,
  ChevronDown,
  ChevronRight,
  Folder,
  Languages,
  MessageSquarePlus,
  MoreHorizontal,
  Plus,
  Search,
  Sparkles,
  Store,
  Trash2,
  Workflow,
} from "lucide-react";
import type { Project, ThreadSummary } from "../lib/api";
import { useI18n } from "../i18n/i18n";

type ThreadSidebarProps = {
  projects: Project[];
  quickThreads: ThreadSummary[];
  projectThreads: Record<string, ThreadSummary[]>;
  activeProjectId: string | null;
  activeThreadId: string | null;
  isLoading: boolean;
  onCreateThread(projectId?: string | null): void;
  onSelectProject(projectId: string | null): void;
  onSelectThread(threadId: string, projectId?: string | null): void;
  onArchiveThread(threadId: string): void;
  onCreateProject(path: string, name?: string | null): void;
  onRenameProject(projectId: string, name: string): void;
  onRemoveProject(projectId: string): void;
  onNavigate(path: string): void;
};

type SearchEntry = ThreadSummary & {
  groupName: string;
  projectId: string | null;
};

const MAX_THREAD_TITLE_LENGTH = 48;

function normalizeTitleText(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

export function getThreadDisplayTitle(thread: ThreadSummary): string {
  const rawTitle = normalizeTitleText(thread.title || thread.preview || "未命名");
  if (rawTitle.length <= MAX_THREAD_TITLE_LENGTH) {
    return rawTitle;
  }
  return `${rawTitle.slice(0, MAX_THREAD_TITLE_LENGTH - 3).trimEnd()}...`;
}

export function ThreadSidebar({
  projects,
  quickThreads,
  projectThreads,
  activeProjectId,
  activeThreadId,
  isLoading,
  onCreateThread,
  onSelectProject,
  onSelectThread,
  onArchiveThread,
  onCreateProject,
  onRenameProject,
  onRemoveProject,
  onNavigate,
}: ThreadSidebarProps) {
  const { locale, setLocale, t } = useI18n();
  const [openProjects, setOpenProjects] = useState<Set<string>>(() => new Set(["quick"]));
  const [searchOpen, setSearchOpen] = useState(false);
  const nextLocale = locale === "zh-CN" ? "en-US" : "zh-CN";
  const searchEntries = useMemo<SearchEntry[]>(() => {
    const entries: SearchEntry[] = quickThreads.map((thread) => ({ ...thread, groupName: t("app.nav.quickChat"), projectId: null }));
    for (const project of projects) {
      for (const thread of projectThreads[project.id] ?? []) {
        entries.push({ ...thread, groupName: project.name, projectId: project.id });
      }
    }
    return entries.sort((a, b) => b.updatedAt - a.updatedAt);
  }, [projectThreads, projects, quickThreads, t]);

  function toggleProject(projectId: string) {
    setOpenProjects((current) => {
      const next = new Set(current);
      if (next.has(projectId)) {
        next.delete(projectId);
      } else {
        next.add(projectId);
      }
      return next;
    });
  }

  function handleAddProject() {
    const projectPath = window.prompt("请输入项目绝对路径");
    if (!projectPath?.trim()) return;
    const fallbackName = projectPath.trim().split(/[\\/]+/).filter(Boolean).at(-1) ?? projectPath.trim();
    const name = window.prompt("项目名称", fallbackName);
    onCreateProject(projectPath.trim(), name?.trim() || null);
  }

  function handleRenameProject(project: Project) {
    const name = window.prompt("项目名称", project.name);
    if (name?.trim()) {
      onRenameProject(project.id, name.trim());
    }
  }

  return (
    <aside className="thread-shell-sidebar">
      <nav className="app-rail" aria-label={t("app.nav.main")}>
        <button className="app-rail__brand" type="button" aria-label={t("app.brand")} onClick={() => onNavigate("/")}>
          <Bot size={18} aria-hidden="true" />
          <span>Codex</span>
        </button>
        <button className="app-rail__item app-rail__item--active" type="button" aria-label={t("app.nav.quickChat")} onClick={() => onSelectProject(null)}>
          <MessageSquarePlus size={17} aria-hidden="true" />
          <span>{t("app.nav.quickChat")}</span>
        </button>
        <button className="app-rail__item" type="button" aria-label="搜索线程" onClick={() => setSearchOpen(true)}>
          <Search size={17} aria-hidden="true" />
          <span>搜索线程</span>
        </button>
        <button className="app-rail__item" type="button" aria-label="插件市场" onClick={() => onNavigate("/plugins")}>
          <Store size={17} aria-hidden="true" />
          <span>插件市场</span>
        </button>
        <button className="app-rail__item" type="button" aria-label="MCP 管理" onClick={() => onNavigate("/mcp")}>
          <Workflow size={17} aria-hidden="true" />
          <span>MCP 管理</span>
        </button>
        <button className="app-rail__item" type="button" aria-label="Skills 管理" onClick={() => onNavigate("/skills")}>
          <Sparkles size={17} aria-hidden="true" />
          <span>Skills 管理</span>
        </button>
        <button className="app-rail__item app-rail__item--bottom" type="button" aria-label={t("app.nav.languageToEnglish")} onClick={() => setLocale(nextLocale)}>
          <Languages size={17} aria-hidden="true" />
          <span>{locale === "zh-CN" ? "EN" : "中"}</span>
        </button>
        <button className="app-rail__item" type="button" aria-label={t("app.nav.settings")} onClick={() => onNavigate("/config")}>
          <span>设置</span>
        </button>
      </nav>

      <div className="thread-sidebar">
        <div className="thread-sidebar__header">
          <div>
            <p className="eyebrow">Workspace</p>
            <h1 className="thread-sidebar__title">项目</h1>
          </div>
          <button className="thread-sidebar__icon-action" type="button" onClick={handleAddProject} aria-label="新增项目" title="新增项目">
            <Plus size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="thread-sidebar__list">
          <ProjectGroup
            id="quick"
            name={t("app.nav.quickChat")}
            threads={quickThreads}
            activeThreadId={activeThreadId}
            isOpen={openProjects.has("quick")}
            isActive={activeProjectId === null}
            isLoading={isLoading}
            onToggle={() => toggleProject("quick")}
            onSelectProject={() => onSelectProject(null)}
            onCreateThread={() => onCreateThread(null)}
            onSelectThread={(threadId) => onSelectThread(threadId, null)}
            onArchiveThread={onArchiveThread}
          />

          {projects.map((project) => (
            <ProjectGroup
              key={project.id}
              id={project.id}
              name={project.name}
              threads={projectThreads[project.id] ?? []}
              activeThreadId={activeThreadId}
              isOpen={openProjects.has(project.id)}
              isActive={activeProjectId === project.id}
              isLoading={isLoading}
              onToggle={() => toggleProject(project.id)}
              onSelectProject={() => onSelectProject(project.id)}
              onCreateThread={() => onCreateThread(project.id)}
              onSelectThread={(threadId) => onSelectThread(threadId, project.id)}
              onArchiveThread={onArchiveThread}
              onRename={() => handleRenameProject(project)}
              onRemove={() => onRemoveProject(project.id)}
            />
          ))}
        </div>
      </div>

      {searchOpen ? (
        <ThreadSearchDialog
          entries={searchEntries}
          onClose={() => setSearchOpen(false)}
          onSelect={(entry) => {
            setOpenProjects((current) => new Set([...current, entry.projectId ?? "quick"]));
            onSelectThread(entry.threadId, entry.projectId);
            setSearchOpen(false);
          }}
        />
      ) : null}
    </aside>
  );
}

type ProjectGroupProps = {
  id: string;
  name: string;
  threads: ThreadSummary[];
  activeThreadId: string | null;
  isOpen: boolean;
  isActive: boolean;
  isLoading: boolean;
  onToggle(): void;
  onSelectProject(): void;
  onCreateThread(): void;
  onSelectThread(threadId: string): void;
  onArchiveThread(threadId: string): void;
  onRename?(): void;
  onRemove?(): void;
};

function ProjectGroup({
  name,
  threads,
  activeThreadId,
  isOpen,
  isActive,
  isLoading,
  onToggle,
  onSelectProject,
  onCreateThread,
  onSelectThread,
  onArchiveThread,
  onRename,
  onRemove,
}: ProjectGroupProps) {
  function handleToggle() {
    onSelectProject();
    onToggle();
  }

  return (
    <section className={`project-group ${isActive ? "project-group--active" : ""}`}>
      <div className="project-group__header">
        <button className="project-group__toggle" type="button" onClick={handleToggle} aria-label={name}>
          {isOpen ? <ChevronDown size={15} aria-hidden="true" /> : <ChevronRight size={15} aria-hidden="true" />}
          <Folder size={15} aria-hidden="true" />
          <span>{name}</span>
        </button>
        <div className="project-group__actions">
          <button className="project-group__action" type="button" onClick={onCreateThread} aria-label={`新建 ${name} 对话`}>
            <Plus size={14} aria-hidden="true" />
          </button>
          {onRename || onRemove ? <ProjectMenu onRename={onRename} onRemove={onRemove} /> : null}
        </div>
      </div>
      {isOpen ? (
        <div className="project-group__threads" onFocus={onSelectProject} onMouseEnter={onSelectProject}>
          {isLoading && threads.length === 0 ? (
            <div className="thread-sidebar__empty">正在加载对话...</div>
          ) : threads.length === 0 ? (
            <div className="thread-sidebar__empty">暂无聊天</div>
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
      ) : null}
    </section>
  );
}

function ProjectMenu({ onRename, onRemove }: { onRename?(): void; onRemove?(): void }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  return (
    <div className="thread-sidebar__row-menu" ref={menuRef}>
      <button className="project-group__action" type="button" onClick={() => setOpen((value) => !value)} aria-label="项目选项">
        <MoreHorizontal size={14} aria-hidden="true" />
      </button>
      {open ? (
        <div className="thread-sidebar__row-dropdown">
          {onRename ? (
            <button className="thread-sidebar__row-dropdown-item" type="button" onClick={() => { onRename(); setOpen(false); }}>
              重命名项目
            </button>
          ) : null}
          {onRemove ? (
            <button className="thread-sidebar__row-dropdown-item thread-sidebar__row-dropdown-item--destructive" type="button" onClick={() => { onRemove(); setOpen(false); }}>
              <Trash2 size={14} aria-hidden="true" />
              移除项目
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function ThreadRow({ thread, isActive, onSelect, onArchive }: { thread: ThreadSummary; isActive: boolean; onSelect(): void; onArchive(): void }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const title = getThreadDisplayTitle(thread);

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
    <div className={`thread-sidebar__row ${isActive ? "thread-sidebar__row--active" : ""}`} data-thread-id={thread.threadId}>
      <button className="thread-sidebar__row-main" type="button" onClick={onSelect}>
        <span className="thread-sidebar__row-title">{title}</span>
        <span className="thread-sidebar__row-preview">{thread.preview || "暂无预览"}</span>
      </button>
      <div className="thread-sidebar__row-menu" ref={menuRef}>
        <button className="thread-sidebar__row-menu-button" type="button" onClick={(event) => { event.stopPropagation(); setMenuOpen(!menuOpen); }} aria-label="对话选项">
          <MoreHorizontal size={15} aria-hidden="true" />
        </button>
        {menuOpen ? (
          <div className="thread-sidebar__row-dropdown">
            <button className="thread-sidebar__row-dropdown-item thread-sidebar__row-dropdown-item--destructive" type="button" onClick={() => { onArchive(); setMenuOpen(false); }}>
              归档对话
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function ThreadSearchDialog({ entries, onClose, onSelect }: { entries: SearchEntry[]; onClose(): void; onSelect(entry: SearchEntry): void }) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return entries.filter((entry) => getThreadDisplayTitle(entry).toLowerCase().includes(normalized));
  }, [entries, query]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      onClose();
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => Math.min(index + 1, Math.max(filtered.length - 1, 0)));
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, 0));
      return;
    }
    if (event.key === "Enter" && filtered[activeIndex]) {
      event.preventDefault();
      onSelect(filtered[activeIndex]);
    }
  }

  return (
    <div className="thread-search-overlay" role="dialog" aria-modal="true" aria-label="搜索线程" onKeyDown={handleKeyDown}>
      <div className="thread-search">
        <div className="thread-search__input-row">
          <Search size={18} aria-hidden="true" />
          <input ref={inputRef} className="thread-search__input" value={query} placeholder="搜索标题关键字" onChange={(event) => setQuery(event.target.value)} />
        </div>
        <div className="thread-search__results">
          {filtered.length === 0 ? (
            <div className="thread-search__empty">没有匹配的线程</div>
          ) : (
            filtered.map((entry, index) => (
              <button key={entry.threadId} className={`thread-search__result ${index === activeIndex ? "thread-search__result--active" : ""}`} type="button" onMouseEnter={() => setActiveIndex(index)} onClick={() => onSelect(entry)}>
                <span className="thread-search__title">{getThreadDisplayTitle(entry)}</span>
                <span className="thread-search__meta">{entry.groupName}</span>
              </button>
            ))
          )}
        </div>
        <div className="thread-search__footer">Enter 打开，Esc 关闭</div>
      </div>
    </div>
  );
}
