import { NextResponse } from "next/server";

/**
 * Flight booking — creates a Duffel order for one offer.
 *
 * This is a customer-facing route: it is deliberately NOT behind the admin
 * cookie. It is rate limited per IP instead.
 *
 * What this route does NOT do yet, despite what the old success message
 * claimed: it does not create an eTravel declaration, it does not write to
 * `flight_orders`, and it does not collect payment. Those are later phases —
 * do not re-add any message that says otherwise.
 */

/** Rate limit: booking attempts allowed per IP inside the window. */
const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 60_000;

/**
 * Best-effort in-memory rate limit.
 *
 * Caveat, by design: on Vercel this module's state lives per serverless
 * instance, so the real ceiling is RATE_LIMIT_MAX per instance per window, and
 * it resets on a cold start. It takes the edge off accidental double-clicks and
 * naive loops; it is not a security control. A durable limit needs shared
 * state (Upstash/Redis or a Supabase counter) and is out of scope for Phase 1.
 */
const attempts = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (attempts.get(ip) || []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  if (recent.length >= RATE_LIMIT_MAX) {
    attempts.set(ip, recent);
    return true;
  }
  recent.push(now);
  attempts.set(ip, recent);

  // Keep the map from growing without bound on a long-lived instance.
  if (attempts.size > 1000) {
    const stale: string[] = [];
    attempts.forEach((times: number[], key: string) => {
      if (times.every((t: number) => now - t >= RATE_LIMIT_WINDOW_MS)) stale.push(key);
    });
    stale.forEach((key) => attempts.delete(key));
  }
  return false;
}

function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "unknown";
}

/** A local (our-side) failure. Always prefixed so it can't be read as Duffel's. */
function local(error: string, status = 400) {
  return NextResponse.json({ error: `LOCAL: ${error}` }, { status });
}

export async function POST(req: Request) {
  try {
    const ip = clientIp(req);
    if (rateLimited(ip)) {
      return local(`Too many booking attempts. Wait a minute and try again.`, 429);
    }

    const body = await req.json().catch(() => ({}));

    // --- Input validation -------------------------------------------------
    const offer_id: unknown = body.offer_id || body.id;
    if (typeof offer_id !== "string" || !offer_id.trim()) {
      return local("offer_id is required. Search again (offers expire within a couple of minutes).");
    }

    const passenger_ids: unknown = body.passenger_ids;
    if (!Array.isArray(passenger_ids) || passenger_ids.length === 0 || typeof passenger_ids[0] !== "string" || !passenger_ids[0].trim()) {
      return local("Missing Duffel passenger id. Search again.");
    }

    const passenger: unknown = body.passenger;
    if (typeof passenger !== "string" || !passenger.trim()) {
      return local("Passenger name is required.");
    }

    const nameParts = passenger.trim().split(/\s+/);
    if (nameParts.length < 2) {
      return local("Passenger name needs a given name and a family name.");
    }
    const given_name = nameParts[0];
    const family_name = nameParts.slice(1).join(" ");

    const token = process.env.DUFFEL_ACCESS_TOKEN;
    if (!token) return local("DUFFEL_ACCESS_TOKEN is not configured.", 500);

    // --- Create the order -------------------------------------------------
    const r = await fetch("https://api.duffel.com/air/orders", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        "Duffel-Version": "v2",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        data: {
          type: "instant",
          selected_offers: [offer_id],
          passengers: [
            {
              // The id Duffel minted for this offer request. Without it the
              // order is rejected with "Field 'id' can't be blank".
              id: passenger_ids[0],
              type: "adult",
              given_name,
              family_name,

              // TEST ONLY — these are placeholders so a test-key booking can
              // complete. They must be collected from the real passenger
              // (date of birth, email, phone, gender, title) before this route
              // is ever pointed at a live Duffel key. A live ticket issued with
              // these values would carry false passenger details.
              title: "mr",
              born_on: "1990-01-01",
              email: "test@example.com",
              phone_number: "+639171234567",
              gender: "m",
            },
          ],
        },
      }),
    });

    const j = await r.json().catch(() => null as any);

    if (!r.ok) {
      const err = j?.errors?.[0];
      const parts = [err?.code, err?.title, err?.message, err?.detail].filter(Boolean);
      return NextResponse.json(
        {
          error: `DUFFEL: ${parts.length ? parts.join(" — ") : `order failed (HTTP ${r.status})`}`,
        },
        { status: 400 },
      );
    }

    const pnr = j?.data?.booking_reference;
    if (!pnr) {
      return local("Duffel accepted the order but returned no booking reference.", 502);
    }

    return NextResponse.json({
      success: true,
      pnr,
      order_id: j?.data?.id,
      message: "Order created with Duffel. eTravel is not bundled with this booking yet.",
    });
  } catch (e: any) {
    console.error("flights/book failed:", e?.message);
    return NextResponse.json({ error: `LOCAL: ${e?.message || "booking failed"}` }, { status: 500 });
  }
}
