/**
 * Which Duffel environment an access token belongs to.
 *
 * Shared by the search route, which reports it to the UI, and the booking
 * route, which refuses to create an order unless it is "test". Both need the
 * same answer, and two copies of this rule could drift apart — a drift that
 * would mean the page labels an environment one way while the server treats
 * it as another. It lives here so there is one rule.
 *
 * It lives in lib rather than being exported from a route file because a
 * Next.js route module is only meant to export its handlers.
 *
 * The token itself never leaves the server: callers get this label and
 * nothing else.
 */
export type DuffelMode = "test" | "live" | "unknown";

export function duffelMode(token: string): DuffelMode {
  if (token.startsWith("duffel_test")) return "test";
  if (token.startsWith("duffel_live")) return "live";
  return "unknown";
}
