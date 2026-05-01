import { useEffect, useState } from "react";
import { getAccount, getAccountRateLimits, loginAccount, logoutAccount } from "../lib/api";
import { subscribeGlobalStream } from "../lib/sse";
import { AccountCard } from "../components/account-card";
import { RateLimitCard } from "../components/rate-limit-card";
import { CreditsCard } from "../components/credits-card";
import { ApiKeyCard } from "../components/api-key-card";
import { useI18n } from "../i18n/i18n";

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
  requiresOpenaiAuth?: boolean;
}

interface RateLimitWindow {
  usedPercent: number;
  windowDurationMins: number | null;
  resetsAt: number | null;
}

interface RateLimitsData {
  limitId?: string | null;
  limitName?: string | null;
  primary: RateLimitWindow | null;
  secondary: RateLimitWindow | null;
  credits: {
    hasCredits: boolean;
    unlimited: boolean;
    balance: string | null;
  } | null;
  planType?: string | null;
}

function getWindowLabel(windowDurationMins: number | null): string {
  if (!windowDurationMins) return "API 速率限制";
  // 5小时 = 300分钟
  if (windowDurationMins === 300) return "5小时窗口";
  // 周 = 10080分钟
  if (windowDurationMins === 10080) return "周窗口";
  // 其他情况显示分钟数
  return `${windowDurationMins} 分钟窗口`;
}

export function AccountPage() {
  const { t } = useI18n();
  const [account, setAccount] = useState<AccountData | null>(null);
  const [rateLimits, setRateLimits] = useState<RateLimitsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [showApiKeyInput, setShowApiKeyInput] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [deviceCode, setDeviceCode] = useState<{ url: string; code: string } | null>(null);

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

    // Subscribe to global SSE to listen for login completion events
    const subscription = subscribeGlobalStream(
      (event) => {
        if (event.type === "account_login_completed") {
          fetchAccountData();
        }
      },
      () => {
        // Ignore stream errors for global subscription
      }
    );

    return () => {
      subscription.close();
    };
  }, []);

  const handleBack = () => {
    window.location.href = "/";
  };

  const handleLoginWithChatGPT = async () => {
    setIsLoggingIn(true);
    setLoginError(null);

    try {
      const result = await loginAccount({ type: "chatgpt" }) as LoginResult;

      switch (result.type) {
        case "chatgpt":
          // Open OAuth URL in new tab
          window.open(result.authUrl, "_blank");
          break;
        case "chatgptDeviceCode":
          setDeviceCode({ url: result.verificationUrl, code: result.userCode });
          break;
        default:
          setLoginError("Unexpected login response");
      }
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : "Login failed");
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLoginWithApiKey = async () => {
    if (!apiKeyInput.trim()) {
      setLoginError("Please enter an API Key");
      return;
    }

    setIsLoggingIn(true);
    setLoginError(null);

    try {
      const result = await loginAccount({ type: "apiKey", apiKey: apiKeyInput.trim() }) as LoginResult;

      if (result.type === "apiKey") {
        setShowApiKeyInput(false);
        setApiKeyInput("");
        fetchAccountData();
      } else {
        setLoginError("API Key login failed");
      }
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : "API Key login failed");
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
          <p>{t("page.loadingAccount")}</p>
        </div>
      </div>
    );
  }

  if (!account) {
    return (
      <div className="account-page">
        <div className="account-page__header">
          <button onClick={handleBack} className="back-button">
            {t("page.back")}
          </button>
          <h1>{t("page.account")}</h1>
        </div>

        {deviceCode ? (
          <div className="account-page__device-code">
            <h3>Device Code Authentication</h3>
            <p>Visit the URL below and enter the code:</p>
            <div className="device-code__url">{deviceCode.url}</div>
            <div className="device-code__code">
              Code: <strong>{deviceCode.code}</strong>
            </div>
            <button
              onClick={() => setDeviceCode(null)}
              className="login-btn"
            >
              Cancel
            </button>
          </div>
        ) : showApiKeyInput ? (
          <div className="account-page__api-key-login">
            <h3>Login with API Key</h3>
            <p>Enter your API Key:</p>
            <input
              type="password"
              className="api-key-input"
              placeholder="sk-..."
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
              autoFocus
            />
            {loginError && <p className="account-page__error">{loginError}</p>}
            <div className="account-page__login-actions">
              <button
                onClick={() => setShowApiKeyInput(false)}
                className="login-btn login-btn--secondary"
                disabled={isLoggingIn}
              >
                Back
              </button>
              <button
                onClick={handleLoginWithApiKey}
                className="login-btn"
                disabled={isLoggingIn}
              >
                {isLoggingIn ? "Logging in..." : "Login"}
              </button>
            </div>
          </div>
        ) : (
          <div className="account-page__not-logged-in">
            <p>You are not logged in.</p>
            {loginError && <p className="account-page__error">{loginError}</p>}
            <div className="account-page__login-options">
              <button
                onClick={handleLoginWithChatGPT}
                className="login-btn"
                disabled={isLoggingIn}
              >
                {isLoggingIn ? t("page.loading") : t("page.loginChatGpt")}
              </button>
              <button
                onClick={() => setShowApiKeyInput(true)}
                className="login-btn login-btn--secondary"
                disabled={isLoggingIn}
              >
                Login with API Key
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="account-page">
      <div className="account-page__header">
        <button onClick={handleBack} className="back-button">
          {t("page.back")}
        </button>
        <h1>{t("page.account")}</h1>
      </div>

      <AccountCard
        type={account.type}
        email={account.email}
        name={account.name}
        avatarUrl={account.avatarUrl}
        planType={account.planType}
        requiresOpenaiAuth={account.requiresOpenaiAuth}
        onLogout={handleLogout}
      />

      <ApiKeyCard apiKey={account.apiKey ?? null} />

      {rateLimits?.primary && (
        <RateLimitCard
          label={getWindowLabel(rateLimits.primary.windowDurationMins)}
          limitId={rateLimits.limitId}
          limitName={rateLimits.limitName}
          planType={rateLimits.planType}
          usedPercent={rateLimits.primary.usedPercent}
          resetsAt={rateLimits.primary.resetsAt}
        />
      )}

      {rateLimits?.secondary && (
        <RateLimitCard
          label={getWindowLabel(rateLimits.secondary.windowDurationMins)}
          limitId={rateLimits.limitId}
          limitName={rateLimits.limitName}
          planType={rateLimits.planType}
          usedPercent={rateLimits.secondary.usedPercent}
          resetsAt={rateLimits.secondary.resetsAt}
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
