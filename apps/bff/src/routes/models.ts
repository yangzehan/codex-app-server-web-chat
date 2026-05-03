import toml from "toml";

type ModelAdapter = {
  listModels(params?: { cursor?: string | null; limit?: number | null; includeHidden?: boolean | null }): Promise<unknown>;
};

type CodexModel = {
  id: string;
  model?: string;
  displayName: string;
  hidden: boolean;
  isDefault?: boolean;
};

function parseBoolean(value: unknown): boolean | null {
  if (value === "true" || value === true) return true;
  if (value === "false" || value === false) return false;
  return null;
}

function parseLimit(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value !== "string" || !value.trim()) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function extractLocalModels(configContent: string): CodexModel[] {
  try {
    const config = toml.parse(configContent);
    const models: CodexModel[] = [];

    // Check top-level model config (llama_cpp model)
    if (config.model_provider === "llama_cpp" && config.model) {
      const filename = config.model.split("/").pop() || config.model;
      const displayName = filename.replace(/\.gguf$/, "").replace(/[-_]/g, " ");
      models.push({
        id: `local:${config.model}`,
        model: `local:${config.model}`,
        displayName,
        hidden: false,
        isDefault: true,
      });
    }

    // Check profiles for additional llama_cpp models
    if (config.profiles) {
      for (const [_profileName, profile] of Object.entries(config.profiles) as [string, Record<string, unknown>][]) {
        if (profile.model_provider === "llama_cpp" && profile.model) {
          const filename = (profile.model as string).split("/").pop() || (profile.model as string);
          const displayName = filename.replace(/\.gguf$/, "").replace(/[-_]/g, " ");
          // Avoid duplicates
          const modelId = `local:${profile.model}`;
          if (!models.some((m) => m.id === modelId)) {
            models.push({
              id: modelId,
              model: modelId,
              displayName,
              hidden: false,
              isDefault: false,
            });
          }
        }
      }
    }

    return models;
  } catch {
    return [];
  }
}

async function readLocalConfig(): Promise<string> {
  try {
    const fs = await import("node:fs");
    const configPath = `${process.env.HOME}/.codex/config.toml`;
    return fs.readFileSync(configPath, "utf-8");
  } catch {
    return "";
  }
}

export function registerModelRoutes(app: import("fastify").FastifyInstance, adapter: ModelAdapter): void {
  app.get("/api/models", async (request) => {
    const query = request.query as { cursor?: string; limit?: string | number; includeHidden?: string | boolean };

    const [officialResult, localConfigContent] = await Promise.all([
      adapter.listModels({
        cursor: query.cursor ?? null,
        limit: parseLimit(query.limit),
        includeHidden: parseBoolean(query.includeHidden),
      }),
      readLocalConfig(),
    ]);

    const officialResponse = officialResult as { data: CodexModel[]; nextCursor: string | null };
    const localModels = extractLocalModels(localConfigContent);

    // Merge: add local models that aren't already in official list
    const officialIds = new Set(officialResponse.data.map((m) => m.id));
    const uniqueLocalModels = localModels.filter((m) => !officialIds.has(m.id));

    return {
      data: [...officialResponse.data, ...uniqueLocalModels],
      nextCursor: officialResponse.nextCursor,
    };
  });
}
