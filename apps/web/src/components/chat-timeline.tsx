import { useEffect, useState } from "react";
import type { ThreadViewModel } from "@codex-app-server-webchat/shared";
import { ActivityPanel } from "./activity-panel";
import { AssistantTurnBlock } from "./assistant-turn-block";
import { EmptyState } from "./empty-state";
import { UserBubble } from "./user-bubble";

export type ChatStageLayout = "centered" | "edge-rail";

function getAutoExpandedTurnId(timeline: ThreadViewModel["timeline"]) {
  for (let index = timeline.length - 1; index >= 0; index -= 1) {
    const turn = timeline[index];
    if (turn.status === "inProgress" && turn.activityCards.length > 0) {
      return turn.turnId;
    }
  }

  return null;
}

export function ChatTimeline({
  timeline,
  onLayoutChange,
}: {
  timeline: ThreadViewModel["timeline"];
  onLayoutChange?: (layout: ChatStageLayout) => void;
}) {
  const [expandedTurnId, setExpandedTurnId] = useState<string | null>(() => getAutoExpandedTurnId(timeline));

  useEffect(() => {
    const autoExpandedTurnId = getAutoExpandedTurnId(timeline);

    if (autoExpandedTurnId) {
      setExpandedTurnId(autoExpandedTurnId);
      return;
    }

    setExpandedTurnId((current) => {
      if (!current) {
        return null;
      }

      return timeline.some((turn) => turn.turnId === current && turn.activityCards.length > 0) ? current : null;
    });
  }, [timeline]);

  const layout: ChatStageLayout = expandedTurnId ? "edge-rail" : "centered";

  useEffect(() => {
    onLayoutChange?.(layout);
  }, [layout, onLayoutChange]);

  if (timeline.length === 0) {
    return <EmptyState title="No messages yet" description="Pick a thread or send the first prompt." />;
  }

  const expandedTurn = expandedTurnId
    ? timeline.find((turn) => turn.turnId === expandedTurnId && turn.activityCards.length > 0) ?? null
    : null;

  return (
    <div
      className="chat-stage"
      data-testid="chat-stage"
      data-layout={layout}
      data-rail-open={expandedTurn ? "true" : "false"}
    >
      <div className="chat-stage__stream">
        {timeline.map((turn) => (
          <article key={turn.turnId} className="chat-timeline__turn">
            <UserBubble text={turn.userText} />
            <AssistantTurnBlock
              assistantText={turn.assistantText}
              activityCards={turn.activityCards}
              status={turn.status}
              isActivityOpen={turn.turnId === expandedTurnId}
              onToggleActivity={() => {
                setExpandedTurnId((current) => (current === turn.turnId ? null : turn.turnId));
              }}
            />
          </article>
        ))}
      </div>
      {expandedTurn ? (
        <aside className="chat-stage__rail" role="region" aria-label="Reasoning details">
          <ActivityPanel activityCards={expandedTurn.activityCards} status={expandedTurn.status} />
        </aside>
      ) : null}
    </div>
  );
}
