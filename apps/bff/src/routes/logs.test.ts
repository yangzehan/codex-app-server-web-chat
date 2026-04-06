import { describe, it, expect, vi, beforeEach } from "vitest";
import Fastify from "fastify";
import { registerLogRoutes } from "./logs";
import type { AppServerLogger } from "../app-server/logger";

describe("registerLogRoutes", () => {
  it("should register GET /api/logs route", async () => {
    const logger = {
      getAllThreadIds: vi.fn().mockReturnValue(["thr_1", "thr_2"]),
      getByThread: vi.fn().mockReturnValue([]),
    } as unknown as AppServerLogger;

    const app = Fastify();
    registerLogRoutes(app, logger);

    const response = await app.inject({ method: "GET", url: "/api/logs" });
    expect(response.statusCode).toBe(200);
  });

  it("should register GET /api/logs/:threadId route", async () => {
    const logger = {
      getByThread: vi.fn().mockReturnValue([
        { timestamp: 123, source: "stdout", threadId: "thr_1", content: "test" },
      ]),
      getAllThreadIds: vi.fn().mockReturnValue([]),
    } as unknown as AppServerLogger;

    const app = Fastify();
    registerLogRoutes(app, logger);

    const response = await app.inject({ method: "GET", url: "/api/logs/thr_1" });
    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.logs).toHaveLength(1);
  });
});