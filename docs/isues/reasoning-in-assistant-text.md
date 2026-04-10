# Issue: Thinking/Reasoning Content Appears in assistantText Instead of Separated as Reasoning Cards

## Problem

When Codex app-server sends thinking/reasoning content, it appears in the `assistantText` field of the message bubble, mixed together with the final response text. This makes the thinking process visible to users in the main chat area, which is not the intended behavior.

### Observed Behavior

In thread `019d7810-4b5f-7531-b391-6841fe124429`:

```
assistantText: "我先读取会话启动相关的技能说明，确认这一轮该如何协作。\n你好。请直接说你的目标，我会先看代码和上下文，再动手处理。"
```

The thinking content "我先读取会话启动相关的技能说明，确认这一轮该如何协作。" and the final response "你好。请直接说你的目标..." are concatenated in the same `assistantText` field.

In thread `019d6754-2f4b-7b13-b411-6c394a918416`, the `assistantText` contains multiple retry attempts:

```
assistantText: "\n你好！我是 Codex CLI 的编码助手...\n你好！我是 Codex CLI，一个由 OpenAI 驱动的终端编程助手...\n你好！我是 Codex CLI，一个由 OpenAI 驱动的智能编程助手..."
```

## Expected Behavior

Thinking/reasoning content should:
1. Appear in separate `reasoning` activity cards (displayed in the side panel when expanded)
2. NOT appear in the `assistantText` field of the main message bubble

The UI correctly shows a "thought strip" with a count of reasoning items (e.g., "1 step, 3 reason..."), but the thinking content itself leaks into the message bubble.

## Root Cause Analysis

The Codex app-server sends thinking content through two separate channels simultaneously:

1. **`item/agentMessage/delta`** → enters `assistantText` (rendered in message bubble) ❌
2. **`item/reasoning/textDelta`** → enters reasoning activity cards (displayed in side panel) ✅

This dual-stream behavior causes thinking content to appear in both places when it should only appear in the reasoning cards.

For the first thread case, the thinking content is stored directly in the `agentMessage.text` field without a corresponding separate `reasoning` item, indicating the thinking was sent via `agentMessage/delta` instead of `reasoning/*` events.

## Data from API

Thread `019d6754-2f4b-7b13-b411-6c394a918416` has:
- `activityCards` with 6 reasoning cards (correctly structured)
- `assistantText` containing multiple concatenated response attempts (incorrect)

Thread `019d7810-4b5f-7531-b391-6841fe124429` has:
- Only 1 `commandExecution` activity card
- `assistantText` containing both thinking and response (no reasoning card)

## Potential Solutions

### Option A: Frontend Filtering
In `AssistantTurnBlock` or `ChatTimeline`, when rendering `assistantText`, check if the turn has reasoning cards. If so, attempt to filter out thinking content from the displayed text.

**Pros**: No changes to BFF or app-server required
**Cons**: Heuristic-based, may not be reliable

### Option B: BFF Normalization
In `normalization.ts`, modify `projectTurn()` to detect and exclude thinking content from `assistantText` when reasoning cards exist.

**Pros**: Keeps filtering logic on the server side
**Cons**: Requires careful pattern matching

### Option C: App-Server Fix
Report this as a bug to the Codex app-server team - thinking content should NOT be sent via `agentMessage/delta` when a separate `reasoning` item exists.

**Pros**: Fixes the root cause
**Cons**: Requires app-server changes outside this repo

## Impact

- User experience: Thinking content is confusingly mixed with final responses
- The "thought strip" UI correctly shows reasoning activity, but the thinking text itself is visible in the wrong place
- This affects both live streaming and historical thread loading

## Recommendation

This appears to be app-server behavior where thinking content is incorrectly sent via `agentMessage` instead of (or in addition to) `reasoning` items. The fix should ideally be in the app-server, but if that's not possible, Option B (BFF normalization) could provide a workaround.
