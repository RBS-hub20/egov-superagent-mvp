import { NextResponse } from "next/server";

/**
 * Exchange rates for the display-currency selector.
 *
 * Display only. Nothing here touches a Duffel order: the fare Duffel quoted,
 * in the currency Duffel quoted it in, stays the source of truth and is what
 * gets booked. These rates exist so a client can read a fare in a currency
 * they think in, and every converted figure is labelled an estimate.
 *
 * No API key is involved, so there is no secret to leak. Sources are tried in
 * order and the first that covers every requested currency wins; the one used
 * is named in the response so a wrong-looking rate can be traced.
 */

export const dynamic = "force-dynamic";

/** The currencies the selector offers. */
const QUOTES = ["PHP", "USD", "AED", "SGD"] as const;

const CACHE_TTL_MS = 10 * 60 * 1000;

type FxPayload = {
  ok: true;
  base: string;
  rates: Partial<Record<string, number>>;
  date: string;
  source: string;
};

/**
 * Per-instance cache. On Vercel each serverless instance keeps its own copy
 * and it is dropped on a cold start, so this trims repeat calls rather than
 * guaranteeing a single upstream request.
 */
const cache = new Map<string, { payload: FxPayload; expires: number }>();

function hasAllQuotes(rates: Record<string, number>, base: string): boolean {
  return QUOTES.every((q) => q === base || typeof rates[q] === "number");
}

/**
 * Frankfurter — European Central Bank reference rates, no key.
 * ECB does not publish an AED rate, so this source alone cannot serve a
 * request that needs AED; that is what the fallback is for.
 */
async function fromFrankfurter(base: string): Promise<FxPayload | null> {
  const symbols = QUOTES.filter((q) => q !== base).join(",");
  const r = await fetch(
    `https://api.frankfurter.app/latest?base=${encodeURIComponent(base)}&symbols=${symbols}`,
    { cache: "no-store" },
  );
  if (!r.ok) return null;
  const j = await r.json().catch(() => null);
  const rates = j?.rates;
  if (!rates || typeof rates !== "object") return null;
  const out: Record<string, number> = { ...rates, [base]: 1 };
  if (!hasAllQuotes(out, base)) return null;
  return { ok: true, base, rates: out, date: j.date ?? "", source: "frankfurter.app (ECB)" };
}

/** open.er-api.com — no key, and it does publish AED. */
async function fromErApi(base: string): Promise<FxPayload | null> {
  const r = await fetch(`https://open.er-api.com/v6/latest/${encodeURIComponent(base)}`, {
    cache: "no-store",
  });
  if (!r.ok) return null;
  const j = await r.json().catch(() => null);
  if (j?.result !== "success" || !j?.rates) return null;
  const picked: Record<string, number> = { [base]: 1 };
  for (const q of QUOTES) {
    if (typeof j.rates[q] === "number") picked[q] = j.rates[q];
  }
  if (!hasAllQuotes(picked, base)) return null;
  return {
    ok: true,
    base,
    rates: picked,
    date: j.time_last_update_utc ?? "",
    source: "open.er-api.com",
  };
}

export async function GET(req: Request) {
  const raw = new URL(req.url).searchParams.get("base") || "";
  const base = raw.trim().toUpperCase();

  if (!/^[A-Z]{3}$/.test(base)) {
    return NextResponse.json(
      { ok: false, error: "LOCAL: base must be a three-letter currency code." },
      { status: 400 },
    );
  }

  const hit = cache.get(base);
  if (hit && hit.expires > Date.now()) {
    return NextResponse.json(
      { ...hit.payload, cached: true },
      { headers: { "Cache-Control": "public, max-age=600" } },
    );
  }

  for (const source of [fromFrankfurter, fromErApi]) {
    try {
      const payload = await source(base);
      if (payload) {
        cache.set(base, { payload, expires: Date.now() + CACHE_TTL_MS });
        if (cache.size > 50) {
          const now = Date.now();
          const stale: string[] = [];
          cache.forEach((v, k) => {
            if (v.expires <= now) stale.push(k);
          });
          stale.forEach((k) => cache.delete(k));
        }
        return NextResponse.json(
          { ...payload, cached: false },
          { headers: { "Cache-Control": "public, max-age=600" } },
        );
      }
    } catch {
      // Try the next source.
    }
  }

  // Nothing usable. The UI falls back to showing Duffel's own currency.
  return NextResponse.json(
    { ok: false, base, error: "Conversion unavailable right now." },
    { status: 503 },
  );
}
