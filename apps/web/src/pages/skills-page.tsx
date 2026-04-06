import { useEffect } from "react";
import { useSessionStore } from "../store/session-store";
import type { Skill, SkillCwdEntry } from "@codex-app-server-webchat/shared";

export function SkillsPage() {
  const skills = useSessionStore((state) => state.skills);
  const skillsLoading = useSessionStore((state) => state.skillsLoading);
  const skillsError = useSessionStore((state) => state.skillsError);
  const fetchSkills = useSessionStore((state) => state.fetchSkills);

  useEffect(() => {
    fetchSkills();
  }, [fetchSkills]);

  const handleBack = () => {
    window.history.pushState(null, "", "/");
  };

  const getSkillIcon = (skill: Skill) => {
    return skill.interface?.iconSmall || skill.interface?.iconLarge || "📦";
  };

  const getSkillDisplayName = (skill: Skill) => {
    return skill.interface?.displayName || skill.name;
  };

  const getSkillDescription = (skill: Skill) => {
    return skill.description || skill.interface?.shortDescription || "";
  };

  if (skillsLoading) {
    return (
      <div className="skills-page">
        <div className="skills-page__loading">加载技能中...</div>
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
          ← 返回
        </button>
        <h1>技能管理</h1>
      </header>

      <div className="skills-page__content">
        {skills.length === 0 ? (
          <div className="skills-page__empty">暂无可用技能</div>
        ) : (
          skills.map((cwdEntry: SkillCwdEntry) => (
            <div key={cwdEntry.cwd} className="skills-page__group">
              <h2 className="skills-page__cwd">{cwdEntry.cwd}</h2>
              <div className="skills-page__list">
                {cwdEntry.skills.map((skill: Skill) => (
                  <button
                    key={skill.name}
                    className="skill-card"
                    onClick={() => {
                      window.history.pushState(null, "", "/");
                    }}
                  >
                    <span className="skill-card__icon">{getSkillIcon(skill)}</span>
                    <div className="skill-card__info">
                      <span className="skill-card__name">{getSkillDisplayName(skill)}</span>
                      <span className="skill-card__desc">{getSkillDescription(skill)}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
