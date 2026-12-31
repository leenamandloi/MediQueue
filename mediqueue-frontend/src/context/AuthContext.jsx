import { useCallback, useEffect, useMemo, useState } from "react";
import api, {
  extractApiErrorMessage,
  setUnauthorizedHandler,
} from "../services/api";
import {
  clearStoredSession,
  getStoredToken,
  getStoredUser,
  setStoredSession,
} from "../utils/authStorage";
import { getDashboardPath } from "./demoAuth";
import { AuthContext } from "./authContextInstance";

function normalizeUser(rawUser) {
  if (!rawUser || !rawUser.email || !rawUser.role) {
    return null;
  }
  return {
    id: rawUser.id,
    fullName: rawUser.fullName,
    name: rawUser.fullName, // convenience alias for existing UI components
    email: rawUser.email,
    phone: rawUser.phone,
    role: rawUser.role,
    status: rawUser.status,
  };
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken());
  const [user, setUser] = useState(() => normalizeUser(getStoredUser()));
  const [isLoading, setIsLoading] = useState(() => Boolean(getStoredToken()));

  const clearAuthState = useCallback(() => {
    clearStoredSession();
    setToken(null);
    setUser(null);
  }, []);

  // Register Axios 401 handler once so expired tokens cleanly reset auth state
  // without causing infinite redirect loops.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      setToken(null);
      setUser(null);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  const fetchCurrentUser = useCallback(async () => {
    const activeToken = getStoredToken();
    if (!activeToken) {
      clearAuthState();
      return null;
    }

    try {
      const response = await api.get("/auth/me");
      const validatedUser = normalizeUser(response.data);
      if (!validatedUser) {
        clearAuthState();
        return null;
      }
      setStoredSession(activeToken, validatedUser);
      setToken(activeToken);
      setUser(validatedUser);
      return validatedUser;
    } catch (error) {
      const status = error?.response?.status;
      if (status === 401 || status === 403) {
        clearAuthState();
      }
      return null;
    }
  }, [clearAuthState]);

  // Restore and validate session on initial app load.
  useEffect(() => {
    let active = true;
    const restoreSession = async () => {
      const existingToken = getStoredToken();
      if (!existingToken) {
        if (active) setIsLoading(false);
        return;
      }
      await fetchCurrentUser();
      if (active) setIsLoading(false);
    };
    restoreSession();
    return () => {
      active = false;
    };
  }, [fetchCurrentUser]);

  const login = useCallback(
    async (email, password) => {
      try {
        const response = await api.post("/auth/login", {
          email: email.trim(),
          password,
        });
        const { accessToken, user: rawUser } = response.data || {};
        const nextUser = normalizeUser(rawUser);

        if (!accessToken || !nextUser) {
          return {
            ok: false,
            error: "Unexpected authentication response from server.",
          };
        }

        setStoredSession(accessToken, nextUser);
        setToken(accessToken);
        setUser(nextUser);

        // Validate session against GET /api/auth/me as requested.
        const validatedUser = (await fetchCurrentUser()) || nextUser;

        return {
          ok: true,
          user: validatedUser,
          redirectTo: getDashboardPath(validatedUser.role),
        };
      } catch (error) {
        return {
          ok: false,
          error: extractApiErrorMessage(error, "Invalid email or password."),
          fieldErrors: error?.response?.data?.fieldErrors || null,
        };
      }
    },
    [fetchCurrentUser]
  );

  const register = useCallback(async ({ fullName, email, phone, password }) => {
    try {
      // Never send a role field from public registration; backend always assigns PATIENT.
      const response = await api.post("/auth/register", {
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
      });
      const { accessToken, user: rawUser } = response.data || {};
      const nextUser = normalizeUser(rawUser);

      if (accessToken && nextUser) {
        setStoredSession(accessToken, nextUser);
        setToken(accessToken);
        setUser(nextUser);
      }

      return {
        ok: true,
        user: nextUser,
        status: response.status,
      };
    } catch (error) {
      return {
        ok: false,
        status: error?.response?.status || null,
        error: extractApiErrorMessage(
          error,
          "Registration failed. Please check your details."
        ),
        fieldErrors: error?.response?.data?.fieldErrors || null,
      };
    }
  }, []);

  const logout = useCallback(() => {
    clearAuthState();
  }, [clearAuthState]);

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token && user),
      isLoading,
      login,
      register,
      logout,
      fetchCurrentUser,
      getDashboardPath,
    }),
    [user, token, isLoading, login, register, logout, fetchCurrentUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
