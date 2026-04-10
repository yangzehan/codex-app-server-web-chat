import { useState, useEffect, useRef, type KeyboardEvent } from "react";
import { useSessionStore } from "../store/session-store";
import type { Skill, SkillCwdEntry } from "@codex-app-server-webchat/shared";
import { filterCommands, type Command } from "../lib/commands";

type ComposerProps = {
  value: string;
  disabled: boolean;
  isStreaming: boolean;
  onChange(value: string): void;
  onSubmit(): void;
  onAbort(): void;
};

export function Composer({ value, disabled, isStreaming, onChange, onSubmit, onAbort }: ComposerProps) {
  const [showSkills, setShowSkills] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const skills = useSessionStore((state) => state.skills);
  const skillsLoading = useSessionStore((state) => state.skillsLoading);
  const fetchSkills = useSessionStore((state) => state.fetchSkills);

  // Load skills on mount if not loaded yet
  useEffect(() => {
    if (skills.length === 0 && !skillsLoading) {
      fetchSkills();
    }
  }, [skills.length, skillsLoading, fetchSkills]);

  useEffect(() => {
    if (value.startsWith("/") && value.length > 1) {
      setShowSkills(true);
    } else if (value === "/") {
      setShowSkills(true);
    } else {
      setShowSkills(false);
    }
    // Reset selected index when value changes
    setSelectedIndex(0);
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

  const getMatchingCommands = (): Command[] => {
    const query = value.slice(1);
    return filterCommands(query);
  };

  const matchingSkills = getMatchingSkills();
  const matchingCommands = getMatchingCommands();
  const totalItems = matchingCommands.length + matchingSkills.length;

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    // ESC 键 - 终止正在进行的流式输出
    if (event.key === "Escape" && isStreaming) {
      event.preventDefault();
      onAbort();
      return;
    }
    // Tab 键处理 - 选中第一个匹配项
    if (event.key === "Tab" && showSkills && totalItems > 0) {
      event.preventDefault();
      event.stopPropagation();
      executeSelectedItem();
      return;
    }
    if (event.key === "ArrowDown" && showSkills && totalItems > 0) {
      event.preventDefault();
      setSelectedIndex((i) => Math.min(i + 1, totalItems - 1));
    } else if (event.key === "ArrowUp" && showSkills && totalItems > 0) {
      event.preventDefault();
      setSelectedIndex((i) => Math.max(i - 1, 0));
    } else if (event.key === "Enter" && showSkills && totalItems > 0 && !event.shiftKey) {
      event.preventDefault();
      executeSelectedItem();
    } else if (event.key === "Escape" && showSkills) {
      setShowSkills(false);
    } else if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      onSubmit();
    }
  }

  // 执行选中的命令/Skill - 只是填充，不提交
  function executeSelectedItem() {
    if (selectedIndex < matchingCommands.length) {
      const cmd = matchingCommands[selectedIndex];
      // 选中命令并填充到输入框
      selectCommand(cmd);
    } else {
      selectSkill(matchingSkills[selectedIndex - matchingCommands.length].name);
    }
  }

  const selectSkill = (skillName: string) => {
    onChange(`/${skillName}`);
    setShowSkills(false);
    inputRef.current?.focus();
  };

  const selectCommand = (cmd: Command) => {
    onChange(`/${cmd.name} `);
    setShowSkills(false);
    inputRef.current?.focus();
  };

  return (
    <div className="composer">
      {showSkills && totalItems > 0 && (
        <div className="composer__skills-dropdown">
          <div className="composer__skills-header">Commands & Skills:</div>
          <div className="composer__skills-list">
            {matchingCommands.map((cmd, index: number) => (
              <button
                key={cmd.name}
                className={`composer__skill-item ${index === selectedIndex ? "selected" : ""}`}
                onClick={() => selectCommand(cmd)}
              >
                <span className="name">/{cmd.name}</span>
                <span className="desc">{cmd.description}</span>
              </button>
            ))}
            {matchingSkills.map((skill, index: number) => (
              <button
                key={skill.name}
                className={`composer__skill-item ${index + matchingCommands.length === selectedIndex ? "selected" : ""}`}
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
          {isStreaming
            ? "Press ESC or click Stop to cancel"
            : "Enter to send. Shift + Enter for a new line. Type / for skills."}
        </p>
        {isStreaming ? (
          <button
            className="composer__submit composer__submit--stop"
            type="button"
            onClick={onAbort}
          >
            Stop
          </button>
        ) : (
          <button
            className="composer__submit"
            type="button"
            disabled={disabled || !value.trim()}
            onClick={onSubmit}
          >
            Send
          </button>
        )}
      </div>
    </div>
  );
}
