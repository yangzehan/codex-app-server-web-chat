# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Local single-user WebChat MVP for `codex app-server`. A monorepo with three workspaces:

- **apps/bff**: Node.js BFF (Fastify) that starts `codex app-server`, speaks stdio JSON-RPC, normalizes rollout events, and serves HTTP/SSE routes.
- **apps/web**: React + Vite chat shell with thread sidebar, ChatGPT-style timeline, collapsible activity cards, and composer.
- **packages/shared**: shared protocol/view-model/UI-event types plus history/live projection helpers.

## Prerequisites

- Node.js 22+
- npm 11+
- A working `codex` binary on PATH

## Commands

```bash
# Install dependencies
npm install

# Start both apps (BFF + Web)
npm run dev

# Run individually
npm run dev -w apps/bff
npm run dev -w apps/web

# Run tests
npm test --workspaces --if-present

# Run a single package's tests
npm test -w packages/shared

# Build all packages
npm run build

# Run e2e tests (Playwright)
npm run e2e
```

## Environment Variables

- `PORT`: BFF listen port (default `8787`)
- `CODEX_BIN`: path to the `codex` binary (default `codex`)
- `CODEX_APP_SERVER_LISTEN`: app-server transport (default `stdio://`)
- `CODEX_MODEL`: default model surfaced in bootstrap metadata

## Architecture

### BFF (apps/bff)

The BFF wraps `codex app-server` as a child process communicating via stdio JSON-RPC:

1. **ProcessManager** (`src/app-server/process-manager.ts`) - spawns and manages the `codex app-server` child process
2. **JsonRpcClient** (`src/app-server/jsonrpc-client.ts`) - bidirectional JSON-RPC communication over stdin/stdout
3. **EventNormalizer** (`src/app-server/event-normalizer.ts`) - transforms raw app-server events into normalized format
4. **SessionAdapter** (`src/app-server/session-adapter.ts`) - bridges JSON-RPC calls to BFF API routes
5. **EventRouter** (`src/app-server/event-router.ts`) - routes events to subscribed threads for SSE streaming

HTTP routes are registered in `src/routes/` for bootstrap, threads, turns, server-requests, logs, and streaming.

### Web (apps/web)

React + Vite application using Zustand for state management:

- `src/store/session-store.ts` - main session state
- `src/components/chat-timeline.tsx` - renders the message timeline with activity cards
- `src/components/activity-cards/*.tsx` - plan, reasoning, command, file-change, error, fallback cards
- `src/components/skills-modal.tsx` - skills quick-access modal
- `src/components/skills-menu.tsx` - skills menu in composer
- `src/components/mcp-modal.tsx` - MCP quick-access modal
- `src/components/mcp-menu.tsx` - MCP menu in composer
- `src/pages/skills-page.tsx` - skills market listing page
- `src/pages/skill-detail-page.tsx` - individual skill detail page
- `src/pages/mcp-page.tsx` - MCP server listing page
- `src/pages/mcp-detail-page.tsx` - individual MCP server detail page
- `src/lib/sse.ts` - SSE client for live event streaming
- `src/lib/api.ts` - HTTP API client

### Shared (packages/shared)

- `src/protocol.ts` - request/response types generated from app-server schema
- `src/view-model.ts` - view model types for thread/turn/activity
- `src/ui-events.ts` - UI event types for live updates
- `src/normalization.ts` - functions to normalize app-server events to UI events
- `src/live-ui-events.test.ts` - tests the live event projection

## API Surface

The BFF exposes:

- `GET /api/session/bootstrap` - session bootstrap metadata
- `GET /api/threads` - list all threads
- `POST /api/threads` - create new thread
- `GET /api/threads/:threadId` - get thread details
- `POST /api/threads/:threadId/turns` - send a turn to a thread
- `GET /api/threads/:threadId/stream` - SSE stream for thread events
- `POST /api/threads/:threadId/requests/:requestId` - respond to server requests
- `GET /api/logs/:threadId` - get stdout/stderr logs for a thread

## Phase 1 Limits

- Approvals are auto-declined in the BFF
- Only the active thread is streamed to the browser
- No MCP, skills, or apps management UI yet
- Thread timeline focuses on: `plan`, `reasoning`, `commandExecution`, `fileChange`, `error`, and fallback cards

## MCP Integration (Phase 2)

- `GET /api/mcp` - list MCP servers from app-server
- `/mcp` command in composer shows command autocomplete
- Sending `/mcp` displays MCP server list as activity card
- MCP page at `/mcp` with search and card grid
- MCP detail page at `/mcp/:serverName` shows tools/resources

## Skills Integration (Phase 2)

- `GET /api/skills` - list available skills from app-server
- `GET /api/skills/read?path=<filepath>` - read skill file content
- `GET /api/skills/file?path=<filepath>` - serve skill icon files
- `/skills` command in composer opens skills modal
  - Skills page at `/skills` with search and card grid
- Skill detail page at `/skills/:cwd/:name` shows skill metadata

## Development Workflow

- Use superpowers:subagent-driven-development for feature implementation
- Create team with TeamCreate for coordinated multi-agent work
- Use agent-browser for dogfood testing
- Test in worktree before merging to master

## Build Notes

- Adding new packages to shared requires paths config in tsconfig
- Run npm run build --workspaces --if-present after adding new files

## 禁止使用自带的写、读工具来对项目内的文件进行搜索，改为使用ij_mcp来写、读项目内的文件。
## 禁止使用ij_mcp来读、写项目外的文件
## 禁止使用 Bash 中的 sed/echo/cat 等命令修改项目内文件，必须使用 mcp__ij-mcp__ 系列的编辑工具
## projectPath: "//wsl.localhost/Ubuntu-24.04/home/yzh/job/codex-app-server-web-chat"
## 优先使用obsidian-cli搜索关于codex的技术知识
## 前端开发工作流 - 涉及前端开发时，必须先加载 frontend-design 技能；修改代码后，必须使用 npm run dev 启动应用；启动后使用 agent-browser dogfood 技能验证功能是否正常
