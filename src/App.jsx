import { useCallback, useEffect, useState } from "react";
import DashboardPage from "./features/dashboard/pages/DashboardPage.jsx";
import LoginPage from "./features/auth/pages/LoginPage.jsx";
import { login, logout, getme } from "./api/auth.api.js";
import "./App.css";

function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [loggingIn, setLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState("");

  const verifySession = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      setUser(null);
      setChecking(false);
      return;
    }

    try {
      const response = await getme();
      setUser(response.data?.user || null);
    } catch {
      localStorage.removeItem("token");
      setUser(null);
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    verifySession();
  }, [verifySession]);

  const handleLogin = async (credentials) => {
    setLoggingIn(true);
    setLoginError("");

    try {
      const response = await login(credentials);
      const token = response.data?.token;

      if (!token) {
        throw new Error("The server did not return an authentication token.");
      }

      localStorage.setItem("token", token);
      const profile = await getme();
      setUser(profile.data?.user || null);
    } catch (error) {
      localStorage.removeItem("token");
      setLoginError(
        error.response?.data?.message ||
        error.message ||
        "Login failed. Please check your credentials."
      );
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Logout request failed:", error);
    } finally {
      localStorage.removeItem("token");
      setUser(null);
    }
  };

  if (checking) {
    return <div className="auth-loading">KODA.</div>;
  }

  if (!user) {
    return (
      <LoginPage
        onLogin={handleLogin}
        loading={loggingIn}
        error={loginError}
      />
    );
  }

  return <DashboardPage currentUser={user} onLogout={handleLogout} />;
}

export default App;
