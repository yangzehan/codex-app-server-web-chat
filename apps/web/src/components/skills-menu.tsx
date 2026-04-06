import { useState, useRef, useEffect } from "react";
import type { Skill } from "@codex-app-server-webchat/shared";
import { useSessionStore } from "../store/session-store";

interface SkillsMenuProps /* eslint-disable-line @typescript-eslint/no-unused-vars */ {
  onSelectSkill?: (skill: Skill) => void;
}

export function SkillsMenu({ onSelectSkill }: SkillsMenuProps /* eslint-disable-line @typescript-eslint/no-unused-vars */) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const skills = useSessionStore((s) => s.skills);
  const skillsLoading = useSessionStore((s) => s.skillsLoading);
  const skillsError = useSessionStore((s) => s.skillsError);
  const fetchSkills = useSessionStore((s) => s.fetchSkills);

  useEffect(() => {
    if (skills.length === 0 && !skillsLoading && !skillsError) {
      fetchSkills();
    }
  }, [skills.length, skillsLoading, skillsError, fetchSkills]);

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

  const handleNavigateToSkillsPage = () => {
    window.history.pushState(null, "", "/skills");
    setIsOpen(false);
  };

  const handleSkillClick = (skill: Skill) => {
    setIsOpen(false);
    onSelectSkill?.(skill);
  };

  return (
    <div className="skills-menu" ref={menuRef}>
      <button className="skills-menu__trigger" onClick={() => setIsOpen(!isOpen)} aria-label="Skills menu">
        Skills
      </button>

      {isOpen && (
        <div className="skills-menu__dropdown">
          {skillsLoading && <div className="skills-menu__hint">Loading skills...</div>}
          {skillsError && <div className="skills-menu__hint">{skillsError}</div>}
          {!skillsLoading && !skillsError && skills.length === 0 && <div className="skills-menu__hint">No skills found</div>}
          {!skillsLoading && !skillsError &&
            skills.map((entry, ei) => (
              <div key={ei}>
                {entry.skills.length > 0 && (
                  <>
                    {ei > 0 && <div className="skills-menu__divider" />}
                    {entry.skills.map((skill) => (
                      <button key={skill.name} className="skills-menu__item" onClick={() => handleSkillClick(skill)}>
                        <span>{skill.name}</span>
                        {skill.interface?.shortDescription && <span className="skills-menu__item-desc">{skill.interface.shortDescription}</span>}
                        <span className="arrow">&#8250;</span>
                      </button>
                    ))}
                  </>
                )}
              </div>
            ))}
          <div className="skills-menu__divider" />
          <button className="skills-menu__item" onClick={handleNavigateToSkillsPage}>
            <span>View all skills</span>
            <span className="arrow">&#8250;</span>
          </button>
        </div>
      )}
    </div>
  );
}
