export type LogEntry = {
  timestamp: number;
  source: "stdout" | "stderr";
  threadId: string;
  content: string;
};

export class AppServerLogger {
  private readonly logs = new Map<string, LogEntry[]>();

  appendStdout(threadId: string, content: string): void {
    this.append({ source: "stdout", threadId, content });
  }

  appendStderr(threadId: string, content: string): void {
    this.append({ source: "stderr", threadId, content });
  }

  private append(entry: Omit<LogEntry, "timestamp">): void {
    const fullEntry: LogEntry = {
      ...entry,
      timestamp: Date.now(),
    };
    const entries = this.logs.get(entry.threadId) ?? [];
    entries.push(fullEntry);
    this.logs.set(entry.threadId, entries);
  }

  getByThread(threadId: string): LogEntry[] {
    return this.logs.get(threadId) ?? [];
  }

  getAllThreadIds(): string[] {
    return Array.from(this.logs.keys());
  }
}