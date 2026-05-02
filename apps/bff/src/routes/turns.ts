import type { FastifyInstance } from "fastify";

type TurnsAdapter = {
  readThread(threadId: string): Promise<{ thread: any }>;
  setThreadName(threadId: string, name: string): Promise<unknown>;
  startTurn(threadId: string, inputText: string, options?: { model?: string | null; approvalPolicy?: ApprovalPolicy | null; sandbox?: SandboxMode | null; sandboxPolicy?: { type: "dangerFullAccess" } | null }): Promise<unknown>;
  abortTurn(threadId: string): Promise<unknown>;
};

type ApprovalPolicy = "untrusted" | "on-failure" | "on-request" | "never";
type SandboxMode = "read-only" | "workspace-write" | "danger-full-access";

function firstUserText(thread: any): string | null {
  for (const turn of thread?.turns ?? []) {
    for (const item of turn?.items ?? []) {
      if (item?.type !== "userMessage") {
        continue;
      }
      const text = item.content?.find?.((content: any) => content?.type === "text")?.text;
      if (typeof text === "string" && text.trim()) {
        return text.trim();
      }
    }
  }
  return null;
}

function titleFromInput(inputText: string): string {
  const normalized = inputText.trim().replace(/\s+/g, " ");
  if (normalized.length <= 80) {
    return normalized;
  }
  return `${normalized.slice(0, 77).trimEnd()}...`;
}

export function registerTurnRoutes(app: FastifyInstance, adapter: TurnsAdapter): void {
  app.post<{ Params: { threadId: string }; Body: { inputText: string; model?: string | null; approvalPolicy?: ApprovalPolicy | null; sandbox?: SandboxMode | null } }>(
    "/api/threads/:threadId/turns",
    async (request) => {
      const inputText = request.body.inputText;
      try {
        const result = await adapter.readThread(request.params.threadId);
        if (!result.thread?.name && !firstUserText(result.thread)) {
          const title = titleFromInput(inputText);
          if (title) {
            await adapter.setThreadName(request.params.threadId, title);
          }
        }
      } catch {
        // Naming is best-effort; the turn itself should still start if reading metadata fails.
      }

      return adapter.startTurn(request.params.threadId, inputText, {
        model: request.body.model ?? null,
        approvalPolicy: request.body.approvalPolicy ?? null,
        sandbox: request.body.sandbox ?? null,
        sandboxPolicy: request.body.sandbox === "danger-full-access" ? { type: "dangerFullAccess" } : null,
      });
    },
  );

  app.post<{ Params: { threadId: string } }>(
    "/api/threads/:threadId/abort",
    async (request) => {
      return adapter.abortTurn(request.params.threadId);
    },
  );
}
