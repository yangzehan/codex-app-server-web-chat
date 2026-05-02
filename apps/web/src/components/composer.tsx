import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { Model, Skill, SkillCwdEntry } from "@codex-app-server-webchat/shared";
import { useSessionStore, type PermissionMode } from "../store/session-store";
import { filterCommands, type Command } from "../lib/commands";

type ComposerProps = {
  value: string;
  disabled: boolean;
  isStreaming: boolean;
  onChange(value: string): void;
  onSubmit(): void;
  onAbort(): void;
};

const PERMISSION_OPTIONS: Array<{ value: PermissionMode; label: string; description: string }> = [
  { value: "auto", label: "Auto", description: "不询问，并使用 danger-full-access" },
  { value: "on-failure", label: "失败时确认", description: "失败或权限不足时再询问" },
  { value: "on-request", label: "按需确认", description: "模型请求权限时询问" },
  { value: "never", label: "不询问", description: "自动拒绝需要确认的操作" },
  { value: "untrusted", label: "受限", description: "更保守的默认权限" },
];

export function Composer({ value, disabled, isStreaming, onChange, onSubmit, onAbort }: ComposerProps) {
  const [showSkills, setShowSkills] = useState(false);
  const [showModels, setShowModels] = useState(false);
  const [showPermissions, setShowPermissions] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const skills = useSessionStore((state) => state.skills);
  const skillsLoading = useSessionStore((state) => state.skillsLoading);
  const fetchSkills = useSessionStore((state) => state.fetchSkills);
  const models = useSessionStore((state) => state.models);
  const modelsLoading = useSessionStore((state) => state.modelsLoading);
  const fetchModels = useSessionStore((state) => state.fetchModels);
  const selectedModelId = useSessionStore((state) => state.selectedModelId);
  const selectedPermissionMode = useSessionStore((state) => state.selectedPermissionMode);
  const setSelectedModelId = useSessionStore((state) => state.setSelectedModelId);
  const setSelectedPermissionMode = useSessionStore((state) => state.setSelectedPermissionMode);

  useEffect(() => {
    if (skills.length === 0 && !skillsLoading) {
      fetchSkills();
    }
  }, [skills.length, skillsLoading, fetchSkills]);

  useEffect(() => {
    if (models.length === 0 && !modelsLoading) {
      fetchModels();
    }
  }, [models.length, modelsLoading, fetchModels]);

  useEffect(() => {
    if (value.startsWith("/") && value.length > 1) {
      setShowSkills(true);
    } else if (value === "/") {
      setShowSkills(true);
    } else {
      setShowSkills(false);
    }
    setSelectedIndex(0);
  }, [value]);

  const getMatchingSkills = (): Skill[] => {
    const query = value.slice(1).toLowerCase();
    const allSkills: Skill[] = skills.flatMap((cwd: SkillCwdEntry) => cwd.skills);
    if (!query) return allSkills;
    return allSkills.filter(
      (skill) => skill.name.toLowerCase().includes(query) || skill.description?.toLowerCase().includes(query),
    );
  };

  const getMatchingCommands = (): Command[] => filterCommands(value.slice(1));

  const matchingSkills = getMatchingSkills();
  const matchingCommands = getMatchingCommands();
  const totalItems = matchingCommands.length + matchingSkills.length;
  const selectedModel = models.find((model) => model.model === selectedModelId || model.id === selectedModelId) ?? null;
  const modelLabel = selectedModel?.displayName || selectedModel?.model || selectedModelId || "Model";
  const selectedPermissionLabel = PERMISSION_OPTIONS.find((option) => option.value === selectedPermissionMode)?.label ?? selectedPermissionMode;

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Escape" && isStreaming) {
      event.preventDefault();
      onAbort();
      return;
    }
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

  function executeSelectedItem() {
    if (selectedIndex < matchingCommands.length) {
      selectCommand(matchingCommands[selectedIndex]);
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

  const selectModel = (model: Model) => {
    setSelectedModelId(model.model);
    setShowModels(false);
    inputRef.current?.focus();
  };

  const selectPermissionMode = (policy: PermissionMode) => {
    setSelectedPermissionMode(policy);
    setShowPermissions(false);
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
                <span className="desc">{skill.description || skill.interface?.shortDescription}</span>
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
        placeholder="问 Codex 任何事。输入 @ 使用插件或提及文件"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
      />
      <div className="composer__footer">
        <div className="composer__left">
          <div className="composer__tools">
            <button
              className="composer__tool"
              type="button"
              aria-expanded={showModels}
              aria-label={`模型 ${modelLabel}`}
              disabled={disabled || isStreaming}
              onClick={() => {
                setShowModels((current) => !current);
                setShowPermissions(false);
              }}
            >
              <span>模型</span>
              <strong>{modelLabel}</strong>
            </button>
            <button
              className="composer__tool"
              type="button"
              aria-expanded={showPermissions}
              aria-label={`默认权限 ${selectedPermissionLabel}`}
              disabled={disabled || isStreaming}
              onClick={() => {
                setShowPermissions((current) => !current);
                setShowModels(false);
              }}
            >
              <span>默认权限</span>
              <strong>{selectedPermissionLabel}</strong>
            </button>
          </div>
          <p className="composer__hint">
            {isStreaming ? "Press ESC or click Stop to cancel" : "Enter to send. Shift + Enter for a new line. Type / for skills."}
          </p>
        </div>
        {showModels && (
          <div className="composer__menu composer__menu--models">
            {modelsLoading && <div className="composer__menu-note">Loading models...</div>}
            {!modelsLoading && models.length === 0 && <div className="composer__menu-note">No models available</div>}
            {models.map((model) => (
              <button
                key={model.id}
                className={`composer__menu-item ${model.model === selectedModelId ? "selected" : ""}`}
                type="button"
                onClick={() => selectModel(model)}
              >
                <span className="name">{model.displayName || model.model}</span>
                <span className="desc">{model.model}{model.isDefault ? " · default" : ""}</span>
              </button>
            ))}
          </div>
        )}
        {showPermissions && (
          <div className="composer__menu composer__menu--permissions">
            {PERMISSION_OPTIONS.map((option) => (
              <button
                key={option.value}
                className={`composer__menu-item ${option.value === selectedPermissionMode ? "selected" : ""}`}
                type="button"
                onClick={() => selectPermissionMode(option.value)}
              >
                <span className="name">{option.label}</span>
                <span className="desc">{option.description}</span>
              </button>
            ))}
          </div>
        )}
        {isStreaming ? (
          <button className="composer__submit composer__submit--stop" type="button" onClick={onAbort}>
            Stop
          </button>
        ) : (
          <button className="composer__submit" type="button" disabled={disabled || !value.trim()} onClick={onSubmit}>
            发送
          </button>
        )}
      </div>
    </div>
  );
}
