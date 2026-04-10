import type { CollabAgentTool, CollabAgentToolCallStatus } from "@codex-app-server-webchat/shared";

export function CollabAgentCard({
  tool,
  status,
  senderThreadId,
  receiverThreadIds,
  prompt,
  model,
}: {
  tool: CollabAgentTool;
  status: CollabAgentToolCallStatus;
  senderThreadId: string;
  receiverThreadIds: string[];
  prompt: string | null;
  model: string | null;
}) {
  return (
    <div className="activity-card__stack activity-card__collab-agent">
      <div className="collab-agent__header">
        <span className="collab-agent__icon">👥</span>
        <span className="collab-agent__tool">{tool}</span>
        <span className="collab-agent__status">{status}</span>
      </div>
      <div className="collab-agent__agents">
        <span className="collab-agent__label">Agents:</span>
        {receiverThreadIds.length} spawned
      </div>
      {model && (
        <div className="collab-agent__model">
          <span className="collab-agent__label">Model:</span> {model}
        </div>
      )}
    </div>
  );
}
