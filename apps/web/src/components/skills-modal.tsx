import { useEffect, useState, useMemo } from "react";
import type { Skill, SkillCwdEntry } from "@codex-app-server-webchat/shared";

interface SkillsModalProps {
  skills: SkillCwdEntry[];
  isOpen: boolean;
  onClose: () => void;
}

export function SkillsModal({ skills, isOpen, onClose }: SkillsModalProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSkill, setSelectedSkill] = useState<{ skill: Skill; cwd: string } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSearchQuery("");
      setSelectedSkill(null);
    }
  }, [isOpen]);

  // 键盘事件处理
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        if (selectedSkill) {
          setSelectedSkill(null);
        } else {
          onClose();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, selectedSkill, onClose]);

  const getSkillDisplayName = (skill: Skill) => {
    return skill.interface?.displayName || skill.name;
  };

  const getSkillDescription = (skill: Skill) => {
    return skill.description || skill.interface?.shortDescription || "无描述";
  };

  const getSkillIcon = (skill: Skill) => {
    const icon = skill.interface?.iconSmall || skill.interface?.iconLarge || "📦";
    if (icon && (icon.startsWith("/") || icon.startsWith("http"))) {
      return null;
    }
    return icon;
  };

  const getSkillIconUrl = (skill: Skill): string | null => {
    const icon = skill.interface?.iconSmall || skill.interface?.iconLarge;
    if (!icon || !icon.startsWith("/")) {
      return null;
    }
    return `/api/skills/file?path=${encodeURIComponent(icon)}`;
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

  if (!isOpen) return null;

  return (
    <div className="mcp-modal-overlay" onClick={onClose}>
      <div className="mcp-modal" onClick={(e) => e.stopPropagation()}>
        <header className="mcp-modal__header">
          <h2>技能市场</h2>
          <button className="mcp-modal__close" onClick={onClose}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </header>

        <div className="mcp-modal__search">
          <div className="mcp-modal__search-wrapper">
            <svg className="mcp-modal__search-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <path d="M21 21l-4.35-4.35" />
            </svg>
            <input
              type="text"
              className="mcp-modal__search-input"
              placeholder="搜索技能名称..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              autoFocus
            />
          </div>
        </div>

        <div className="mcp-modal__content">
          {filteredSkillItems.length === 0 ? (
            <div className="mcp-modal__empty">
              <span className="mcp-modal__empty-icon">📦</span>
              <p>暂无可用技能</p>
            </div>
          ) : selectedSkill ? (
            <div className="mcp-modal__detail">
              <button className="mcp-modal__detail-back" onClick={() => setSelectedSkill(null)}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M19 12H5M12 19l-7-7 7-7" />
                </svg>
                返回列表
              </button>
              <div className="skill-modal-detail__header">
                <div className="skill-modal-detail__icon">
                  {getSkillIcon(selectedSkill.skill) ? (
                    <span>{getSkillIcon(selectedSkill.skill)}</span>
                  ) : (
                    <img
                      src={getSkillIconUrl(selectedSkill.skill) || ""}
                      alt=""
                      className="skill-card__icon-img"
                    />
                  )}
                </div>
                <div className="skill-modal-detail__title-group">
                  <h3 className="skill-modal-detail__title">{getSkillDisplayName(selectedSkill.skill)}</h3>
                  <div className="skill-modal-detail__cwd">{selectedSkill.cwd}</div>
                </div>
              </div>

              <div className="mcp-modal__detail-section">
                <h4>描述</h4>
                <p className="skill-modal-detail__description">{getSkillDescription(selectedSkill.skill)}</p>
              </div>
            </div>
          ) : (
            <div className="mcp-modal__grid">
              {filteredSkillItems.map(({ skill, cwd }, index) => (
                <button
                  key={`${cwd}-${skill.name}`}
                  className="mcp-modal-card skill-modal-card"
                  onClick={() => setSelectedSkill({ skill, cwd })}
                  style={{ animationDelay: `${index * 30}ms` }}
                >
                  <div className="mcp-modal-card__icon">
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
                  <div className="mcp-modal-card__content">
                    <div className="mcp-modal-card__name">{getSkillDisplayName(skill)}</div>
                    <div className="mcp-modal-card__desc">{getSkillDescription(skill)}</div>
                    <div className="mcp-modal-card__meta">
                      <span className="mcp-modal-card__badge">{cwd}</span>
                    </div>
                  </div>
                  <div className="mcp-modal-card__arrow">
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
    </div>
  );
}