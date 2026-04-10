import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

export type LogEntry = {
  timestamp: number;
  source: "stdout" | "stderr";
  threadId: string;
  content: string;
};

export class SqliteLogStore {
  private db: Database.Database;

  constructor(dbPath?: string) {
    const defaultPath = path.join(process.cwd(), "data", "logs.db");
    const finalPath = dbPath ?? defaultPath;
    
    // Ensure directory exists
    const dir = path.dirname(finalPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    this.db = new Database(finalPath);
    this.init();
  }

  private init(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        thread_id TEXT NOT NULL,
        source TEXT NOT NULL CHECK(source IN ('stdout', 'stderr')),
        content TEXT NOT NULL,
        timestamp INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_logs_thread_id ON logs(thread_id);
      CREATE INDEX IF NOT EXISTS idx_logs_timestamp ON logs(timestamp);
    `);
  }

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

    const stmt = this.db.prepare(
      "INSERT INTO logs (thread_id, source, content, timestamp) VALUES (?, ?, ?, ?)"
    );
    stmt.run(fullEntry.threadId, fullEntry.source, fullEntry.content, fullEntry.timestamp);
  }

  getByThread(threadId: string, limit = 1000): LogEntry[] {
    const stmt = this.db.prepare(
      "SELECT thread_id, source, content, timestamp FROM logs WHERE thread_id = ? ORDER BY timestamp ASC LIMIT ?"
    );
    const rows = stmt.all(threadId, limit) as Array<{
      thread_id: string;
      source: "stdout" | "stderr";
      content: string;
      timestamp: number;
    }>;
    
    return rows.map((row) => ({
      threadId: row.thread_id,
      source: row.source,
      content: row.content,
      timestamp: row.timestamp,
    }));
  }

  getAllThreadIds(): string[] {
    const stmt = this.db.prepare(
      "SELECT DISTINCT thread_id FROM logs ORDER BY timestamp DESC"
    );
    const rows = stmt.all() as Array<{ thread_id: string }>;
    return rows.map((row) => row.thread_id);
  }

  getThreadCount(): number {
    const stmt = this.db.prepare("SELECT COUNT(DISTINCT thread_id) as count FROM logs");
    const row = stmt.get() as { count: number };
    return row.count;
  }

  getLogCount(threadId?: string): number {
    if (threadId) {
      const stmt = this.db.prepare("SELECT COUNT(*) as count FROM logs WHERE thread_id = ?");
      const row = stmt.get(threadId) as { count: number };
      return row.count;
    }
    const stmt = this.db.prepare("SELECT COUNT(*) as count FROM logs");
    const row = stmt.get() as { count: number };
    return row.count;
  }

  close(): void {
    this.db.close();
  }
}
