export interface Command {
  name: string;
  description: string;
}

export const commands: Command[] = [
  { name: "mcp", description: "Show MCP servers list" },
  { name: "skills", description: "Show skills list" },
  { name: "config", description: "Open configuration" },
];

export function filterCommands(query: string): Command[] {
  const lowerQuery = query.toLowerCase();
  return commands.filter((cmd) => cmd.name.toLowerCase().startsWith(lowerQuery));
}
