import { useState } from "react";
import { CommandOutputCard } from "../components/command-output-card";
import {
  commandExec,
  commandExecWrite,
  commandExecTerminate,
  commandExecResize,
} from "../lib/api";

export function TerminalPage() {
  const [command, setCommand] = useState("");
  const [cwd, setCwd] = useState("");
  const [processes, setProcesses] = useState<Array<{ processId: string; output: string; status: string }>>([]);
  const [loading, setLoading] = useState(false);

  const handleExecute = async () => {
    if (!command.trim()) return;
    setLoading(true);
    try {
      const result = await commandExec({
        command: command.split(" "),
        cwd: cwd || undefined,
        tty: true,
        size: { rows: 24, cols: 80 },
      }) as any;
      setProcesses((prev) => [
        ...prev,
        { processId: result.processId, output: "", status: "running" },
      ]);
      setCommand("");
    } finally {
      setLoading(false);
    }
  };

  const handleTerminate = async (processId: string) => {
    await commandExecTerminate({ processId });
    setProcesses((prev) =>
      prev.map((p) =>
        p.processId === processId ? { ...p, status: "terminated" } : p
      )
    );
  };

  return (
    <div className="terminal-page">
      <h2>Terminal</h2>
      <div className="terminal-input">
        <input
          type="text"
          value={command}
          onChange={(e) => setCommand(e.target.value)}
          placeholder="Enter command..."
          disabled={loading}
        />
        <input
          type="text"
          value={cwd}
          onChange={(e) => setCwd(e.target.value)}
          placeholder="Working directory (optional)"
        />
        <button onClick={handleExecute} disabled={loading || !command.trim()}>
          Execute
        </button>
      </div>
      <div className="processes-list">
        {processes.map((proc) => (
          <div key={proc.processId} className="process-item">
            <CommandOutputCard
              processId={proc.processId}
              output={proc.output}
              status={proc.status as any}
            />
            {proc.status === "running" && (
              <button onClick={() => handleTerminate(proc.processId)}>
                Terminate
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
