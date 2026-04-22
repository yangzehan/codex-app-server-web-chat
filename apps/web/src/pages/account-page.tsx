import { useEffect, useState } from "react";
import { getAccount, getAccountRateLimits, loginAccount, logoutAccount } from "../lib/api";
import { AccountCard } from "../components/account-card";
import { RateLimitCard } from "../components/rate-limit-card";
import { CreditsCard } from "../components/credits-card";
import { ApiKeyCard } from "../components/api-key-card";

type LoginResult =
  | { type: "apiKey" }
  | { type: "chatgpt"; loginId: string; authUrl: string }
  | { type: "chatgptDeviceCode"; loginId: string; verificationUrl: string; userCode: string }
  | { type: "chatgptAuthTokens" };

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
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const fetchAccountData = () => {
    Promise.all([getAccount(), getAccountRateLimits()])
      .then(([accountData, rateLimitsData]: [any, any]) => {
        setAccount(accountData.account ?? null);
        setRateLimits(rateLimitsData.rateLimits ?? null);
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchAccountData();
  }, []);

  const handleBack = () => {
    window.location.href = "/";
  };

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setLoginError(null);

    try {
      const result = await loginAccount() as LoginResult;

      switch (result.type) {
        case "apiKey":
          // API key login is immediate, refresh account data
          fetchAccountData();
          break;
        case "chatgpt":
          // Open OAuth URL in new tab
          window.open(result.authUrl, "_blank");
          break;
        case "chatgptDeviceCode":
          // Show device code - for now just show an alert
          alert(`Please visit ${result.verificationUrl} and enter code: ${result.userCode}`);
          break;
        case "chatgptAuthTokens":
          // Tokens provided directly, refresh account data
          fetchAccountData();
          break;
      }
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : "Login failed");
    } finally {
      setIsLoggingIn(false);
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
          {loginError && <p className="account-page__error">{loginError}</p>}
          <button onClick={handleLogin} className="login-btn" disabled={isLoggingIn}>
            {isLoggingIn ? "Logging in..." : "Login"}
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