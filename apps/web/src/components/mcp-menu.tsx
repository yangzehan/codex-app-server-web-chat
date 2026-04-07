interface McpMenuProps {
  onNavigate?: (path: string) => void;
}

export function McpMenu({ onNavigate }: McpMenuProps) {
  const handleNavigateToMcpPage = () => {
    if (onNavigate) {
      onNavigate("/mcp");
    } else {
      window.location.href = "/mcp";
    }
  };

  return (
    <div className="mcp-menu">
      <button
        className="mcp-menu__trigger"
        onClick={handleNavigateToMcpPage}
        aria-label="MCP menu"
      >
        <span className="icon">🔌</span>
        <span className="label">MCP</span>
      </button>
    </div>
  );
}
