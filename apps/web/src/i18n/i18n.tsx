import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

export type Locale = "zh-CN" | "en-US";

export const LOCALE_STORAGE_KEY = "codex-webchat-locale";

const dictionaries = {
  "zh-CN": {
    "app.brand": "Codex",
    "app.project": "mcp hub-tools",
    "app.nav.main": "主导航",
    "app.nav.quickChat": "快速对话",
    "app.nav.search": "搜索",
    "app.nav.plugins": "插件",
    "app.nav.automation": "自动化",
    "app.nav.account": "账号",
    "app.nav.config": "配置",
    "app.nav.settings": "设置",
    "app.nav.languageToEnglish": "切换到 English",
    "app.sidebar.projects": "项目",
    "app.sidebar.chats": "对话",
    "app.sidebar.noChats": "暂无聊天",
    "app.sidebar.loadingChats": "正在加载对话...",
    "app.sidebar.newThread": "新建对话",
    "app.sidebar.threadOptions": "对话选项",
    "app.sidebar.archiveThread": "归档对话",
    "app.sidebar.noPreview": "暂无预览",
    "app.sidebar.untitled": "未命名",
    "app.header.menu": "菜单",
    "chat.workspace": "工作区",
    "chat.titleFallback": "Web Chat",
    "chat.emptyTitle": "我们该在 {project} 中做什么？",
    "chat.emptyDescription": "选择一个对话继续，或直接输入内容开始新任务。",
    "chat.loadingTitle": "正在加载对话",
    "chat.loadingDescription": "正在获取所选对话的最新历史。",
    "composer.placeholder": "问 Codex 任何事。输入 @ 使用插件或提及文件",
    "composer.commandsHeader": "命令与技能",
    "composer.permission": "默认权限",
    "composer.model": "5.4 超高",
    "composer.hintIdle": "Enter 发送，Shift + Enter 换行，输入 / 使用技能。",
    "composer.hintRunning": "按 ESC 或点击停止来取消。",
    "composer.send": "发送",
    "composer.stop": "停止",
    "runtime.disconnected": "已断开连接",
    "runtime.reconnecting": "正在重新连接",
    "runtime.reconnect": "重新连接",
    "runtime.waitingApproval": "等待批准",
    "runtime.failed": "失败",
    "runtime.retryLastInput": "重试上次输入",
    "runtime.running": "运行中",
    "archive.trigger": "归档",
    "archive.label": "归档对话",
    "archive.loading": "正在加载...",
    "archive.empty": "暂无归档对话",
    "archive.restore": "恢复对话",
    "page.loading": "正在加载...",
    "page.back": "返回",
    "page.mcp": "MCP 服务器",
    "page.skills": "技能",
    "page.plugins": "插件",
    "page.account": "账号",
    "page.config": "配置",
    "page.logs": "日志",
    "page.searchMcp": "搜索 MCP 服务器...",
    "page.searchSkills": "搜索技能...",
    "page.searchPlugins": "搜索插件...",
    "page.noMcp": "暂无可用 MCP 服务器",
    "page.noSkills": "暂无可用技能",
    "page.noPlugins": "暂无插件",
    "page.loadingConfig": "正在加载配置...",
    "page.loadingAccount": "正在加载账号...",
    "page.loginChatGpt": "使用 ChatGPT 登录",
    "page.processing": "处理中...",
    "page.install": "安装",
    "page.uninstall": "卸载",
    "approval.title": "等待批准",
    "approval.requestId": "请求 ID",
    "approval.command": "命令",
    "approval.workingDir": "工作目录",
    "approval.fileChanges": "文件变更",
    "approval.request": "请求",
    "approval.permissionsChange": "权限变更",
    "approval.decline": "拒绝",
    "approval.declineWithInput": "拒绝并输入",
    "approval.cancel": "取消",
    "approval.accept": "审批通过",
    "approval.acceptForSession": "本次会话接受",
    "approval.declineInputLabel": "请输入拒绝原因：",
    "approval.declineInputPlaceholder": "输入你的回复内容...",
    "approval.confirmDecline": "确认发送",
    "approval.stopConversation": "停止对话",
    // 新增审批选项
    "approval.option1": "审批通过",
    "approval.option1Desc": "一次性批准当前请求",
    "approval.option2": "本次会话接受",
    "approval.option2Desc": "相同请求不再审批",
    "approval.option3": "拒绝并停止",
    "approval.option3Desc": "拒绝并终止对话",
    "approval.option4": "拒绝并回复",
    "approval.option4Desc": "拒绝但可继续对话",
  },
  "en-US": {
    "app.brand": "Codex",
    "app.project": "mcp hub-tools",
    "app.nav.main": "Main navigation",
    "app.nav.quickChat": "Quick chat",
    "app.nav.search": "Search",
    "app.nav.plugins": "Plugins",
    "app.nav.automation": "Automation",
    "app.nav.account": "Account",
    "app.nav.config": "Config",
    "app.nav.settings": "Settings",
    "app.nav.languageToEnglish": "Switch to Chinese",
    "app.sidebar.projects": "Projects",
    "app.sidebar.chats": "Chats",
    "app.sidebar.noChats": "No chats yet",
    "app.sidebar.loadingChats": "Loading chats...",
    "app.sidebar.newThread": "New chat",
    "app.sidebar.threadOptions": "Thread options",
    "app.sidebar.archiveThread": "Archive thread",
    "app.sidebar.noPreview": "No preview yet",
    "app.sidebar.untitled": "Untitled",
    "app.header.menu": "Menu",
    "chat.workspace": "Workspace",
    "chat.titleFallback": "Web Chat",
    "chat.emptyTitle": "What should we do in {project}?",
    "chat.emptyDescription": "Select a chat to continue, or type below to start a new task.",
    "chat.loadingTitle": "Loading thread",
    "chat.loadingDescription": "Fetching the latest history for the selected thread.",
    "composer.placeholder": "Ask Codex anything. Type @ to use plugins or mention files",
    "composer.commandsHeader": "Commands & Skills",
    "composer.permission": "Default access",
    "composer.model": "5.4 High",
    "composer.hintIdle": "Enter to send. Shift + Enter for a new line. Type / for skills.",
    "composer.hintRunning": "Press ESC or click Stop to cancel.",
    "composer.send": "Send",
    "composer.stop": "Stop",
    "runtime.disconnected": "Disconnected",
    "runtime.reconnecting": "Reconnecting",
    "runtime.reconnect": "Reconnect",
    "runtime.waitingApproval": "Waiting for approval",
    "runtime.failed": "Failed",
    "runtime.retryLastInput": "Retry last input",
    "runtime.running": "Running",
    "archive.trigger": "Archive",
    "archive.label": "Archived threads",
    "archive.loading": "Loading...",
    "archive.empty": "No archived threads",
    "archive.restore": "Restore thread",
    "page.loading": "Loading...",
    "page.back": "Back",
    "page.mcp": "MCP Servers",
    "page.skills": "Skills",
    "page.plugins": "Plugins",
    "page.account": "Account",
    "page.config": "Config",
    "page.logs": "Logs",
    "page.searchMcp": "Search MCP servers...",
    "page.searchSkills": "Search skills...",
    "page.searchPlugins": "Search plugins...",
    "page.noMcp": "No MCP servers available",
    "page.noSkills": "No skills available",
    "page.noPlugins": "No plugins found",
    "page.loadingConfig": "Loading config...",
    "page.loadingAccount": "Loading account...",
    "page.loginChatGpt": "Login with ChatGPT",
    "page.processing": "Processing...",
    "page.install": "Install",
    "page.uninstall": "Uninstall",
    "approval.title": "Waiting for approval",
    "approval.requestId": "Request ID",
    "approval.command": "Command",
    "approval.workingDir": "Working directory",
    "approval.fileChanges": "File changes",
    "approval.request": "Request",
    "approval.permissionsChange": "Permissions change",
    "approval.decline": "Decline",
    "approval.declineWithInput": "Decline & Reply",
    "approval.cancel": "Cancel",
    "approval.accept": "Accept",
    "approval.acceptForSession": "Accept for Session",
    "approval.declineInputLabel": "Enter your reply:",
    "approval.declineInputPlaceholder": "Type your response...",
    "approval.confirmDecline": "Send",
    "approval.stopConversation": "Stop conversation",
    // New approval options
    "approval.option1": "Accept",
    "approval.option1Desc": "Accept this request once",
    "approval.option2": "Accept for Session",
    "approval.option2Desc": "Don't prompt for similar requests",
    "approval.option3": "Decline & Stop",
    "approval.option3Desc": "Decline and end conversation",
    "approval.option4": "Decline & Reply",
    "approval.option4Desc": "Decline but allow continuation",
  },
} as const;

export type I18nKey = keyof typeof dictionaries["zh-CN"];

type I18nContextValue = {
  locale: Locale;
  setLocale(locale: Locale): void;
  t(key: I18nKey, vars?: Record<string, string | number>): string;
};

const I18nContext = createContext<I18nContextValue | null>(null);

function readInitialLocale(): Locale {
  if (typeof window === "undefined") {
    return "zh-CN";
  }
  const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
  return stored === "en-US" || stored === "zh-CN" ? stored : "zh-CN";
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(readInitialLocale);

  const value = useMemo<I18nContextValue>(() => {
    const setLocale = (nextLocale: Locale) => {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, nextLocale);
      setLocaleState(nextLocale);
    };

    const t = (key: I18nKey, vars?: Record<string, string | number>) => {
      let message: string = dictionaries[locale][key] ?? dictionaries["zh-CN"][key] ?? key;
      if (!vars) {
        return message;
      }
      for (const [name, replacement] of Object.entries(vars)) {
        message = message.replaceAll(`{${name}}`, String(replacement));
      }
      return message;
    };

    return { locale, setLocale, t };
  }, [locale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const value = useContext(I18nContext);
  if (!value) {
    throw new Error("useI18n must be used within I18nProvider");
  }
  return value;
}
