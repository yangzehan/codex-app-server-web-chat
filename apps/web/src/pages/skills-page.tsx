import { useEffect, useState, useMemo } from "react";
import { useSessionStore } from "../store/session-store";
import type { Skill, SkillCwdEntry } from "@codex-app-server-webchat/shared";
import { useI18n } from "../i18n/i18n";

export function SkillsPage() {
  const { t } = useI18n();
  const skills = useSessionStore((state) => state.skills);
  const skillsLoading = useSessionStore((state) => state.skillsLoading);
  const skillsError = useSessionStore((state) => state.skillsError);
  const fetchSkills = useSessionStore((state) => state.fetchSkills);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    fetchSkills();
  }, [fetchSkills]);

  const handleBack = () => {
    window.history.pushState(null, "", "/");
    window.dispatchEvent(new PopStateEvent("popstate", { state: null }));
  };

  const navigateToSkill = (skill: Skill, cwd: string) => {
    const path = `/skills/${encodeURIComponent(cwd)}/${encodeURIComponent(skill.name)}`;
    window.history.pushState(null, "", path);
    window.dispatchEvent(new PopStateEvent("popstate", { state: null }));
  };

  const getSkillIcon = (skill: Skill) => {
    const icon = skill.interface?.iconSmall || skill.interface?.iconLarge || "📦";
    // If icon is a file path (starts with / or http), return null to indicate we should use an img tag
    if (icon && (icon.startsWith("/") || icon.startsWith("http"))) {
      return null;
    }
    return icon;
  };

  // Get the icon URL using the BFF proxy endpoint
  const getSkillIconUrl = (skill: Skill): string | null => {
    const icon = skill.interface?.iconSmall || skill.interface?.iconLarge;
    if (!icon || !icon.startsWith("/")) {
      return null;
    }
    // Use the BFF proxy endpoint to serve the file
    return `/api/skills/file?path=${encodeURIComponent(icon)}`;
  };

  const getSkillDisplayName = (skill: Skill) => {
    return skill.interface?.displayName || skill.name;
  };

  const getSkillDescription = (skill: Skill) => {
    return skill.description || skill.interface?.shortDescription || "";
  };

  // Flatten and filter skills based on search query
  const filteredSkillItems = useMemo(() => {
    const items: Array<{ skill: Skill; cwd: string }> = [];
    const query = searchQuery.toLowerCase().trim();

    for (const cwdEntry of skills) {
      for (const skill of cwdEntry.skills) {
        const displayName = getSkillDisplayName(skill).toLowerCase();
        const description = getSkillDescription(skill).toLowerCase();
        const name = skill.name.toLowerCase();

        if (!query || displayName.includes(query) || description.includes(query) || name.includes(query)) {
          items.push({ skill, cwd: cwdEntry.cwd });
        }
      }
    }
    return items;
  }, [skills, searchQuery]);

  if (skillsLoading) {
    return (
      <div className="skills-page">
        <div className="skills-page__loading">
          <div className="skills-page__spinner"></div>
          <span>{t("page.loading")}</span>
        </div>
      </div>
    );
  }

  if (skillsError) {
    return (
      <div className="skills-page">
        <div className="skills-page__error">{skillsError}</div>
      </div>
    );
  }

  return (
    <div className="skills-page">
      <header className="skills-page__header">
        <button className="back-button" onClick={handleBack}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
          {t("page.back")}
        </button>
        <h1>{t("page.skills")}</h1>
      </header>

      <div className="skills-page__search">
        <div className="skills-page__search-wrapper">
          <svg className="skills-page__search-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <path d="M21 21l-4.35-4.35" />
          </svg>
          <input
            type="text"
            className="skills-page__search-input"
            placeholder={t("page.searchSkills")}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            autoFocus
          />
          {searchQuery && (
            <button className="skills-page__search-clear" onClick={() => setSearchQuery("")}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
        {searchQuery && (
          <div className="skills-page__search-results">
            找到 <strong>{filteredSkillItems.length}</strong> 个技能
          </div>
        )}
      </div>

      <div className="skills-page__content">
        {filteredSkillItems.length === 0 ? (
          <div className="skills-page__empty">
            {searchQuery ? (
              <>
                <span className="skills-page__empty-icon">🔍</span>
                <p>没有找到匹配的技能</p>
                <span className="skills-page__empty-hint">尝试使用不同的关键词</span>
              </>
            ) : (
              <>
                <span className="skills-page__empty-icon">📦</span>
                <p>{t("page.noSkills")}</p>
              </>
            )}
          </div>
        ) : (
          <div className="skills-page__grid">
            {filteredSkillItems.map(({ skill, cwd }, index) => (
              <button
                key={`${cwd}-${skill.name}`}
                className="skill-card"
                onClick={() => navigateToSkill(skill, cwd)}
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <div className="skill-card__icon">
                  {getSkillIcon(skill) ? (
                    <span>{getSkillIcon(skill)}</span>
                  ) : (
                    <img
                      src={getSkillIconUrl(skill) || ""}
                      alt=""
                      className="skill-card__icon-img"
                    />
                  )}
                </div>
                <div className="skill-card__content">
                  <div className="skill-card__name">{getSkillDisplayName(skill)}</div>
                  <div className="skill-card__desc">{getSkillDescription(skill)}</div>
                  <div className="skill-card__meta">
                    <span className="skill-card__cwd">{cwd}</span>
                  </div>
                </div>
                <div className="skill-card__arrow">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M9 18l6-6-6-6" />
                  </svg>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
