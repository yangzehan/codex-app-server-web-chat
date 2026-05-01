import { Bot, MessageSquarePlus, Plug, Search, Settings, SlidersHorizontal, UserCircle, Workflow } from "lucide-react";
import { useI18n } from "../i18n/i18n";

type AppRailProps = {
  onNavigate(path: string): void;
};

export function AppRail({ onNavigate }: AppRailProps) {
  const { locale, setLocale, t } = useI18n();
  const nextLocale = locale === "zh-CN" ? "en-US" : "zh-CN";

  return (
    <aside className="app-rail">
      <div className="app-rail__top">
        <button className="app-rail__brand" type="button" aria-label={t("app.brand")} onClick={() => onNavigate("/")}>
          <Bot size={18} aria-hidden="true" />
        </button>
        <nav className="app-rail__nav" aria-label={t("app.nav.main")}>
          <button className="app-rail__item app-rail__item--active" type="button" aria-label={t("app.nav.quickChat")} title={t("app.nav.quickChat")} onClick={() => onNavigate("/")}>
            <MessageSquarePlus size={18} aria-hidden="true" />
          </button>
          <button className="app-rail__item" type="button" aria-label={t("app.nav.search")} title={t("app.nav.search")}>
            <Search size={18} aria-hidden="true" />
          </button>
          <button className="app-rail__item" type="button" aria-label={t("app.nav.plugins")} title={t("app.nav.plugins")} onClick={() => onNavigate("/plugins")}>
            <Plug size={18} aria-hidden="true" />
          </button>
          <button className="app-rail__item" type="button" aria-label={t("app.nav.automation")} title={t("app.nav.automation")} onClick={() => onNavigate("/mcp")}>
            <Workflow size={18} aria-hidden="true" />
          </button>
        </nav>
      </div>
      <div className="app-rail__bottom">
        <button className="app-rail__item" type="button" aria-label={t("app.nav.account")} title={t("app.nav.account")} onClick={() => onNavigate("/account")}>
          <UserCircle size={18} aria-hidden="true" />
        </button>
        <button className="app-rail__item" type="button" aria-label={t("app.nav.config")} title={t("app.nav.config")} onClick={() => onNavigate("/config")}>
          <SlidersHorizontal size={18} aria-hidden="true" />
        </button>
        <button className="app-rail__item" type="button" aria-label={t("app.nav.languageToEnglish")} title={t("app.nav.languageToEnglish")} onClick={() => setLocale(nextLocale)}>
          <span aria-hidden="true">{locale === "zh-CN" ? "EN" : "中"}</span>
        </button>
        <button className="app-rail__item" type="button" aria-label={t("app.nav.settings")} title={t("app.nav.settings")} onClick={() => onNavigate("/config")}>
          <Settings size={18} aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
