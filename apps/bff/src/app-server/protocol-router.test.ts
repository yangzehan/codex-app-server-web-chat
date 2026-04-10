import { describe, it, expect } from "vitest";
import { routeByProtocol, RouterContext } from "./protocol-router";
import { ProtocolType } from "@codex-app-server-webchat/shared/protocol-detection";

describe("routeByProtocol", () => {
  it("should route thread/list to Codex handler", async () => {
    const events: unknown[] = [];
    await routeByProtocol(
      { type: ProtocolType.CODEX } as RouterContext,
      { method: "thread/list", params: {} },
      (e) => events.push(e),
    );
    expect(events).toHaveLength(1);
    expect((events[0] as { type: string }).type).toBe("thread/list");
  });

  it("should route session/list to ACP handler", async () => {
    const events: unknown[] = [];
    await routeByProtocol(
      { type: ProtocolType.ACP } as RouterContext,
      { method: "session/list", params: {} },
      (e) => events.push(e),
    );
    expect(events).toHaveLength(1);
    expect((events[0] as { type: string }).type).toBe("session/list");
  });

  it("should emit error for unknown method in Codex mode", async () => {
    const events: unknown[] = [];
    await routeByProtocol(
      { type: ProtocolType.CODEX } as RouterContext,
      { method: "session/list", params: {} },
      (e) => events.push(e),
    );
    expect(events).toHaveLength(1);
    expect((events[0] as { type: string; code: number }).type).toBe("error");
    expect((events[0] as { type: string; code: number }).code).toBe(-32600);
  });

  it("should emit error for unknown method in ACP mode", async () => {
    const events: unknown[] = [];
    await routeByProtocol(
      { type: ProtocolType.ACP } as RouterContext,
      { method: "thread/start", params: {} },
      (e) => events.push(e),
    );
    expect(events).toHaveLength(1);
    expect((events[0] as { type: string; code: number }).type).toBe("error");
    expect((events[0] as { type: string; code: number }).code).toBe(-32600);
  });

  it("should accept valid Codex methods", async () => {
    const validMethods = [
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
    ];

    for (const method of validMethods) {
      const events: unknown[] = [];
      await routeByProtocol(
        { type: ProtocolType.CODEX } as RouterContext,
        { method, params: {} },
        (e) => events.push(e),
      );
      expect((events[0] as { type: string }).type).toBe(method);
    }
  });
});