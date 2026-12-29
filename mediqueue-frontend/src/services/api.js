import axios from "axios";
import { clearStoredSession, getStoredToken } from "../utils/authStorage";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api";

// Central Axios client shared across the entire frontend.
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
  timeout: 10000,
});

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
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
  (error) => {
    const status = error?.response?.status;
    const requestUrl = String(error?.config?.url || "");
    const isAuthCredentialAttempt =
      requestUrl.includes("/auth/login") ||
      requestUrl.includes("/auth/register");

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

export function extractApiErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  const data = error?.response?.data;
  if (data?.message && typeof data.message === "string") {
    return data.message;
  }
  if (error?.code === "ERR_NETWORK" || !error?.response) {
    return "Unable to reach the server. Make sure the backend is running on port 8080.";
  }
  return fallback;
}

export default api;
