import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { PendingServerRequest } from "@codex-app-server-webchat/shared";
import { ApprovalSheet } from "./approval-sheet";
import { I18nProvider } from "../i18n/i18n";

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <I18nProvider>{children}</I18nProvider>
);

describe("ApprovalSheet", () => {
  it("shows command approval details with 4 options", () => {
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

    render(<ApprovalSheet request={request} isSubmitting={false} onRespond={onRespond} />, { wrapper });

    expect(screen.getByText("等待批准")).toBeInTheDocument();
    expect(screen.getByText("npm test")).toBeInTheDocument();
    expect(screen.getByText("/workspace")).toBeInTheDocument();

    // 验证4个选项按钮都存在
    expect(screen.getByText("审批通过")).toBeInTheDocument();
    expect(screen.getByText("本次会话接受")).toBeInTheDocument();
    expect(screen.getByText("拒绝并停止")).toBeInTheDocument();
    expect(screen.getByText("拒绝并回复")).toBeInTheDocument();

    // 测试各个按钮点击
    fireEvent.click(screen.getByText("审批通过"));
    expect(onRespond).toHaveBeenCalledWith("accept");

    onRespond.mockClear();
    fireEvent.click(screen.getByText("本次会话接受"));
    expect(onRespond).toHaveBeenCalledWith("acceptForSession");

    onRespond.mockClear();
    fireEvent.click(screen.getByText("拒绝并停止"));
    expect(onRespond).toHaveBeenCalledWith("cancel");
  });

  it("shows file change approval details with 4 options", () => {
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

    render(<ApprovalSheet request={request} isSubmitting={false} onRespond={onRespond} />, { wrapper });

    expect(screen.getByText("文件变更")).toBeInTheDocument();
    expect(screen.getByText("apps/web/src/App.tsx")).toBeInTheDocument();
    expect(screen.getByText("apps/web/src/index.css")).toBeInTheDocument();

    // 验证所有4个选项都存在
    expect(screen.getByText("审批通过")).toBeInTheDocument();
    expect(screen.getByText("本次会话接受")).toBeInTheDocument();
    expect(screen.getByText("拒绝并停止")).toBeInTheDocument();
    expect(screen.getByText("拒绝并回复")).toBeInTheDocument();
  });

  it("shows decline input when clicking Decline & Reply", () => {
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

    render(<ApprovalSheet request={request} isSubmitting={false} onRespond={onRespond} />, { wrapper });

    // 点击 Decline & Reply (拒绝并回复)
    fireEvent.click(screen.getByText("拒绝并回复"));

    // 应该显示输入框
    expect(screen.getByPlaceholderText("输入你的回复内容...")).toBeInTheDocument();
    expect(screen.getByText("请输入拒绝原因：")).toBeInTheDocument();
    expect(screen.getByText("确认发送")).toBeInTheDocument();
    expect(screen.getByText("取消")).toBeInTheDocument();
  });

  it("submits decline with input", () => {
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

    render(<ApprovalSheet request={request} isSubmitting={false} onRespond={onRespond} />, { wrapper });

    // 点击 Decline & Reply
    fireEvent.click(screen.getByText("拒绝并回复"));

    // 输入内容
    fireEvent.change(screen.getByPlaceholderText("输入你的回复内容..."), {
      target: { value: "Not safe to run" },
    });

    // 点击发送
    fireEvent.click(screen.getByText("确认发送"));

    expect(onRespond).toHaveBeenCalledWith("decline", "Not safe to run");
  });

  it("cancels decline input and shows options again", () => {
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

    render(<ApprovalSheet request={request} isSubmitting={false} onRespond={onRespond} />, { wrapper });

    // 点击 Decline & Reply
    fireEvent.click(screen.getByText("拒绝并回复"));

    // 输入内容
    fireEvent.change(screen.getByPlaceholderText("输入你的回复内容..."), {
      target: { value: "Some text" },
    });

    // 点击取消
    fireEvent.click(screen.getByText("取消"));

    // 验证没有调用 onRespond
    expect(onRespond).not.toHaveBeenCalled();

    // 应该重新显示4个选项按钮
    expect(screen.getByText("审批通过")).toBeInTheDocument();
    expect(screen.getByText("本次会话接受")).toBeInTheDocument();
    expect(screen.getByText("拒绝并停止")).toBeInTheDocument();
    expect(screen.getByText("拒绝并回复")).toBeInTheDocument();
  });

  it("disables buttons when isSubmitting is true", () => {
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

    render(<ApprovalSheet request={request} isSubmitting={true} onRespond={onRespond} />, { wrapper });

    // 所有按钮应该被禁用
    const buttons = screen.getAllByRole("button");
    buttons.forEach(button => {
      expect(button).toBeDisabled();
    });
  });
});
