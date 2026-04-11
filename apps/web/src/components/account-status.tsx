interface AccountStatusProps {
  account: {
    email?: string;
    name?: string;
    avatarUrl?: string;
  } | null;
  onLogin: () => void;
  onLogout: () => void;
}

export function AccountStatus({ account, onLogin, onLogout }: AccountStatusProps) {
  if (!account) {
    return (
      <div className="account-status account-status--logged-out">
        <span className="account-status__label">Not logged in</span>
        <button onClick={onLogin} className="account-btn">
          Login
        </button>
      </div>
    );
  }

  return (
    <div className="account-status account-status--logged-in">
      {account.avatarUrl && (
        <img src={account.avatarUrl} alt="" className="account-status__avatar" />
      )}
      <div className="account-status__info">
        <span className="account-status__name">{account.name}</span>
        <span className="account-status__email">{account.email}</span>
      </div>
      <button onClick={onLogout} className="account-btn account-btn--logout">
        Logout
      </button>
    </div>
  );
}
