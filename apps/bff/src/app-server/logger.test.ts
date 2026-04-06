import { describe, it, expect, vi, beforeEach } from "vitest";
import { AppServerLogger } from "./logger";

describe("AppServerLogger", () => {
  let logger: AppServerLogger;

  beforeEach(() => {
    logger = new AppServerLogger();
  });

  it("should store stdout entry with threadId", () => {
    logger.appendStdout("thr_1", "hello world");
    const entries = logger.getByThread("thr_1");
    expect(entries).toHaveLength(1);
    expect(entries[0].source).toBe("stdout");
    expect(entries[0].content).toBe("hello world");
  });

  it("should store stderr entry with threadId", () => {
    logger.appendStderr("thr_1", "error log");
    const entries = logger.getByThread("thr_1");
    expect(entries).toHaveLength(1);
    expect(entries[0].source).toBe("stderr");
    expect(entries[0].content).toBe("error log");
  });

  it("should return entries sorted by timestamp", () => {
    logger.appendStdout("thr_1", "first");
    logger.appendStdout("thr_1", "second");
    const entries = logger.getByThread("thr_1");
    expect(entries[0].content).toBe("first");
    expect(entries[1].content).toBe("second");
  });

  it("should return all threadIds", () => {
    logger.appendStdout("thr_1", "log1");
    logger.appendStdout("thr_2", "log2");
    const threadIds = logger.getAllThreadIds();
    expect(threadIds).toContain("thr_1");
    expect(threadIds).toContain("thr_2");
  });
});