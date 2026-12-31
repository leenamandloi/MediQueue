import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, CloudOff, LoaderCircle, RefreshCw, X } from "lucide-react";
import api from "../services/api";
import "./ServerStatusBanner.css";

const HEALTH_TIMEOUT_MS = 15000;
const SHOW_BANNER_DELAY_MS = 1200;
const WAKING_MESSAGE_DELAY_MS = 4500;
const READY_AUTO_HIDE_MS = 3500;
const RETRY_DELAYS_MS = [3000, 6000, 10000]; // max 4 total attempts (initial + 3 retries)

/**
 * Non-blocking background wake-up indicator for cold-starting cloud backends.
 * - Stays completely hidden if /api/health replies quickly (< 1.2s).
 * - Never blocks navigation on the homepage or form access on Login/Register.
 * - Uses bounded retries with backoff (no infinite loops or aggressive polling).
 */
function ServerStatusBanner() {
  const [status, setStatus] = useState("idle"); // idle | connecting | waking | ready | error
  const [visible, setVisible] = useState(false);

  const mountedRef = useRef(true);
  const timersRef = useRef([]);
  const abortRef = useRef(null);
  const runningRef = useRef(false);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const scheduleTimer = useCallback((fn, delay) => {
    const id = window.setTimeout(fn, delay);
    timersRef.current.push(id);
    return id;
  }, []);

  const startWakeUpCheck = useCallback(async () => {
    if (runningRef.current) return;
    runningRef.current = true;
    clearTimers();

    if (abortRef.current) {
      abortRef.current.abort();
    }

    let revealed = false;

    const showTimer = scheduleTimer(() => {
      if (!mountedRef.current) return;
      revealed = true;
      setStatus((prev) => (prev === "waking" ? prev : "connecting"));
      setVisible(true);
    }, SHOW_BANNER_DELAY_MS);

    const wakingTimer = scheduleTimer(() => {
      if (!mountedRef.current) return;
      revealed = true;
      setStatus("waking");
      setVisible(true);
    }, WAKING_MESSAGE_DELAY_MS);

    for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt += 1) {
      if (!mountedRef.current) break;

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        await api.get("/health", {
          skipRetry: true,
          timeout: HEALTH_TIMEOUT_MS,
          signal: controller.signal,
        });

        window.clearTimeout(showTimer);
        window.clearTimeout(wakingTimer);

        if (!mountedRef.current) break;

        if (revealed) {
          setStatus("ready");
          setVisible(true);
          scheduleTimer(() => {
            if (mountedRef.current) {
              setVisible(false);
            }
          }, READY_AUTO_HIDE_MS);
        } else {
          setStatus("ready");
          setVisible(false);
        }

        runningRef.current = false;
        return;
      } catch (error) {
        if (!mountedRef.current || error?.code === "ERR_CANCELED") {
          break;
        }

        if (attempt < RETRY_DELAYS_MS.length) {
          window.clearTimeout(showTimer);
          revealed = true;
          setStatus("waking");
          setVisible(true);
          const delay = RETRY_DELAYS_MS[attempt];
          await new Promise((resolve) => scheduleTimer(resolve, delay));
        } else {
          window.clearTimeout(showTimer);
          window.clearTimeout(wakingTimer);
          setStatus("error");
          setVisible(true);
        }
      }
    }

    runningRef.current = false;
  }, [clearTimers, scheduleTimer]);

  useEffect(() => {
    mountedRef.current = true;
    const kickOffTimer = window.setTimeout(() => {
      if (mountedRef.current) {
        startWakeUpCheck();
      }
    }, 0);

    return () => {
      mountedRef.current = false;
      window.clearTimeout(kickOffTimer);
      clearTimers();
      if (abortRef.current) {
        abortRef.current.abort();
      }
    };
  }, [clearTimers, startWakeUpCheck]);

  const handleDismiss = () => {
    setVisible(false);
  };

  const handleRetry = () => {
    setStatus("connecting");
    setVisible(true);
    startWakeUpCheck();
  };

  const message =
    status === "connecting"
      ? "Connecting to MediQueue..."
      : status === "waking"
        ? "Our server is waking up. This may take up to a minute."
        : status === "ready"
          ? "Server connected. You're ready to continue."
          : typeof navigator !== "undefined" && !navigator.onLine
            ? "Unable to connect. Please check your internet connection."
            : "Connection is taking longer than expected. Please try again.";

  return (
    <div className="server-status-wrap" aria-live="polite" aria-atomic="true">
      <AnimatePresence>
        {visible && status !== "idle" && (
          <motion.div
            key={status}
            className={`server-status-pill ${status}`}
            role="status"
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
          >
            <span className="server-status-icon" aria-hidden="true">
              {status === "ready" ? (
                <CheckCircle2 size={16} />
              ) : status === "error" ? (
                <CloudOff size={16} />
              ) : (
                <LoaderCircle size={16} className="server-status-spin" />
              )}
            </span>

            <span className="server-status-text">{message}</span>

            {status === "error" && (
              <button
                type="button"
                className="server-status-retry"
                onClick={handleRetry}
              >
                <RefreshCw size={12} />
                Retry
              </button>
            )}

            {(status === "ready" || status === "error") && (
              <button
                type="button"
                className="server-status-dismiss"
                aria-label="Dismiss server status message"
                onClick={handleDismiss}
              >
                <X size={14} />
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default ServerStatusBanner;
