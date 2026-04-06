export type AppServerConfig = {
  binary: string;
  listen: string;
  args: string[];
};

export const appServerConfig: AppServerConfig = (() => {
  const listen = process.env.CODEX_APP_SERVER_LISTEN ?? "stdio://";
  return {
    binary: process.env.CODEX_BIN ?? "codex",
    listen,
    args: ["app-server", "--listen", listen]
  };
})();
