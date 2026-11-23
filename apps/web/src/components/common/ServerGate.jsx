import { useCallback, useEffect, useRef, useState } from "react";
import Logo from "./Logo";

const HEALTH_URL = `${import.meta.env.VITE_SERVER_BASE_URL}/health`;
const SHOW_WAKING_AFTER_MS = 3000; // show the wake-up message if not healthy by then
const RETRY_EVERY_MS = 5000; // poll interval (also the per-attempt timeout)
const GIVE_UP_AFTER_MS = 90000; // then show an error with Retry

/**
 * One health check. Uses plain fetch (not the auth client) and gives up on a
 * hanging request after RETRY_EVERY_MS so polling keeps its rhythm.
 */
const checkHealth = async () => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), RETRY_EVERY_MS);
  try {
    const response = await fetch(HEALTH_URL, { signal: controller.signal, cache: "no-store" });
    if (!response.ok) return false;
    const body = await response.json().catch(() => ({}));
    return body?.status === "ok";
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
};

/**
 * Holds the app back until the API is healthy. The free API host sleeps when
 * idle; instead of a page full of failing requests, visitors see a friendly
 * "waking up" message and the app continues on its own once the API answers.
 */
const ServerGate = ({ children }) => {
  // "checking" -> ("waking") -> "ready" | "failed"
  const [status, setStatus] = useState("checking");
  const [runId, setRunId] = useState(0);
  const readyRef = useRef(false);

  useEffect(() => {
    if (readyRef.current) return undefined;

    let cancelled = false;
    let retryTimer;
    const startedAt = Date.now();
    setStatus("checking");

    const wakingTimer = setTimeout(() => {
      if (!cancelled) setStatus("waking");
    }, SHOW_WAKING_AFTER_MS);

    const attempt = async () => {
      const attemptStartedAt = Date.now();
      const healthy = await checkHealth();
      if (cancelled) return;

      if (healthy) {
        readyRef.current = true;
        clearTimeout(wakingTimer);
        setStatus("ready");
        return;
      }

      if (Date.now() - startedAt >= GIVE_UP_AFTER_MS) {
        clearTimeout(wakingTimer);
        setStatus("failed");
        return;
      }

      // Keep a steady rhythm: wait the rest of the interval after a fast failure
      const elapsed = Date.now() - attemptStartedAt;
      retryTimer = setTimeout(attempt, Math.max(0, RETRY_EVERY_MS - elapsed));
    };

    attempt();

    return () => {
      cancelled = true;
      clearTimeout(wakingTimer);
      clearTimeout(retryTimer);
    };
  }, [runId]);

  const retry = useCallback(() => setRunId((id) => id + 1), []);

  if (status === "ready") return children;

  // Brief blank moment while a warm server answers (usually well under 3s)
  if (status === "checking") return null;

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-y-3 px-6 text-center" role="status" aria-live="polite">
      {status === "waking" ? (
        <>
          <div className="animate-pulse">
            <Logo decorative className="h-14" />
          </div>
          <h1 className="text-lg font-semibold">Waking up the server…</h1>
          <p className="max-w-sm text-sm text-muted">
            This free-tier server sleeps when nobody is using it. It usually takes under a minute to wake up, and
            the app will continue on its own.
          </p>
        </>
      ) : (
        <>
          <h1 className="text-lg font-semibold">The server isn't responding</h1>
          <p className="max-w-sm text-sm text-muted">
            It may be down or still starting. Please try again in a moment.
          </p>
          <button className="btn btn-primary" onClick={retry}>
            Retry
          </button>
        </>
      )}
    </div>
  );
};

export default ServerGate;
