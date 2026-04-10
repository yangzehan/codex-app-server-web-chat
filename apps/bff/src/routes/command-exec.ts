type CommandExecAdapter = {
  commandExec(params: {
    command: string[];
    processId?: string | null;
    tty?: boolean;
    streamStdin?: boolean;
    streamStdoutStderr?: boolean;
    outputBytesCap?: number | null;
    disableOutputCap?: boolean;
    disableTimeout?: boolean;
    timeoutMs?: number | null;
    cwd?: string | null;
    env?: Record<string, string | null> | null;
    size?: { rows: number; cols: number } | null;
  }): Promise<unknown>;
  commandExecWrite(params: {
    processId: string;
    deltaBase64?: string | null;
    closeStdin?: boolean;
  }): Promise<unknown>;
  commandExecTerminate(params: {
    processId: string;
  }): Promise<unknown>;
  commandExecResize(params: {
    processId: string;
    size: { rows: number; cols: number };
  }): Promise<unknown>;
};

export function registerCommandExecRoutes(
  app: FastifyInstance,
  adapter: CommandExecAdapter
): void {
  app.post<{ Body: { command: string[]; processId?: string; tty?: boolean; cwd?: string; size?: { rows: number; cols: number } } }>(
    "/api/command/exec",
    async (request) => {
      return adapter.commandExec(request.body as any);
    }
  );

  app.post<{ Body: { processId: string; deltaBase64?: string; closeStdin?: boolean } }>(
    "/api/command/exec/write",
    async (request) => {
      return adapter.commandExecWrite(request.body as any);
    }
  );

  app.post<{ Body: { processId: string } }>(
    "/api/command/exec/terminate",
    async (request) => {
      return adapter.commandExecTerminate(request.body);
    }
  );

  app.post<{ Body: { processId: string; size: { rows: number; cols: number } } }>(
    "/api/command/exec/resize",
    async (request) => {
      return adapter.commandExecResize(request.body);
    }
  );
}
