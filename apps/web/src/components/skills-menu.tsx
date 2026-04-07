interface SkillsMenuProps {
  onNavigate?: (path: string) => void;
}

export function SkillsMenu({ onNavigate }: SkillsMenuProps) {
  const handleNavigateToSkillsPage = () => {
    if (onNavigate) {
      onNavigate("/skills");
    } else {
      window.history.pushState(null, "", "/skills");
      window.dispatchEvent(new PopStateEvent("popstate"));
    }
  };

  return (
    <div className="skills-menu">
      <button
        className="skills-menu__trigger"
        onClick={handleNavigateToSkillsPage}
        aria-label="Skills menu"
      >
        <span className="icon">⚡</span>
        <span className="label">Skills</span>
      </button>
    </div>
  );
}