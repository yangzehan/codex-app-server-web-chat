type AccountAdapter = {
  getAccount(params: { refreshToken: boolean }): Promise<unknown>;
  loginAccount(params: { loginId?: string }): Promise<unknown>;
  logoutAccount(): Promise<unknown>;
};

export function registerAccountRoutes(
  app: import("fastify").FastifyInstance,
  adapter: AccountAdapter,
): void {
  app.get("/api/account", async () => {
    return adapter.getAccount({ refreshToken: false });
  });

  app.post<{ Body: { loginId?: string } }>("/api/account/login", async (request) => {
    return adapter.loginAccount(request.body);
  });

  app.post("/api/account/logout", async () => {
    return adapter.logoutAccount();
  });
}
