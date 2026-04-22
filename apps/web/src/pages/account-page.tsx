import { useEffect, useState } from "react";
import { getAccount, getAccountRateLimits, loginAccount, logoutAccount } from "../lib/api";
import { AccountCard } from "../components/account-card";
import { RateLimitCard } from "../components/rate-limit-card";
import { CreditsCard } from "../components/credits-card";
import { ApiKeyCard } from "../components/api-key-card";

interface AccountData {
  type: "apiKey" | "chatgpt";
  email?: string;
  name?: string;
  avatarUrl?: string;
  planType?: string;
  apiKey?: string;
}

interface RateLimitsData {
  primary: {
    usedPercent: number;
    windowDurationMins: number | null;
    resetsAt: number | null;
  } | null;
  credits: {
    hasCredits: boolean;
    unlimited: boolean;
    balance: string | null;
  } | null;
}

export function AccountPage() {
  const [account, setAccount] = useState<AccountData | null>(null);
  const [rateLimits, setRateLimits] = useState<RateLimitsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getAccount(), getAccountRateLimits()])
      .then(([accountData, rateLimitsData]: [any, any]) => {
        setAccount(accountData.account ?? null);
        setRateLimits(rateLimitsData.rateLimits ?? null);
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });
  }, []);

  const handleBack = () => {
    window.location.href = "/";
  };

  const handleLogin = async () => {
    const result = await loginAccount();
    if (result?.url) {
      window.location.href = result.url;
    }
  };

  const handleLogout = async () => {
    await logoutAccount();
    setAccount(null);
    setRateLimits(null);
  };

  if (loading) {
    return (
      <div className="account-page">
        <div className="account-page__loading">
          <div className="spinner"></div>
          <p>Loading account...</p>
        </div>
      </div>
    );
  }

  if (!account) {
    return (
      <div className="account-page">
        <div className="account-page__header">
          <button onClick={handleBack} className="back-button">
            Back
          </button>
          <h1>Account</h1>
        </div>
        <div className="account-page__not-logged-in">
          <p>You are not logged in.</p>
          <button onClick={handleLogin} className="login-btn">
            Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="account-page">
      <div className="account-page__header">
        <button onClick={handleBack} className="back-button">
          Back
        </button>
        <h1>Account</h1>
      </div>

      <AccountCard
        type={account.type}
        email={account.email}
        name={account.name}
        avatarUrl={account.avatarUrl}
        planType={account.planType}
        onLogout={handleLogout}
      />

      <ApiKeyCard apiKey={account.apiKey ?? null} />

      {rateLimits?.primary && (
        <RateLimitCard
          usedPercent={rateLimits.primary.usedPercent}
          windowDurationMins={rateLimits.primary.windowDurationMins}
          resetsAt={rateLimits.primary.resetsAt}
        />
      )}

      {rateLimits?.credits && (
        <CreditsCard
          hasCredits={rateLimits.credits.hasCredits}
          unlimited={rateLimits.credits.unlimited}
          balance={rateLimits.credits.balance}
        />
      )}
    </div>
  );
}