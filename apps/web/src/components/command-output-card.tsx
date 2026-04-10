import React from "react";

interface CommandOutputCardProps {
  processId: string;
  output: string;
  status: "running" | "completed" | "terminated";
}

export function CommandOutputCard({ processId, output, status }: CommandOutputCardProps) {
  return (
    <div className="command-output-card" data-status={status}>
      <div className="card-header">
        <span className="process-id">Process: {processId}</span>
        <span className={`status status-${status}`}>{status}</span>
      </div>
      <pre className="command-output">{output}</pre>
    </div>
  );
}
