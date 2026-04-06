import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ActivityPanel } from "./activity-panel";

describe("ActivityPanel", () => {
  it("wraps multiple process cards inside a single grouped container", () => {
    render(
      <ActivityPanel
        activityCards={[
          {
            id: "plan_1",
            kind: "plan",
            text: "1. Inspect\n2. Fix",
          },
          {
            id: "cmd_1",
            kind: "commandExecution",
            command: "npm test",
            cwd: "/workspace",
            status: "completed",
            output: "ok",
            exitCode: 0,
            durationMs: 100,
          },
        ]}
      />,
    );

    const group = screen.getByTestId("activity-group");
    expect(group).toBeInTheDocument();
    expect(within(group).getByText((content) => content.includes("2 process events"))).toBeInTheDocument();
    expect(within(group).getAllByTestId("activity-item")).toHaveLength(2);
  });
});
