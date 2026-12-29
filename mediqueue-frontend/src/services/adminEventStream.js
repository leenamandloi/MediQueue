import { getStoredToken } from "../utils/authStorage";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api"
).replace(/\/$/, "");

const BACKOFF_DELAYS_MS = [2000, 4000, 8000, 15000];

/**
 * Opens an authenticated Admin SSE stream using fetch() + ReadableStream so
 * the JWT travels in the Authorization header and is NEVER placed in query strings.
 */
export function connectAdminEventStream({ onEvent, onStatusChange }) {
  let active = true;
  let controller = null;
  let reconnectTimer = null;
  let attempt = 0;

  const setStatus = (status) => {
    if (active && typeof onStatusChange === "function") {
      onStatusChange(status);
    }
  };

  const scheduleReconnect = () => {
    if (!active) return;
    setStatus("reconnecting");
    const delay =
      BACKOFF_DELAYS_MS[Math.min(attempt, BACKOFF_DELAYS_MS.length - 1)];
    attempt += 1;
    reconnectTimer = window.setTimeout(() => {
      reconnectTimer = null;
      connect();
    }, delay);
  };

  const dispatchFrame = (rawFrame) => {
    const lines = rawFrame.split(/\r?\n/);
    let eventName = "message";
    const dataLines = [];

    for (const line of lines) {
      if (!line || line.startsWith(":")) continue;
      if (line.startsWith("event:")) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith("data:")) {
        dataLines.push(line.slice(5).trim());
      }
    }

    if (dataLines.length === 0) return;
    const rawData = dataLines.join("\n");
    let parsed = rawData;
    try {
      parsed = JSON.parse(rawData);
    } catch {
      // Leave non-JSON payload as string
    }

    if (typeof onEvent === "function") {
      onEvent(eventName, parsed);
    }
  };

  const connect = async () => {
    if (!active) return;
    const token = getStoredToken();
    if (!token) {
      setStatus("offline");
      return;
    }

    controller = new AbortController();
    setStatus(attempt === 0 ? "reconnecting" : "reconnecting");

    try {
      const response = await fetch(`${API_BASE_URL}/admin/events`, {
        method: "GET",
        headers: {
          Accept: "text/event-stream",
          Authorization: `Bearer ${token}`,
        },
        signal: controller.signal,
        cache: "no-store",
      });

      if (response.status === 401 || response.status === 403) {
        // Do not retry auth failures indefinitely
        setStatus("offline");
        return;
      }

      if (!response.ok || !response.body) {
        scheduleReconnect();
        return;
      }

      attempt = 0;
      setStatus("live");

      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let buffer = "";

      while (active) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        // SSE frames are separated by a blank line (\n\n or \r\n\r\n)
        const frames = buffer.split(/\r?\n\r?\n/);
        buffer = frames.pop() || "";

        for (const frame of frames) {
          if (frame.trim()) {
            dispatchFrame(frame);
          }
        }
      }

      if (active && !controller.signal.aborted) {
        scheduleReconnect();
      }
    } catch (err) {
      if (err?.name === "AbortError" || !active) {
        return;
      }
      scheduleReconnect();
    }
  };

  connect();

  return () => {
    active = false;
    if (reconnectTimer !== null) {
      window.clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    if (controller) {
      controller.abort();
      controller = null;
    }
  };
}
