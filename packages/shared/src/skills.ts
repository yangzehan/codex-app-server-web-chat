export type SkillInterface = {
  displayName?: string;
  shortDescription?: string;
  iconSmall?: string;
  iconLarge?: string;
};

export type Skill = {
  name: string;
  description?: string;
  path?: string;
  interface?: SkillInterface;
};

export type SkillCwdEntry = {
  cwd: string;
  skills: Skill[];
};

export type SkillsListResponse = {
  data: SkillCwdEntry[];
};

// Aliases for downstream consumers
export type SkillMetadata = Skill;
export type SkillsListEntry = SkillCwdEntry;
