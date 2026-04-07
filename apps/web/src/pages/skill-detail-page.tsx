import { useEffect, useState } from "react";
import { useSessionStore } from "../store/session-store";

interface SkillDetailPageProps {
  cwd: string;
  skillName: string;
}

export function SkillDetailPage({ cwd, skillName }: SkillDetailPageProps) {
  const skills = useSessionStore((state) => state.skills);
  const skillsLoading = useSessionStore((state) => state.skillsLoading);
  const fetchSkillContent = useSessionStore((state) => state.fetchSkillContent);
  const fetchSkills = useSessionStore((state) => state.fetchSkills);
  const [content, setContent] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // If skills not loaded yet, trigger a fetch
    if (skills.length === 0 && !skillsLoading) {
      fetchSkills();
    }
  }, [skills.length, skillsLoading, fetchSkills]);

  useEffect(() => {
    // Wait for skills to be loaded if they're being fetched
    if (skillsLoading) {
      return;
    }

    // Trigger fetch if skills not loaded yet
    if (skills.length === 0) {
      fetchSkills();
      return;
    }

    const loadContent = async () => {
      // Find the skill by name across all cwd entries
      let skillPath: string | undefined;
      for (const cwdEntry of skills) {
        const skill = cwdEntry.skills.find((s) => s.name === skillName);
        if (skill?.path) {
          skillPath = skill.path;
          break;
        }
      }

      if (!skillPath) {
        setError("Skill path not found");
        setLoading(false);
        return;
      }

      try {
        // skill.path is already the full path to SKILL.md
        const content = await fetchSkillContent(skillPath);
        setContent(content);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load skill content");
      } finally {
        setLoading(false);
      }
    };

    loadContent();
  }, [cwd, skillName, skills, skillsLoading, fetchSkillContent]);

  const handleBack = () => {
    window.history.pushState(null, "", "/skills");
    window.dispatchEvent(new PopStateEvent("popstate", { state: null }));
  };

  if (loading) {
    return (
      <div className="skills-page">
        <div className="skills-page__loading">加载技能详情中...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="skills-page">
        <header className="skills-page__header">
          <button className="back-button" onClick={handleBack}>
            ← 返回
          </button>
          <h1>{skillName}</h1>
        </header>
        <div className="skills-page__error">{error}</div>
      </div>
    );
  }

  return (
    <div className="skills-page">
      <header className="skills-page__header">
        <button className="back-button" onClick={handleBack}>
          ← 返回
        </button>
        <h1>{skillName}</h1>
      </header>
      <div className="skill-detail">
        <pre className="skill-detail__content">{content}</pre>
      </div>
    </div>
  );
}
