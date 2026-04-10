import { describe, it, expect } from "vitest";
import { detectProtocol, ProtocolType } from "./protocol-detection";

describe("detectProtocol", () => {
  it("should detect codex protocol when userAgent starts with codex/", () => {
    const result = detectProtocol({ userAgent: "codex/0.118.0" });
    expect(result.type).toBe(ProtocolType.CODEX);
    expect(result.version).toBe("0.118.0");
  });

  it("should detect ACP protocol when userAgent does not start with codex/", () => {
    const result = detectProtocol({ userAgent: "Agmente iOS/0.116.0" });
    expect(result.type).toBe(ProtocolType.ACP);
    expect(result.version).toBeUndefined();
  });

  it("should detect ACP when userAgent is missing", () => {
    const result = detectProtocol({ userAgent: undefined });
    expect(result.type).toBe(ProtocolType.ACP);
  });

  it("should detect ACP when userAgent is empty string", () => {
    const result = detectProtocol({ userAgent: "" });
    expect(result.type).toBe(ProtocolType.ACP);
  });

  it("should extract version without suffix", () => {
    const result = detectProtocol({ userAgent: "codex/0.118.0 (Node.js 22)" });
    expect(result.type).toBe(ProtocolType.CODEX);
    expect(result.version).toBe("0.118.0");
  });
});