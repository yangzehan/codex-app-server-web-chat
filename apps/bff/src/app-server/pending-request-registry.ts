export type PendingRequestEntry = {
  requestId: string;
  rpcId: string | number;
  threadId: string;
  method: string;
  params: Record<string, unknown>;
  createdAt: number;
};

export class PendingRequestRegistry {
  private readonly requests = new Map<string, PendingRequestEntry>();

  add(request: PendingRequestEntry): void {
    this.requests.set(request.requestId, request);
  }

  get(requestId: string): PendingRequestEntry | undefined {
    return this.requests.get(requestId);
  }

  remove(requestId: string): void {
    this.requests.delete(requestId);
  }

  getByThread(threadId: string): PendingRequestEntry[] {
    return Array.from(this.requests.values()).filter((r) => r.threadId === threadId);
  }

  findMcpElicitationByServer(serverName: string): PendingRequestEntry | undefined {
    return Array.from(this.requests.values()).find(
      (r) => r.method === "mcpServer/elicitation/request" && r.params?.serverName === serverName,
    );
  }

  clear(): void {
    this.requests.clear();
  }
}
