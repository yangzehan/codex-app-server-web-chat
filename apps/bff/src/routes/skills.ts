import { type FastifyInstance, type FastifyReply } from "fastify";
import * as fs from "fs";
import * as path from "path";

type SkillsAdapter = {
  listSkills(params?: { cwds?: string[]; forceReload?: boolean }): Promise<unknown>;
  readSkillFile(path: string): Promise<unknown>;
};

export function registerSkillsRoutes(app: FastifyInstance, adapter: SkillsAdapter): void {
  app.get("/api/skills", async (request) => {
    const { cwds, forceReload } = request.query as { cwds?: string; forceReload?: boolean };
    const params: { cwds?: string[]; forceReload?: boolean } = {};

    if (cwds) {
      params.cwds = cwds.split(",");
    }
    if (forceReload !== undefined) {
      params.forceReload = forceReload;
    }

    return adapter.listSkills(params);
  });

  app.get("/api/skills/read", async (request, reply: FastifyReply) => {
    const { path: filePath } = request.query as { path: string };
    if (!filePath) {
      return reply.status(400).send({ error: "Missing path parameter" });
    }
    return adapter.readSkillFile(filePath);
  });

  // Serve skill-related files (icons, etc.)
  app.get("/api/skills/file", async (request, reply: FastifyReply) => {
    const { path: filePath } = request.query as { path: string };
    if (!filePath) {
      return reply.status(400).send({ error: "Missing path parameter" });
    }

    // Security check: only allow files within known skill directories
    const normalizedPath = path.normalize(filePath);
    const allowedPrefixes = [
      "/home/yzh/.codex/skills/",
      "/home/yzh/.codex/superpowers/skills/",
      "/home/yzh/plugins/",
    ];

    const isAllowed = allowedPrefixes.some((prefix) => normalizedPath.startsWith(prefix));
    if (!isAllowed) {
      return reply.status(403).send({ error: "Access denied" });
    }

    try {
      if (!fs.existsSync(normalizedPath)) {
        return reply.status(404).send({ error: "File not found" });
      }
      const content = fs.readFileSync(normalizedPath);
      const ext = path.extname(normalizedPath).toLowerCase();
      const contentType = ext === ".svg" ? "image/svg+xml" : ext === ".png" ? "image/png" : "application/octet-stream";
      reply.header("Content-Type", contentType);
      return content;
    } catch (error) {
      return reply.status(500).send({ error: "Failed to read file" });
    }
  });
}
