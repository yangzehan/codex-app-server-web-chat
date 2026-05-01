import Database from "better-sqlite3";
import fs from "fs";
import os from "os";
import path from "path";
import crypto from "crypto";

export type ProjectRecord = {
  id: string;
  name: string;
  path: string;
  createdAt: number;
  updatedAt: number;
};

export type CreateProjectInput = {
  path: string;
  name?: string | null;
};

function defaultDatabasePath(): string {
  return path.join(process.cwd(), "data", "app.db");
}

function normalizeProjectPath(inputPath: string): string {
  if (!path.isAbsolute(inputPath)) {
    throw new Error("Project path must be an absolute path");
  }
  const resolved = path.resolve(inputPath);
  if (!fs.existsSync(resolved) || !fs.statSync(resolved).isDirectory()) {
    throw new Error("Project path must be an existing directory");
  }
  return resolved;
}

function defaultProjectName(projectPath: string): string {
  return path.basename(projectPath) || projectPath;
}

function mapProject(row: {
  id: string;
  name: string;
  path: string;
  created_at: number;
  updated_at: number;
}): ProjectRecord {
  return {
    id: row.id,
    name: row.name,
    path: row.path,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class SqliteProjectStore {
  private readonly dbPath: string;
  private db: Database.Database;

  constructor(dbPath?: string) {
    this.dbPath = dbPath ?? defaultDatabasePath();
    fs.mkdirSync(path.dirname(this.dbPath), { recursive: true });
    this.db = new Database(this.dbPath);
    this.init();
  }

  private init(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS projects (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        path TEXT NOT NULL UNIQUE,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_projects_updated_at ON projects(updated_at);
    `);
  }

  private isReadonlyMovedError(error: unknown): boolean {
    return Boolean(
      error &&
        typeof error === "object" &&
        (("code" in error && error.code === "SQLITE_READONLY_DBMOVED") ||
          ("message" in error && typeof error.message === "string" && error.message.includes("readonly database"))),
    );
  }

  private reopen(): void {
    try {
      this.db.close();
    } catch {
      // The stale handle may already be unusable; reopening below is the recovery path.
    }
    fs.mkdirSync(path.dirname(this.dbPath), { recursive: true });
    this.db = new Database(this.dbPath);
    this.init();
  }

  private writeWithRecovery<T>(operation: () => T): T {
    try {
      return operation();
    } catch (error) {
      if (!this.isReadonlyMovedError(error)) {
        throw error;
      }
      this.reopen();
      return operation();
    }
  }

  listProjects(): ProjectRecord[] {
    const rows = this.db
      .prepare("SELECT id, name, path, created_at, updated_at FROM projects ORDER BY updated_at DESC")
      .all() as Array<{ id: string; name: string; path: string; created_at: number; updated_at: number }>;
    return rows.map(mapProject);
  }

  getProject(id: string): ProjectRecord | null {
    const row = this.db
      .prepare("SELECT id, name, path, created_at, updated_at FROM projects WHERE id = ?")
      .get(id) as { id: string; name: string; path: string; created_at: number; updated_at: number } | undefined;
    return row ? mapProject(row) : null;
  }

  createProject(input: CreateProjectInput): ProjectRecord {
    const projectPath = normalizeProjectPath(input.path);
    const now = Date.now();
    const project: ProjectRecord = {
      id: crypto.randomUUID(),
      name: input.name?.trim() || defaultProjectName(projectPath),
      path: projectPath,
      createdAt: now,
      updatedAt: now,
    };

    this.writeWithRecovery(() => {
      this.db
        .prepare("INSERT INTO projects (id, name, path, created_at, updated_at) VALUES (?, ?, ?, ?, ?)")
        .run(project.id, project.name, project.path, project.createdAt, project.updatedAt);
    });
    return project;
  }

  renameProject(id: string, name: string): ProjectRecord {
    const trimmed = name.trim();
    if (!trimmed) {
      throw new Error("Project name is required");
    }
    const updatedAt = Date.now();
    const result = this.writeWithRecovery(() =>
      this.db.prepare("UPDATE projects SET name = ?, updated_at = ? WHERE id = ?").run(trimmed, updatedAt, id),
    );
    if (result.changes === 0) {
      throw new Error("Project not found");
    }
    const project = this.getProject(id);
    if (!project) {
      throw new Error("Project not found");
    }
    return project;
  }

  removeProject(id: string): void {
    const result = this.writeWithRecovery(() => this.db.prepare("DELETE FROM projects WHERE id = ?").run(id));
    if (result.changes === 0) {
      throw new Error("Project not found");
    }
  }

  close(): void {
    this.db.close();
  }
}

export function sanitizePathSegment(value: string): string {
  const sanitized = value
    .trim()
    .replace(/[\\/:*?"<>|\u0000-\u001F]/g, " ")
    .replace(/\s+/g, " ")
    .slice(0, 80)
    .trim();
  return sanitized || "untitled";
}

export function createQuickChatCwd(inputText: string, now = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const datePart = `${year}-${month}-${day}`;
  const baseDir = path.join(os.tmpdir(), "codex", datePart);
  const desired = sanitizePathSegment(inputText);
  let finalPath = path.join(baseDir, desired);
  let suffix = 2;
  while (fs.existsSync(finalPath)) {
    finalPath = path.join(baseDir, `${desired}-${suffix}`);
    suffix += 1;
  }
  fs.mkdirSync(finalPath, { recursive: true });
  return finalPath;
}
