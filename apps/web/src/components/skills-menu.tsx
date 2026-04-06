import { useState, useRef, useEffect } from "react";

export function SkillsMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleNavigateToSkillsPage = () => {
    window.history.pushState(null, "", "/skills");
    setIsOpen(false);
  };

  return (
    <div className="skills-menu" ref={menuRef}>
      <button
        className="skills-menu__trigger"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Skills menu"
      >
        <span className="icon">⚡</span>
        <span className="label">Skills</span>
      </button>

      {isOpen && (
        <div className="skills-menu__dropdown">
          <button
            className="skills-menu__item"
            onClick={handleNavigateToSkillsPage}
          >
            <span className="icon">⚡</span>
            <span>技能管理</span>
            <span className="arrow">→</span>
          </button>
          <div className="skills-menu__divider" />
          <div className="skills-menu__hint">
            查看所有可用技能
          </div>
        </div>
      )}
    </div>
  );
}
