import type { ChildProcessWithoutNullStreams } from "node:child_process";
import { spawn } from "node:child_process";
import { appServerConfig, AppServerConfig } from "../config";

export type AppServerProcessManager = {
  start(): Promise<void>;
  stop(): Promise<void>;
  restart(): Promise<void>;
  stdin: NodeJS.WritableStream;
  stdout: NodeJS.ReadableStream;
  stderr: NodeJS.ReadableStream;
  readonly stderrLogs: string;
};

type ProcessManagerOptions = {
  config?: AppServerConfig;
  spawn?: typeof spawn;
};

export class DefaultAppServerProcessManager implements AppServerProcessManager {
  private child: ChildProcessWithoutNullStreams | null = null;
  private bootstrapPromise: Promise<void> | null = null;
  private readonly spawnFn: typeof spawn;
  private readonly config: AppServerConfig;
  private stderrTail = "";
  private readonly maxTailLength = 4096;

  constructor(options: ProcessManagerOptions = {}) {
    this.spawnFn = options.spawn ?? spawn;
    this.config = options.config ?? appServerConfig;
  }

  get stdin(): NodeJS.WritableStream {
    return this.getChild().stdin;
  }

  get stdout(): NodeJS.ReadableStream {
    return this.getChild().stdout;
  }

  get stderr(): NodeJS.ReadableStream {
    return this.getChild().stderr;
  }

  get stderrLogs(): string {
    return this.stderrTail;
  }

  async start(): Promise<void> {
    if (this.child) {
      return;
    }
    if (this.bootstrapPromise) {
      return this.bootstrapPromise;
    }

    const child = this.spawnFn(this.config.binary, this.config.args, {
      stdio: ["pipe", "pipe", "pipe"],
      env: process.env,
      cwd: process.cwd()
    });
    this.child = child;

    child.stderr.setEncoding("utf8");
    child.stdout.setEncoding("utf8");
    child.stderr.on("data", (chunk) => this.recordStderr(chunk));
    child.once("exit", () => {
      this.child = null;
    });

    this.bootstrapPromise = new Promise<void>((resolve, reject) => {
      let settled = false;
      const cleanup = () => {
        child.off("spawn", onSpawn);
        child.off("exit", onExit);
        child.off("error", onError);
        this.bootstrapPromise = null;
      };

      const onSpawn = () => {
        if (settled) {
          return;
        }
        settled = true;
        cleanup();
        resolve();
      };

      const onExit = (code: number | null, signal: NodeJS.Signals | null) => {
        if (settled) {
          return;
        }
        settled = true;
        cleanup();
        reject(
          new Error(
            `codex app-server exited during bootstrap (code=${code ?? "unknown"} signal=${signal ?? "none"})`
          )
        );
      };

      const onError = (error: Error) => {
        if (settled) {
          return;
        }
        settled = true;
        cleanup();
        reject(error);
      };

      child.once("spawn", onSpawn);
      child.once("exit", onExit);
      child.once("error", onError);
    });

    return this.bootstrapPromise;
  }

  async stop(): Promise<void> {
    const child = this.child;
    if (!child) {
      return;
    }

    await new Promise<void>((resolve) => {
      child.once("exit", () => resolve());
      child.kill("SIGTERM");
    });
  }

  async restart(): Promise<void> {
    await this.stop();
    await this.start();
  }

  private getChild(): ChildProcessWithoutNullStreams {
    if (!this.child) {
      throw new Error("app-server is not running");
    }
    return this.child;
  }

  private recordStderr(chunk: string | Buffer): void {
    const text = typeof chunk === "string" ? chunk : chunk.toString("utf8");
    this.stderrTail = (this.stderrTail + text).slice(-this.maxTailLength);
  }
}

export const createAppServerProcessManager = (
  options?: ProcessManagerOptions
): AppServerProcessManager => {
  return new DefaultAppServerProcessManager(options);
};
