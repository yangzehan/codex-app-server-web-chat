export function SkillsMenu() {
  const handleNavigateToSkillsPage = () => {
    window.history.pushState(null, "", "/skills");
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