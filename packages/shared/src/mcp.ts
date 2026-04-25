export type McpAuthStatus = "unsupported" | "notLoggedIn" | "bearerToken" | "oAuth" | "authenticating" | "authenticated" | "error";

export interface Tool {
  name: string;
  description?: string;
  inputSchema?: Record<string, unknown>;
}

export interface Resource {
  uri: string;
  name?: string;
  description?: string;
  mimeType?: string;
}

export interface ResourceTemplate {
  uriTemplate: string;
  name?: string;
  description?: string;
  mimeType?: string;
}

export interface McpServerStatus {
  name: string;
  tools: Record<string, Tool>;
  resources: Resource[];
  resourceTemplates: ResourceTemplate[];
  authStatus: McpAuthStatus;
}
