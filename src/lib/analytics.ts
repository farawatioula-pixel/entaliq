/**
 * Send an event to Google Analytics (gtag is loaded by components/GoogleAnalytics).
 * Safe to call anywhere on the client: does nothing if gtag isn't there.
 */
type Params = Record<string, string | number | boolean | undefined>;

export function track(event: string, params: Params = {}) {
  if (typeof window === "undefined") return;
  const w = window as unknown as { gtag?: (...args: unknown[]) => void };
  try {
    w.gtag?.("event", event, params);
  } catch {
    // never let analytics break the page
  }
}
