import axios from "axios";
import { clearStoredSession, getStoredToken } from "../utils/authStorage";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api";

const DEFAULT_TIMEOUT_MS = 45000;
const MAX_IDEMPOTENT_RETRIES = 2;
const RETRY_BASE_DELAY_MS = 1500;
const RETRY_MAX_DELAY_MS = 6000;
const IDEMPOTENT_METHODS = new Set(["get", "head", "options"]);
const TRANSIENT_STATUS_CODES = new Set([502, 503, 504]);

// Central Axios client shared across the entire frontend.
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
  timeout: DEFAULT_TIMEOUT_MS,
});

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

function isCanceledError(error) {
  return axios.isCancel(error) || error?.code === "ERR_CANCELED";
}

function isTransientNetworkError(error) {
  if (!error || isCanceledError(error)) return false;
  const status = error?.response?.status;
  if (status) {
    return TRANSIENT_STATUS_CODES.has(status);
  }
  return (
    error.code === "ERR_NETWORK" ||
    error.code === "ECONNABORTED" ||
    error.code === "ETIMEDOUT" ||
    !error.response
  );
}

function canSafelyRetry(error) {
  const config = error?.config;
  if (!config || config.skipRetry) return false;

  // Never auto-retry non-idempotent requests (POST/PUT/PATCH/DELETE) so
  // registrations, bookings, and queue mutations cannot create duplicates.
  const method = String(config.method || "get").toLowerCase();
  if (!IDEMPOTENT_METHODS.has(method)) return false;

  const attempt = config._retryCount || 0;
  if (attempt >= MAX_IDEMPOTENT_RETRIES) return false;

  return isTransientNetworkError(error);
}

function wait(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

api.interceptors.request.use(
  (config) => {
    const token = getStoredToken();
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error?.response?.status;
    const requestUrl = String(error?.config?.url || "");
    const isAuthCredentialAttempt =
      requestUrl.includes("/auth/login") ||
      requestUrl.includes("/auth/register");

    // Safe exponential-backoff retry for idempotent GET/HEAD/OPTIONS requests only.
    if (canSafelyRetry(error)) {
      const config = error.config;
      const attempt = (config._retryCount || 0) + 1;
      config._retryCount = attempt;
      const delayMs = Math.min(
        RETRY_BASE_DELAY_MS * 2 ** (attempt - 1),
        RETRY_MAX_DELAY_MS
      );
      await wait(delayMs);
      return api.request(config);
    }

    // Only react to 401 (unauthenticated/expired JWT) outside login/register.
    // Never auto-logout on ordinary 403 Forbidden responses.
    if (status === 401 && !isAuthCredentialAttempt) {
      clearStoredSession();
      if (typeof unauthorizedHandler === "function") {
        unauthorizedHandler();
      }
    }

    return Promise.reject(error);
  }
);

export function extractApiErrorMessage(
  error,
  fallback = "Something went wrong. Please try again."
) {
  const data = error?.response?.data;
  if (data?.message && typeof data.message === "string") {
    return data.message;
  }

  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return "Unable to connect. Please check your internet connection.";
  }

  const status = error?.response?.status;
  if (status && TRANSIENT_STATUS_CODES.has(status)) {
    return "The server is waking up. Please wait a moment and try again.";
  }

  if (error?.code === "ECONNABORTED" || error?.code === "ETIMEDOUT") {
    return "Connection is taking longer than expected. Our server may still be waking up — please try again.";
  }

  if (error?.code === "ERR_NETWORK" || !error?.response) {
    return "The server is waking up or temporarily unreachable. Please wait a moment and try again.";
  }

  return fallback;
}

export default api;
