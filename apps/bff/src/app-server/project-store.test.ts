import fs from "fs";
import os from "os";
import path from "path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { SqliteProjectStore } from "./project-store";

let tempDir: string;
let projectDir: string;
let store: SqliteProjectStore;

beforeEach(() => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "codex-project-store-"));
  projectDir = path.join(tempDir, "demo-project");
  fs.mkdirSync(projectDir);
  store = new SqliteProjectStore(path.join(tempDir, "app.db"));
});

afterEach(() => {
  store.close();
  fs.rmSync(tempDir, { recursive: true, force: true });
});

describe("SqliteProjectStore", () => {
  it("creates projects with the final path segment as the default name", () => {
    const project = store.createProject({ path: projectDir });

    expect(project).toMatchObject({
      name: "demo-project",
      path: projectDir,
    });
    expect(project.id).toEqual(expect.any(String));
    expect(store.listProjects()).toEqual([project]);
  });

  it("renames and removes projects without deleting the workspace directory", () => {
    const project = store.createProject({ path: projectDir, name: "Initial" });

    const renamed = store.renameProject(project.id, "Renamed");
    store.removeProject(project.id);

    expect(renamed.name).toBe("Renamed");
    expect(store.listProjects()).toEqual([]);
    expect(fs.existsSync(projectDir)).toBe(true);
  });

  it("rejects paths that are not existing absolute directories", () => {
    expect(() => store.createProject({ path: "relative/path" })).toThrow(/absolute/);
    expect(() => store.createProject({ path: path.join(tempDir, "missing") })).toThrow(/directory/);
  });
});
