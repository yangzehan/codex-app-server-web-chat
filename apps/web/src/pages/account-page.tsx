import { useEffect, useState } from "react";
import { getAccount, loginAccount, logoutAccount } from "../lib/api";
import { AccountStatus } from "../components/account-status";

export function AccountPage() {
  const [account, setAccount] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAccount().then((data: any) => {
      setAccount(data.account ?? null);
      setLoading(false);
    });
  }, []);

  const handleLogin = async () => {
    const result = await loginAccount();
    if (result.url) {
      window.open(result.url, "_blank");
    }
  };

  const handleLogout = async () => {
    await logoutAccount();
    setAccount(null);
  };

  if (loading) return <div>Loading account...</div>;

  return (
    <div className="account-page">
      <h2>Account</h2>
      <AccountStatus account={account} onLogin={handleLogin} onLogout={handleLogout} />
    </div>
  );
}
