import type { UiEvent } from "@codex-app-server-webchat/shared";
import type { FastifyReply, FastifyRequest } from "fastify";

type StreamRouter = {
  setForegroundThread(threadId: string): Promise<void>;
  subscribe(threadId: string, listener: (event: UiEvent) => void): () => void;
  subscribeGlobal(listener: (event: UiEvent) => void): () => void;
};

export function writeSseEvent(reply: FastifyReply, event: UiEvent): void {
  reply.raw.write(`data: ${JSON.stringify(event)}\n\n`);
}

export async function handleThreadStream(
  request: FastifyRequest<{ Params: { threadId: string } }>,
  reply: FastifyReply,
  router: StreamRouter,
): Promise<void> {
  const { threadId } = request.params;
  await router.setForegroundThread(threadId);

  reply.hijack();
  reply.raw.setHeader("content-type", "text/event-stream; charset=utf-8");
  reply.raw.setHeader("cache-control", "no-cache, no-transform");
  reply.raw.setHeader("connection", "keep-alive");
  reply.raw.write(":\n\n");

  const unsubscribe = router.subscribe(threadId, (event) => {
    writeSseEvent(reply, event);
  });

  const cleanup = () => {
    unsubscribe();
    reply.raw.end();
  };

  request.raw.once("close", cleanup);

  if (request.headers["x-test-stream-once"] === "1") {
    cleanup();
  }
}

export async function handleGlobalStream(
  request: FastifyRequest,
  reply: FastifyReply,
  router: StreamRouter,
): Promise<void> {
  reply.hijack();
  reply.raw.setHeader("content-type", "text/event-stream; charset=utf-8");
  reply.raw.setHeader("cache-control", "no-cache, no-transform");
  reply.raw.setHeader("connection", "keep-alive");
  reply.raw.write(":\n\n");

  const unsubscribe = router.subscribeGlobal((event) => {
    writeSseEvent(reply, event);
  });

  const cleanup = () => {
    unsubscribe();
    reply.raw.end();
  };

  request.raw.once("close", cleanup);

  if (request.headers["x-test-stream-once"] === "1") {
    cleanup();
  }
}
