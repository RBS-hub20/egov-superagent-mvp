import { NextResponse } from "next/server";

/**
 * Flight search — proxies a Duffel offer request and returns the offers we can
 * actually book.
 *
 * The important part is `passenger_ids`. Duffel issues its own passenger ids
 * when it creates an offer request, and /air/orders will only accept a
 * passenger whose `id` matches one of them. Earlier versions of this route
 * dropped `offer.passengers` on the floor, so the booking route had no id to
 * send. Every offer now carries its passenger ids through to the client.
 */

/** Our service fee. Only meaningful when the fare itself is quoted in PHP. */
const SERVICE_FEE_PHP = 350;

/** How many offers we hand back to the UI. */
const MAX_OFFERS = 15;

/**
 * Which Duffel environment the configured token belongs to, derived from its
 * prefix. The token itself is never read into the response — only this label.
 * Anything we don't recognise is reported as "unknown" rather than guessed, so
 * the UI never claims a booking is live when we can't tell.
 */
function duffelMode(token: string): "test" | "live" | "unknown" {
  if (token.startsWith("duffel_test")) return "test";
  if (token.startsWith("duffel_live")) return "live";
  return "unknown";
}

function local(error: string, status = 400) {
  return NextResponse.json({ live: false, offers: [], error: `LOCAL: ${error}` }, { status });
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));

    const from = typeof body.from === "string" ? body.from.trim().toUpperCase() : "";
    const to = typeof body.to === "string" ? body.to.trim().toUpperCase() : "";
    const departure_date = typeof body.departure_date === "string" ? body.departure_date.trim() : "";

    if (!from || !to) return local("Origin and destination are both required.");
    if (!departure_date) return local("Departure date is required.");

    const token = process.env.DUFFEL_ACCESS_TOKEN;
    if (!token) {
      return NextResponse.json(
        { live: false, offers: [], mode: "unknown", error: "LOCAL: DUFFEL_ACCESS_TOKEN is not configured." },
        { status: 500 },
      );
    }

    const mode = duffelMode(token);

    const r = await fetch("https://api.duffel.com/air/offer_requests", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        "Duffel-Version": "v2",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        data: {
          slices: [{ origin: from, destination: to, departure_date }],
          passengers: [{ type: "adult" }],
          cabin_class: "economy",
        },
      }),
    });

    const j = await r.json().catch(() => null as any);

    if (!r.ok) {
      // Surface Duffel's own code/title/message so a failure is diagnosable,
      // but never echo the raw payload back to the browser.
      const err = j?.errors?.[0];
      const parts = [err?.code, err?.title, err?.message].filter(Boolean);
      return NextResponse.json(
        {
          live: false,
          offers: [],
          mode,
          error: `DUFFEL: ${parts.length ? parts.join(" — ") : `search failed (HTTP ${r.status})`}`,
        },
        { status: 400 },
      );
    }

    const offers = (j?.data?.offers || []).slice(0, MAX_OFFERS).map((o: any) => {
      // Duffel's passenger ids for this offer request — required by /air/orders.
      const passenger_ids: string[] = (o.passengers || [])
        .map((p: any) => p?.id)
        .filter((id: any): id is string => typeof id === "string" && id.length > 0);

      const currency: string = o.total_currency;
      const base = parseFloat(o.total_amount);
      const feeApplies = currency === "PHP";

      // Real itinerary detail, straight from the offer. Every field below is
      // null when Duffel didn't return it — the UI hides what is null rather
      // than filling a gap with an invented time, duration or stop count.
      const slice = o.slices?.[0];
      const segments: any[] = Array.isArray(slice?.segments) ? slice.segments : [];
      const firstSeg = segments[0];
      const lastSeg = segments[segments.length - 1];
      const carrier = firstSeg?.marketing_carrier;
      const flightNo = firstSeg?.marketing_carrier_flight_number;

      return {
        id: o.id,
        offer_id: o.id,
        passenger_ids,
        airline: o.owner?.name || "Airline",
        // Airline branding, only ever as Duffel itself serves it. Null when
        // the carrier has no artwork on the offer — the UI falls back to a
        // lettered avatar rather than sourcing a logo from anywhere else.
        airline_logo_url: o.owner?.logo_symbol_url || o.owner?.logo_lockup_url || null,
        airline_iata: o.owner?.iata_code || null,
        from: slice?.origin?.iata_code,
        to: slice?.destination?.iata_code,
        from_name: slice?.origin?.name ?? null,
        to_name: slice?.destination?.name ?? null,
        from_city: slice?.origin?.city_name ?? null,
        to_city: slice?.destination?.city_name ?? null,
        // Local airport times as Duffel states them, passed through verbatim.
        departing_at: firstSeg?.departing_at ?? null,
        arriving_at: lastSeg?.arriving_at ?? null,
        // ISO 8601 duration, e.g. "PT3H55M".
        duration: slice?.duration ?? firstSeg?.duration ?? null,
        stops: segments.length > 0 ? segments.length - 1 : null,
        flight_number: carrier?.iata_code && flightNo ? `${carrier.iata_code}${flightNo}` : null,
        operating_carrier: firstSeg?.operating_carrier?.name ?? null,
        // The fare exactly as Duffel quoted it, in Duffel's own currency.
        base_amount: o.total_amount,
        currency,
        // The same two values under Duffel's own field names. These are what
        // the booking request sends back as the `payments` amount, which
        // Duffel requires to match the offer exactly — so they are passed
        // through verbatim and never reformatted or converted.
        total_amount: o.total_amount,
        total_currency: o.total_currency,
        // The fee is a PHP amount. We do not convert it into other currencies
        // and we do not invent an exchange rate, so for a non-PHP fare both of
        // these are null and the UI says the fee is not included yet.
        fee_php: feeApplies ? SERVICE_FEE_PHP : null,
        grand_total: feeApplies && Number.isFinite(base) ? (base + SERVICE_FEE_PHP).toFixed(2) : null,
      };
    });

    return NextResponse.json({ live: true, mode, offers });
  } catch (e: any) {
    return NextResponse.json(
      { live: false, offers: [], error: `LOCAL: ${e?.message || "search failed"}` },
      { status: 500 },
    );
  }
}
