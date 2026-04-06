import type { Writable, Readable } from "node:stream";

type JsonRpcError = {
  code: number;
  message: string;
  data?: unknown;
};

type JsonRpcMessage = { jsonrpc: "2.0" } & Record<string, unknown>;

type PendingRequest = {
  resolve: (value: unknown) => void;
  reject: (reason?: unknown) => void;
};

type JsonRpcClientStreams = {
  stdin: Writable;
  stdout: Readable;
};

export class JsonRpcClient {
  private nextId = 1;
  private readonly pending = new Map<string | number, PendingRequest>();
  private readonly notificationListeners = new Set<(message: unknown) => void>();
  private readonly serverRequestListeners = new Set<(message: unknown) => void>();
  private readBuffer = "";

  public readonly stdin: Writable;
  public readonly stdout: Readable;

  constructor(streams: JsonRpcClientStreams) {
    if (!streams.stdin || !streams.stdout) {
      throw new Error("JsonRpcClient requires stdin and stdout streams");
    }
    this.stdin = streams.stdin;
    this.stdout = streams.stdout;
    this.stdout.on("data", (chunk) => {
      this.collectChunk(chunk);
    });
  }

  async request<T>(method: string, params?: unknown): Promise<T> {
    const id = this.nextId++;
    const payload = { jsonrpc: "2.0", id, method, params };
    return new Promise<T>((resolve, reject) => {
      this.pending.set(id, {
        resolve: (value) => resolve(value as T),
        reject,
      });
      this.write(payload);
    });
  }

  notify(method: string, params?: unknown): void {
    this.write({ jsonrpc: "2.0", method, params });
  }

  respond(id: string | number, result: unknown): void {
    this.write({ jsonrpc: "2.0", id, result });
  }

  respondError(id: string | number, error: JsonRpcError): void {
    this.write({ jsonrpc: "2.0", id, error });
  }

  onNotification(listener: (message: unknown) => void): () => void {
    this.notificationListeners.add(listener);
    return () => this.notificationListeners.delete(listener);
  }

  onServerRequest(listener: (message: unknown) => void): () => void {
    this.serverRequestListeners.add(listener);
    return () => this.serverRequestListeners.delete(listener);
  }

  private collectChunk(chunk: Buffer | string): void {
    this.readBuffer += Buffer.isBuffer(chunk) ? chunk.toString("utf8") : chunk;
    let newlineIdx: number;
    while ((newlineIdx = this.readBuffer.indexOf("\n")) >= 0) {
      const rawLine = this.readBuffer.slice(0, newlineIdx).trim();
      this.readBuffer = this.readBuffer.slice(newlineIdx + 1);
      if (!rawLine) {
        continue;
      }
      this.dispatchMessage(rawLine);
    }
  }

  private dispatchMessage(raw: string): void {
    let message: JsonRpcMessage;
    try {
      message = JSON.parse(raw);
    } catch {
      return;
    }

    const { method } = message;
    const rawId = message.id;
    const hasRequestId = typeof rawId === "string" || typeof rawId === "number";
    const hasResult = Object.prototype.hasOwnProperty.call(message, "result");
    const hasError = Object.prototype.hasOwnProperty.call(message, "error");

    if (hasRequestId && (hasResult || hasError)) {
      const pending = this.pending.get(rawId);
      if (!pending) {
        return;
      }
      this.pending.delete(rawId);
      if (hasError) {
        const { error } = message as unknown as { error: JsonRpcError };
        const err = new Error(error?.message ?? `JSON-RPC error code ${error?.code}`);
        Object.assign(err, { code: error?.code, data: error?.data });
        pending.reject(err);
      } else {
        const { result } = message as unknown as { result: unknown };
        pending.resolve(result);
      }
      return;
    }

    if (method && hasRequestId) {
      this.serverRequestListeners.forEach((listener) => listener(message));
      return;
    }

    if (method) {
      this.notificationListeners.forEach((listener) => listener(message));
    }
  }

  private write(payload: unknown): void {
    try {
      this.stdin.write(JSON.stringify(payload) + "\n");
    } catch (error) {
      // best-effort rejection for outstanding request matching this write
      if (payload && typeof payload === "object" && "id" in payload) {
        const id = (payload as { id?: string | number }).id;
        if (id !== undefined) {
          const pending = this.pending.get(id);
          if (pending) {
            pending.reject(error);
            this.pending.delete(id);
          }
        }
      }
    }
  }
}
