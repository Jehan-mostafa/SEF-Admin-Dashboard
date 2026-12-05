import { useCallback, useEffect, useMemo, useState } from "react";
import api from "../../api/client";
import { AuthContext } from "./AuthContext";
import { clearToken, setToken } from "./authStorage";

const extractToken = (data) =>
  data?.token ?? data?.accessToken ?? data?.data?.token ?? null;

const extractUser = (data) => data?.user ?? data?.data?.user ?? data?.data ?? null;

// Resolves with the signed-in user, rejects when the session is missing or invalid.
const fetchCurrentUser = () =>
  api
    .get("/auth/me", { skipAuthRedirect: true })
    .then(({ data }) => extractUser(data));

export default function AuthProvider({ children }) {
  // "checking" until /auth/me answers, then "authenticated" or "guest".
  const [status, setStatus] = useState("checking");
  const [user, setUser] = useState(null);

  const applySession = useCallback((currentUser) => {
    setUser(currentUser);
    setStatus("authenticated");
  }, []);

  const clearSession = useCallback(() => {
    clearToken();
    setUser(null);
    setStatus("guest");
  }, []);

  useEffect(() => {
    // Without a stored token the session can still live in a cookie,
    // so the server is always asked.
    let cancelled = false;

    fetchCurrentUser()
      .then((currentUser) => {
        if (!cancelled) applySession(currentUser);
      })
      .catch(() => {
        if (!cancelled) clearSession();
      });

    return () => {
      cancelled = true;
    };
  }, [applySession, clearSession]);

  const login = useCallback(
    async (email, password) => {
      clearToken();
      const { data } = await api.post(
        "/auth/login",
        { email, password },
        { skipAuthRedirect: true },
      );

      const token = extractToken(data);
      if (token) {
        setToken(token);
      }

      try {
        applySession(await fetchCurrentUser());
      } catch {
        clearSession();
        throw new Error("Logged in, but the session could not be verified.");
      }
    },
    [applySession, clearSession],
  );

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout", null, { skipAuthRedirect: true });
    } catch {
      // Logging out locally is enough if the server call fails.
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const value = useMemo(
    () => ({ status, user, login, logout }),
    [status, user, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
