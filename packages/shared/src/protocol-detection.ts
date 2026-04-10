export enum ProtocolType {
  CODEX = "codex",
  ACP = "acp",
}

export interface ProtocolDetectionResult {
  type: ProtocolType;
  version?: string;
}

export function detectProtocol(context: { userAgent?: string }): ProtocolDetectionResult {
  const ua = context.userAgent || "";

  if (ua.startsWith("codex/")) {
    return {
      type: ProtocolType.CODEX,
      version: ua.replace("codex/", "").split(" ")[0],
    };
  }

  return { type: ProtocolType.ACP };
}

export function isCodexProtocol(result: ProtocolDetectionResult): boolean {
  return result.type === ProtocolType.CODEX;
}

export function isAcpProtocol(result: ProtocolDetectionResult): boolean {
  return result.type === ProtocolType.ACP;
}