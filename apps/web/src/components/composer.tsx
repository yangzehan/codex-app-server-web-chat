import { useState, useEffect, useRef, type KeyboardEvent } from "react";
import { useSessionStore } from "../store/session-store";
import type { Skill, SkillCwdEntry } from "@codex-app-server-webchat/shared";

type ComposerProps = {
  value: string;
  disabled: boolean;
  onChange(value: string): void;
  onSubmit(): void;
};

export function Composer({ value, disabled, onChange, onSubmit }: ComposerProps) {
  const [showSkills, setShowSkills] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const skills = useSessionStore((state) => state.skills);

  useEffect(() => {
    if (value.startsWith("/") && value.length > 1) {
      setShowSkills(true);
      setSelectedIndex(0);
    } else if (value === "/") {
      setShowSkills(true);
      setSelectedIndex(0);
    } else {
      setShowSkills(false);
    }
  }, [value]);

  const getMatchingSkills = (): Skill[] => {
    if (!skills) return [];
    const query = value.slice(1).toLowerCase();
    const allSkills: Skill[] = skills.flatMap((cwd: SkillCwdEntry) => cwd.skills);
    if (!query) return allSkills;
    return allSkills.filter(
      (skill) =>
        skill.name.toLowerCase().includes(query) ||
        skill.description?.toLowerCase().includes(query),
    );
  };

  const matchingSkills = getMatchingSkills();

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "ArrowDown" && showSkills && matchingSkills.length > 0) {
      event.preventDefault();
      setSelectedIndex((i) => Math.min(i + 1, matchingSkills.length - 1));
    } else if (event.key === "ArrowUp" && showSkills && matchingSkills.length > 0) {
      event.preventDefault();
      setSelectedIndex((i) => Math.max(i - 1, 0));
    } else if (event.key === "Enter" && showSkills && matchingSkills.length > 0 && !event.shiftKey) {
      event.preventDefault();
      selectSkill(matchingSkills[selectedIndex].name);
    } else if (event.key === "Escape" && showSkills) {
      setShowSkills(false);
    } else if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      onSubmit();
    }
  }

  const selectSkill = (skillName: string) => {
    onChange(`/${skillName}`);
    setShowSkills(false);
    inputRef.current?.focus();
  };

  return (
    <div className="composer">
      {showSkills && matchingSkills.length > 0 && (
        <div className="composer__skills-dropdown">
          <div className="composer__skills-header">Available skills:</div>
          <div className="composer__skills-list">
            {matchingSkills.map((skill, index: number) => (
              <button
                key={skill.name}
                className={`composer__skill-item ${index === selectedIndex ? "selected" : ""}`}
                onClick={() => selectSkill(skill.name)}
              >
                <span className="name">/{skill.name}</span>
                <span className="desc">
                  {skill.description || skill.interface?.shortDescription}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
      <textarea
        ref={inputRef}
        aria-label="Message input"
        className="composer__input"
        disabled={disabled}
        placeholder="Send a message to the active thread"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
      />
      <div className="composer__footer">
        <p className="composer__hint">
          Enter to send. Shift + Enter for a new line. Type / for skills.
        </p>
        <button
          className="composer__submit"
          type="button"
          disabled={disabled || !value.trim()}
          onClick={onSubmit}
        >
          Send
        </button>
      </div>
    </div>
  );
}
