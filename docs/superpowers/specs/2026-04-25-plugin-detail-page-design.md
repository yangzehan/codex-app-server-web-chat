# Plugin Detail Page Design

## Overview

Integrate the "插件详情读取" capability from CSV row 19. Create a plugin detail page that displays full plugin information when a user clicks on a plugin card in the PluginsPage.

## Files to Create/Modify

### Create
- `apps/web/src/pages/plugin-detail-page.tsx` - Plugin detail page component

### Modify
- `apps/web/src/pages/plugins-page.tsx` - Add click navigation to detail page
- `apps/web/src/store/session-store.ts` - Add `fetchPluginDetail()` method
- `apps/web/src/App.tsx` - Add `pluginDetail` route type and rendering

## Session Store Changes

```typescript
// Add to SessionState interface
fetchPluginDetail(marketplaceName: string, marketplacePath: string): Promise<PluginDetail>;

// Add to SessionState implementation
async fetchPluginDetail(marketplaceName: string, marketplacePath: string): Promise<PluginDetail> {
  const response = await readPlugin(marketplaceName, marketplacePath);
  return response as PluginDetail;
}
```

## Route Type

```typescript
type Route = { type: "home" } | /* ... */ | { type: "pluginDetail"; marketplaceName: string; marketplacePath: string };
```

Pattern: `path.match(/^\/plugins\/(.+)$/)` where the capture group is `marketplaceName/marketplacePath`

## Layout Structure

### Header (Sticky)
- Height: `52px`
- Background: `#212121`
- Left: Back button (36x36, 8px radius) with arrow icon
- Center: Plugin name (18px, weight 600)

### Content Area
- Max width content column: `768px`
- Padding top: `24px`
- Vertical stack of cards with `16px` gap

### Cards
- Background: `#303030`
- Border radius: `10px`
- Padding: `20px`

### Information Sections

1. **Basic Info Card**
   - Name (24px, bold)
   - Description (16px, secondary color, if present)
   - Marketplace path (14px, secondary color)

2. **Skills Card** (if skills.length > 0)
   - Title: "Skills"
   - List of skill names with skill icon

3. **Apps Card** (if apps.length > 0)
   - Title: "Apps"
   - List of app names

4. **MCP Servers Card** (if mcpServers.length > 0)
   - Title: "MCP Servers"
   - List of server names

## Style Tokens

```css
--bg-main: #212121;
--bg-card: #303030;
--text-primary: #ffffff;
--text-secondary: #afafaf;
--accent-blue: #99CEFF;
--radius-md: 10px;
--control-size: 36px;
--icon-sm: 20px;
```

## API

Already defined in BFF:
- `GET /api/plugins/:marketplaceName/*` → `readPlugin({ marketplaceName, marketplacePath })`

Already defined in Web:
- `readPlugin(marketplaceName, marketplacePath)` in `apps/web/src/lib/api.ts`
