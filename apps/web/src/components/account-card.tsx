interface AccountCardProps {
  type: "apiKey" | "chatgpt";
  email?: string;
  name?: string;
  avatarUrl?: string;
  planType?: string;
  requiresOpenaiAuth?: boolean;
  onLogout: () => void;
}

export function AccountCard({ type, email, name, avatarUrl, planType, requiresOpenaiAuth, onLogout }: AccountCardProps) {
  return (
    <div className="account-card">
      <h3>账户信息</h3>
      <div className="account-card__content">
        {avatarUrl && (
          <img src={avatarUrl} alt="" className="account-card__avatar" />
        )}
        <div className="account-card__info">
          {name && <span className="account-card__name">{name}</span>}
          {email && <span className="account-card__email">{email}</span>}
          <span className="account-card__type">
            账户类型: {type === "chatgpt" ? `ChatGPT (${planType || "unknown"})` : "API Key"}
          </span>
          {requiresOpenaiAuth && (
            <span className="account-card__warning">
              需要 OpenAI 认证
            </span>
          )}
        </div>
        <button onClick={onLogout} className="account-card__logout">
          Logout
        </button>
      </div>
    </div>
  );
}
