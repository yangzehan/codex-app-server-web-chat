import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { PendingServerRequest } from "@codex-app-server-webchat/shared";
import { ApprovalSheet } from "./approval-sheet";

describe("ApprovalSheet", () => {
  it("shows command approval details with accept and decline", () => {
    const onRespond = vi.fn();
    const request: PendingServerRequest = {
      requestId: "req-1",
      threadId: "thr-1",
      turnId: "turn-1",
      kind: "commandApproval",
      itemId: "cmd-1",
      command: "npm test",
      cwd: "/workspace",
      reason: "Needs approval",
      availableDecisions: ["accept", "decline"],
    };

    render(<ApprovalSheet request={request} isSubmitting={false} onRespond={onRespond} />);

    expect(screen.getByText("Waiting for approval")).toBeInTheDocument();
    expect(screen.getByText("npm test")).toBeInTheDocument();
    expect(screen.getByText("/workspace")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Accept" }));
    fireEvent.click(screen.getByRole("button", { name: "Decline" }));

    expect(onRespond).toHaveBeenNthCalledWith(1, "accept");
    expect(onRespond).toHaveBeenNthCalledWith(2, "decline");
  });

  it("shows file change approval details with accept and decline", () => {
    const onRespond = vi.fn();
    const request: PendingServerRequest = {
      requestId: "req-2",
      threadId: "thr-1",
      turnId: "turn-1",
      kind: "fileChangeApproval",
      itemId: "patch-1",
      reason: "Will update files",
      changesSummary: [
        { path: "apps/web/src/App.tsx", kind: "update" },
        { path: "apps/web/src/index.css", kind: "update" },
      ],
    };

    render(<ApprovalSheet request={request} isSubmitting={false} onRespond={onRespond} />);

    expect(screen.getByText("File changes")).toBeInTheDocument();
    expect(screen.getByText("apps/web/src/App.tsx")).toBeInTheDocument();
    expect(screen.getByText("apps/web/src/index.css")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Accept" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Decline" })).toBeInTheDocument();
  });
});
