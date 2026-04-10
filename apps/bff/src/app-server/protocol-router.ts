import { ProtocolType } from "@codex-app-server-webchat/shared/protocol-detection";

const CODEX_METHODS = new Set([
  "initialize",
  "thread/start",
  "thread/resume",
  "thread/list",
  "thread/rollback",
  "thread/archive",
  "session/load",
  "session/save",
  "request/complete",
  "request/cancel",
  "progress",
]);

const ACP_METHODS = new Set([
  "session/list",
  "session/load",
  "session/new",
  "session/save",
]);

export interface RouterContext {
  type: ProtocolType;
}

export interface ProtocolEvent {
  type: string;
  [key: string]: unknown;
}

export async function routeByProtocol(
  ctx: RouterContext,
  message: { method: string; params?: unknown },
  emit: (event: ProtocolEvent) => void,
): Promise<void> {
  if (ctx.type === ProtocolType.CODEX) {
    if (!CODEX_METHODS.has(message.method)) {
      emit({
        type: "error",
        code: -32600,
        message: `Invalid request: unknown method \`${message.method}\` for Codex protocol`,
      });
      return;
    }
    emit({ type: message.method, ...(message.params as object) } as ProtocolEvent);
    return;
  }

  // ACP mode
  if (!ACP_METHODS.has(message.method)) {
    emit({
      type: "error",
      code: -32600,
      message: `Invalid request: unknown ACP method \`${message.method}\``,
    });
    return;
  }
  emit({ type: message.method, ...(message.params as object) } as ProtocolEvent);
}