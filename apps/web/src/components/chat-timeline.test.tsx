import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ChatTimeline } from "./chat-timeline";

describe("ChatTimeline", () => {
  it("opens reasoning details in a side rail when the thought summary is toggled", () => {
    render(
      <ChatTimeline
        timeline={[
          {
            turnId: "turn_1",
            status: "completed",
            userText: "Design a bridge service",
            assistantText: "Start with a thin event adapter and a guarded execution layer.",
            activityCards: [
              {
                id: "reasoning_1",
                kind: "reasoning",
                summary: ["Mapped risks and delivery order."],
                content: ["Need a stable transport boundary before connecting chat surfaces."],
              },
            ],
          },
        ]}
      />,
    );

    expect(screen.queryByRole("region", { name: "Reasoning details" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Open thoughts" }));

    const rail = screen.getByRole("region", { name: "Reasoning details" });
    expect(screen.getByTestId("chat-stage")).toHaveAttribute("data-rail-open", "true");
    expect(screen.getByTestId("chat-stage")).toHaveAttribute("data-layout", "edge-rail");
    expect(rail).toBeInTheDocument();
    expect(rail).toHaveTextContent("Mapped risks and delivery order.");
  });

  it("auto-opens reasoning details for an in-progress turn", () => {
    render(
      <ChatTimeline
        timeline={[
          {
            turnId: "turn_live",
            status: "inProgress",
            userText: "Give me the MVP architecture and safety model.",
            assistantText: "",
            activityCards: [
              {
                id: "plan_1",
                kind: "plan",
                text: "1. Define transport\n2. Add auth boundary",
              },
            ],
          },
        ]}
      />,
    );

    expect(screen.getByTestId("chat-stage")).toHaveAttribute("data-rail-open", "true");
    expect(screen.getByRole("region", { name: "Reasoning details" })).toBeInTheDocument();
  });
});
