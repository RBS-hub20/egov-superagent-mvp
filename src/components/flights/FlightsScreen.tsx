"use client";

import { useId, useState } from "react";
import { AirportField, toAirportValue, type AirportValue } from "./AirportField";
import {
  AlertCircle,
  ArrowLeftRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  Loader2,
  Plane,
  PlaneTakeoff,
  Receipt,
  Search,
  ShieldCheck,
  User,
} from "lucide-react";

/**
 * Flight search and booking.
 *
 * Two rules this screen holds to, because earlier versions broke both:
 *
 *  1. It never claims an eTravel declaration was raised. The booking route
 *     does not create one, so the copy says so plainly.
 *  2. It never invents data. Times, duration, stops and flight numbers render
 *     only when Duffel actually returned them, and the service fee is shown
 *     only on a fare already quoted in PHP — no exchange rate is implied.
 */

type Offer = {
  id: string;
  offer_id: string;
  passenger_ids: string[];
  airline: string;
  airline_logo_url: string | null;
  airline_iata: string | null;
  from?: string;
  to?: string;
  from_name: string | null;
  to_name: string | null;
  from_city: string | null;
  to_city: string | null;
  departing_at: string | null;
  arriving_at: string | null;
  duration: string | null;
  stops: number | null;
  flight_number: string | null;
  operating_carrier: string | null;
  base_amount: string;
  currency: string;
  /** Duffel's own total for this offer. Sent back as the payment amount. */
  total_amount: string;
  total_currency: string;
  fee_php: number | null;
  grand_total: string | null;
};

type Mode = "test" | "live" | "unknown";

type Status =
  | { kind: "idle"; text: string }
  | { kind: "info"; text: string }
  | { kind: "error"; text: string }
  | { kind: "success"; text: string; pnr: string };

const MODE_COPY: Record<Mode, { label: string; detail: string; tone: string }> = {
  test: {
    label: "Test environment",
    detail: "Bookings here are not real tickets.",
    tone: "bg-amber-50 text-amber-800 ring-amber-200",
  },
  live: {
    label: "Live environment",
    detail: "Bookings create real airline orders.",
    tone: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  },
  unknown: {
    label: "Environment unknown",
    detail: "The configured key could not be identified.",
    tone: "bg-slate-100 text-slate-700 ring-slate-200",
  },
};

/**
 * Page subcopy, which has to match the environment actually in use — saying
 * "Booking creates a real airline order" on a test key would be false.
 * Before the first search the environment is not yet known, so the neutral
 * line is used; it is true in every case.
 */
const MODE_SUBCOPY: Record<Mode, string> = {
  test:
    "Test fare search powered by Duffel. Bookings here create test orders only, not real tickets. " +
    "eTravel is filed separately for now.",
  live: "Live fare search powered by Duffel. eTravel is filed separately for now.",
  unknown: "Fare search powered by Duffel. eTravel is filed separately for now.",
};

/** Currencies the display selector offers. PHP first, and the default. */
const DISPLAY_CURRENCIES = ["PHP", "USD", "AED", "SGD"] as const;
type DisplayCurrency = (typeof DISPLAY_CURRENCIES)[number];

/**
 * Our service fee, in pesos. It mirrors SERVICE_FEE_PHP in
 * src/app/api/flights/search/route.ts, which applies it to peso fares. It is
 * held here too so the fee can be shown as an estimate in another display
 * currency. It is never added to anything sent to Duffel.
 */
const SERVICE_FEE_PHP = 350;

type FxTable = { rates: Record<string, number>; date: string; source: string };
/** Keyed by base currency. `null` means a lookup was tried and failed. */
type FxState = Record<string, FxTable | null>;

/**
 * Format with Intl so each currency gets its own fraction rules, then put the
 * code after the number. The code is used rather than a symbol on purpose:
 * USD and SGD both render as "$", and a peso sign on a non-peso fare is
 * exactly the confusion this selector exists to remove.
 */
function money(amount: number, currency: string): string {
  try {
    const parts = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      currencyDisplay: "code",
    }).formatToParts(amount);
    const num = parts
      .filter((p) => p.type !== "currency" && p.type !== "literal")
      .map((p) => p.value)
      .join("");
    return `${num} ${currency}`;
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

/** Convert, or null when no rate is held for that pair. */
function convert(amount: number, from: string, to: string, fx: FxState): number | null {
  if (from === to) return amount;
  const table = fx[from];
  const rate = table?.rates?.[to];
  return typeof rate === "number" ? amount * rate : null;
}

/** "2027-02-15T08:30:00" -> "08:30". Read off the string so an airport-local
 *  time is never shifted into the viewer's timezone. */
function timeOf(iso: string | null): string | null {
  if (!iso) return null;
  const m = iso.match(/T(\d{2}:\d{2})/);
  return m ? m[1] : null;
}

/** "2027-02-15T08:30:00" -> "15 Feb". Parsed as UTC so the date can't slip. */
function dayOf(iso: string | null): string | null {
  if (!iso) return null;
  const m = iso.match(/^(\d{4}-\d{2}-\d{2})/);
  if (!m) return null;
  const d = new Date(`${m[1]}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}

/** ISO 8601 duration, e.g. "PT3H55M" -> "3h 55m". */
function humanDuration(iso: string | null): string | null {
  if (!iso) return null;
  const m = iso.match(/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?/);
  if (!m) return null;
  const parts: string[] = [];
  if (m[1]) parts.push(`${m[1]}d`);
  if (m[2]) parts.push(`${m[2]}h`);
  if (m[3]) parts.push(`${m[3]}m`);
  return parts.length ? parts.join(" ") : null;
}

function stopsLabel(stops: number | null): string | null {
  if (stops === null || stops === undefined) return null;
  if (stops === 0) return "Direct";
  return `${stops} stop${stops > 1 ? "s" : ""}`;
}

const FIELD =
  "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-[15px] font-medium text-slate-900 " +
  "placeholder:font-normal placeholder:text-slate-400 shadow-sm transition " +
  "focus:border-lp-primary focus:outline-none focus:ring-2 focus:ring-lp-primary/30";

const LABEL = "mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500";

export function FlightsScreen() {
  const uid = useId();
  const fromId = `${uid}-from`;
  const toId = `${uid}-to`;
  const dateId = `${uid}-date`;
  const nameId = `${uid}-name`;

  // Each airport field holds the text it displays plus the resolved IATA code.
  // Only `.code` is ever sent to the search API.
  const [from, setFrom] = useState<AirportValue>(() => toAirportValue("MNL"));
  const [to, setTo] = useState<AirportValue>(() => toAirportValue("SIN"));
  const [date, setDate] = useState("2026-08-18");
  const [name, setName] = useState("");
  const [offers, setOffers] = useState<Offer[]>([]);
  const [mode, setMode] = useState<Mode | null>(null);
  const [loading, setLoading] = useState(false);
  const [bookingOfferId, setBookingOfferId] = useState<string | null>(null);
  // Offers whose logo image failed to load, so the card falls back to the
  // lettered avatar instead of leaving a broken image in the layout.
  const [logoFailed, setLogoFailed] = useState<Record<string, true>>({});
  const [display, setDisplay] = useState<DisplayCurrency>("PHP");
  const [fx, setFx] = useState<FxState>({});

  /**
   * Pull rates for each currency we need to convert *from*: whatever Duffel
   * quoted, plus PHP for the service fee. Usually one request.
   */
  async function loadFx(bases: string[]) {
    const wanted = Array.from(new Set(bases.filter(Boolean)));
    const results = await Promise.all(
      wanted.map(async (base) => {
        try {
          const r = await fetch(`/api/flights/fx?base=${encodeURIComponent(base)}`);
          const j = await r.json();
          if (!r.ok || !j?.ok || !j?.rates) return [base, null] as const;
          return [base, { rates: j.rates, date: j.date || "", source: j.source || "" }] as const;
        } catch {
          return [base, null] as const;
        }
      }),
    );
    setFx((prev) => {
      const next = { ...prev };
      for (const [base, table] of results) next[base] = table;
      return next;
    });
  }
  const [searched, setSearched] = useState(false);
  const [status, setStatus] = useState<Status>({
    kind: "idle",
    text: "Enter a route and date to see live fares.",
  });

  function swap() {
    setFrom(to);
    setTo(from);
  }

  async function search() {
    // The API takes IATA codes only, so an unresolved field stops here rather
    // than sending free text upstream.
    if (!from.code) {
      setStatus({ kind: "error", text: "LOCAL: pick an origin airport from the suggestions." });
      return;
    }
    if (!to.code) {
      setStatus({ kind: "error", text: "LOCAL: pick a destination airport from the suggestions." });
      return;
    }
    if (from.code === to.code) {
      setStatus({ kind: "error", text: "LOCAL: origin and destination are the same airport." });
      return;
    }

    setLoading(true);
    setStatus({ kind: "info", text: "Searching live fares…" });
    setOffers([]);
    setMode(null);
    setLogoFailed({});
    setSearched(true);
    try {
      const res = await fetch("/api/flights/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ from: from.code, to: to.code, departure_date: date }),
      });
      const data = await res.json();
      setMode((data.mode as Mode) ?? null);
      setOffers(data.offers || []);
      if (data.offers?.length) {
        // Rates for every currency we may convert from: Duffel's, plus PHP
        // for the service fee. Fire and forget — cards render without it.
        void loadFx([
          ...(data.offers as Offer[]).map((o) => o.currency),
          "PHP",
        ]);
        setStatus({
          kind: "info",
          text: `${data.offers.length} fare${data.offers.length === 1 ? "" : "s"} found for ${from.code} → ${to.code}.`,
        });
      } else {
        setStatus({
          kind: data.error ? "error" : "info",
          text: data.error || "No fares returned for that route and date.",
        });
      }
    } catch {
      setStatus({ kind: "error", text: "LOCAL: search request failed." });
    }
    setLoading(false);
  }

  async function book(offer: Offer) {
    if (!offer.offer_id && !offer.id) {
      setStatus({ kind: "error", text: "LOCAL: this offer has no id. Search again." });
      return;
    }
    if (!offer.passenger_ids?.length) {
      setStatus({ kind: "error", text: "LOCAL: Missing Duffel passenger id. Search again." });
      return;
    }
    if (!name.trim()) {
      setStatus({ kind: "error", text: "LOCAL: enter the passenger name first." });
      return;
    }

    setLoading(true);
    setBookingOfferId(offer.id);
    setStatus({ kind: "info", text: `Booking ${offer.airline}…` });
    try {
      const res = await fetch("/api/flights/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          offer_id: offer.offer_id || offer.id,
          passenger_ids: offer.passenger_ids,
          passenger: name.trim(),
          // Duffel's own total for this offer, verbatim. Deliberately NOT the
          // figure on screen: the display-currency selector only changes what
          // is rendered, never what is booked.
          total_amount: offer.total_amount ?? offer.base_amount,
          total_currency: offer.total_currency ?? offer.currency,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setStatus({
          kind: "success",
          pnr: data.pnr,
          text:
            (mode === "live"
              ? "Live Duffel order created."
              : "Test-key booking created. This is not a real ticket.") +
            " eTravel is not bundled with this booking — file the declaration separately.",
        });
      } else {
        setStatus({ kind: "error", text: data.error || "Booking failed." });
      }
    } catch {
      setStatus({ kind: "error", text: "LOCAL: booking request failed." });
    }
    setBookingOfferId(null);
    setLoading(false);
  }

  const modeCopy = mode ? MODE_COPY[mode] : null;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
      {/* ---------- Header ---------- */}
      <header className="mb-8 sm:mb-10">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-lp-primary/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-lp-primary ring-1 ring-inset ring-lp-primary/20">
          <PlaneTakeoff className="h-3.5 w-3.5" aria-hidden />
          eGov SuperAgent Flights
        </div>
        <h1 className="text-3xl font-bold leading-tight tracking-tight text-lp-ink sm:text-[2.6rem]">
          Book your flight.
          <br className="hidden sm:block" />{" "}
          <span className="bg-gradient-to-r from-lp-primary to-violet-600 bg-clip-text text-transparent">
            File eTravel separately for now.
          </span>
        </h1>
        <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-lp-body">
          {MODE_SUBCOPY[mode ?? "unknown"]}
        </p>
      </header>

      {/* ---------- Search card ---------- */}
      <section
        aria-label="Search flights"
        className="rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-xl shadow-slate-900/5 backdrop-blur sm:p-7"
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_auto_1fr_1fr_1.2fr] lg:items-end lg:gap-3">
          <AirportField
            id={fromId}
            label="From"
            icon={<Plane className="h-3.5 w-3.5" aria-hidden />}
            placeholder="City or airport code"
            value={from}
            onChange={setFrom}
            fieldClassName={FIELD}
            labelClassName={LABEL}
          />

          <div className="flex justify-center lg:pb-1">
            <button
              type="button"
              onClick={swap}
              aria-label="Swap origin and destination"
              title="Swap origin and destination"
              className="grid h-10 w-10 place-items-center rounded-full border border-slate-300 bg-white text-slate-500 shadow-sm transition hover:border-lp-primary hover:text-lp-primary focus:outline-none focus:ring-2 focus:ring-lp-primary/30"
            >
              <ArrowLeftRight className="h-4 w-4" aria-hidden />
            </button>
          </div>

          <AirportField
            id={toId}
            label="To"
            icon={<Plane className="h-3.5 w-3.5 -scale-x-100" aria-hidden />}
            placeholder="City or airport code"
            value={to}
            onChange={setTo}
            fieldClassName={FIELD}
            labelClassName={LABEL}
          />

          <div>
            <label htmlFor={dateId} className={LABEL}>
              <CalendarDays className="h-3.5 w-3.5" aria-hidden /> Departure
            </label>
            <input
              id={dateId}
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={FIELD}
            />
          </div>

          <div>
            <label htmlFor={nameId} className={LABEL}>
              <User className="h-3.5 w-3.5" aria-hidden /> Passenger
            </label>
            <input
              id={nameId}
              value={name}
              autoComplete="name"
              placeholder="Given name Family name"
              onChange={(e) => setName(e.target.value)}
              className={FIELD}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={search}
          disabled={loading}
          className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-lp-primary to-violet-600 px-6 py-3.5 text-[15px] font-semibold text-white shadow-lg shadow-lp-primary/25 transition hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-lp-primary/40 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:px-8"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          ) : (
            <Search className="h-4 w-4" aria-hidden />
          )}
          {loading ? "Working…" : "Search flights"}
        </button>

        {/* ---------- Trust strip ---------- */}
        <dl className="mt-6 grid gap-3 border-t border-slate-200/80 pt-5 text-xs sm:grid-cols-3">
          <div className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden />
            <div>
              <dt className="font-semibold text-slate-700">
                {modeCopy ? modeCopy.label : "Environment"}
              </dt>
              <dd className="text-slate-500">
                {modeCopy ? modeCopy.detail : "Shown after your first search."}
              </dd>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <Receipt className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden />
            <div>
              <dt className="font-semibold text-slate-700">PHP 350 service fee</dt>
              <dd className="text-slate-500">
                Our fee, charged in pesos. Shown as an estimate in other currencies.
              </dd>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden />
            <div>
              <dt className="font-semibold text-slate-700">Fares expire quickly</dt>
              <dd className="text-slate-500">No payment is collected on this page.</dd>
            </div>
          </div>
        </dl>
      </section>

      {/* ---------- Status ---------- */}
      <div aria-live="polite" className="mt-6">
        {status.kind === "success" ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                  Booking reference
                </p>
                <p className="font-mono text-3xl font-bold tracking-tight text-emerald-900">
                  {status.pnr}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-emerald-800">{status.text}</p>
              </div>
            </div>
          </div>
        ) : status.kind === "error" ? (
          <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden />
            <p className="break-words text-sm leading-relaxed text-rose-800">{status.text}</p>
          </div>
        ) : (
          <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white/70 px-4 py-3">
            {loading ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-lp-primary" aria-hidden />
            ) : (
              <Plane className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
            )}
            <p className="text-sm text-slate-600">{status.text}</p>
          </div>
        )}
      </div>

      {/* ---------- Display currency ---------- */}
      {offers.length > 0 && (
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Display currency
            </p>
            {(() => {
              // Name the source behind any converted figure on screen.
              const used = fx[offers[0]?.currency] ?? fx.PHP;
              if (display === offers[0]?.currency && display === "PHP") return null;
              if (!used) {
                return (
                  <p className="mt-0.5 text-[11px] text-amber-700">
                    Rates unavailable — fares shown as Duffel quoted them.
                  </p>
                );
              }
              return (
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Indicative rates{used.source ? ` from ${used.source}` : ""}
                  {used.date ? `, ${used.date}` : ""}. Duffel&rsquo;s own currency is what gets
                  booked.
                </p>
              );
            })()}
          </div>
          <div
            role="group"
            aria-label="Display currency"
            className="grid grid-cols-4 gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm sm:inline-flex"
          >
            {DISPLAY_CURRENCIES.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={display === c}
                onClick={() => setDisplay(c)}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-lp-primary/40 ${
                  display === c
                    ? "bg-lp-ink text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ---------- Results ---------- */}
      <section aria-label="Fares" className="mt-4 space-y-3">
        {loading && offers.length === 0 ? (
          [0, 1, 2].map((i) => (
            <div
              key={i}
              className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center gap-4">
                <div className="h-11 w-11 shrink-0 rounded-xl bg-slate-200" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-40 rounded bg-slate-200" />
                  <div className="h-3 w-28 rounded bg-slate-100" />
                </div>
                <div className="hidden space-y-2 sm:block">
                  <div className="h-5 w-24 rounded bg-slate-200" />
                  <div className="h-3 w-20 rounded bg-slate-100" />
                </div>
              </div>
            </div>
          ))
        ) : offers.length > 0 ? (
          offers.map((f) => {
            // --- Pricing -------------------------------------------------
            // The fare is Duffel's, in Duffel's currency. The fee is ours, in
            // pesos. Each is exact only when it is already in the currency on
            // screen; anything converted is marked an estimate. Nothing here
            // changes what is sent to Duffel.
            const fareAmount = parseFloat(f.base_amount);
            const fareConverted = Number.isFinite(fareAmount)
              ? convert(fareAmount, f.currency, display, fx)
              : null;
            const feeConverted = convert(SERVICE_FEE_PHP, "PHP", display, fx);
            const fareIsExact = f.currency === display;
            const feeIsExact = display === "PHP";
            const totalConverted =
              fareConverted !== null && feeConverted !== null ? fareConverted + feeConverted : null;
            const totalIsExact = fareIsExact && feeIsExact;
            const conversionMissing = fareConverted === null;

            const dep = timeOf(f.departing_at);
            const arr = timeOf(f.arriving_at);
            const depDay = dayOf(f.departing_at);
            const dur = humanDuration(f.duration);
            const stops = stopsLabel(f.stops);
            const hasTimeline = Boolean(dep || arr);
            const isBooking = bookingOfferId === f.id;
            const showLogo = Boolean(f.airline_logo_url) && !logoFailed[f.id];

            return (
              <article
                key={f.id}
                className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300 hover:shadow-md sm:p-6"
              >
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                  {/* Airline + itinerary */}
                  <div className="flex min-w-0 flex-1 items-start gap-4">
                    {/* Airline mark. Fixed 44px box either way, so swapping a
                        logo for the lettered fallback never shifts the row. */}
                    {showLogo ? (
                      <div className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={f.airline_logo_url as string}
                          alt={`${f.airline} logo`}
                          width={32}
                          height={32}
                          loading="lazy"
                          className="h-full w-full object-contain"
                          onError={() => setLogoFailed((prev) => ({ ...prev, [f.id]: true }))}
                        />
                      </div>
                    ) : (
                      <div
                        aria-hidden
                        className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-lp-primary to-violet-600 text-base font-bold text-white shadow-sm"
                      >
                        {(f.airline_iata || f.airline.charAt(0)).slice(0, 2).toUpperCase()}
                      </div>
                    )}

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                        <h3 className="truncate font-semibold text-lp-ink">{f.airline}</h3>
                        {f.flight_number && (
                          <span className="font-mono text-xs text-slate-400">
                            {f.flight_number}
                          </span>
                        )}
                      </div>

                      {hasTimeline ? (
                        <div className="mt-2 flex items-center gap-3">
                          <div>
                            <div className="text-lg font-semibold leading-none text-lp-ink">
                              {dep ?? "—"}
                            </div>
                            <div className="mt-1 text-xs font-medium text-slate-500">{f.from}</div>
                          </div>
                          <div className="flex min-w-[64px] flex-1 flex-col items-center">
                            <div className="flex w-full items-center gap-1">
                              <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                              <span className="h-px flex-1 bg-slate-200" />
                              <Plane className="h-3 w-3 text-slate-400" aria-hidden />
                              <span className="h-px flex-1 bg-slate-200" />
                              <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                            </div>
                            {(dur || stops) && (
                              <div className="mt-1 text-[11px] text-slate-500">
                                {[dur, stops].filter(Boolean).join(" · ")}
                              </div>
                            )}
                          </div>
                          <div className="text-right">
                            <div className="text-lg font-semibold leading-none text-lp-ink">
                              {arr ?? "—"}
                            </div>
                            <div className="mt-1 text-xs font-medium text-slate-500">{f.to}</div>
                          </div>
                        </div>
                      ) : (
                        <div className="mt-1.5 text-sm font-medium text-slate-600">
                          {f.from} → {f.to}
                          {(dur || stops) && (
                            <span className="ml-2 text-xs font-normal text-slate-500">
                              {[dur, stops].filter(Boolean).join(" · ")}
                            </span>
                          )}
                        </div>
                      )}

                      <div className="mt-1.5 truncate text-xs text-slate-500">
                        {[depDay, f.from_city || f.from_name, f.to_city || f.to_name]
                          .filter(Boolean)
                          .join(" · ")}
                      </div>
                    </div>
                  </div>

                  {/* Price + CTA */}
                  <div className="shrink-0 border-t border-slate-100 pt-4 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0 sm:text-right">
                    {conversionMissing ? (
                      <>
                        <div className="text-2xl font-bold tracking-tight text-lp-ink">
                          {money(fareAmount, f.currency)}
                        </div>
                        <p className="mt-1 max-w-[16rem] text-xs text-amber-700">
                          Conversion unavailable right now.
                        </p>
                        <p className="mt-0.5 max-w-[16rem] text-xs text-slate-500">
                          {money(SERVICE_FEE_PHP, "PHP")} service fee is not included in this
                          total.
                        </p>
                      </>
                    ) : (
                      <>
                        <div className="text-2xl font-bold tracking-tight text-lp-ink">
                          {!totalIsExact && <span className="text-slate-400">≈ </span>}
                          {money(totalConverted ?? fareConverted ?? fareAmount, display)}
                        </div>
                        <p className="mt-1 max-w-[16rem] text-xs text-slate-500">
                          {fareIsExact ? "" : "≈ "}
                          {money(fareConverted as number, display)} fare
                          {feeConverted !== null && (
                            <>
                              {" + "}
                              {feeIsExact ? "" : "≈ "}
                              {money(feeConverted, display)} service fee
                            </>
                          )}
                        </p>
                        {!totalIsExact && (
                          <p className="mt-0.5 max-w-[16rem] text-[11px] text-slate-400">
                            Estimate. Nothing is charged on this page.
                          </p>
                        )}
                        {!fareIsExact && (
                          <p className="mt-0.5 max-w-[16rem] text-xs text-slate-500">
                            Original fare: {money(fareAmount, f.currency)}
                          </p>
                        )}
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => book(f)}
                      disabled={loading}
                      className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-lp-ink px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-lp-primary focus:outline-none focus:ring-2 focus:ring-lp-primary/40 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                    >
                      {isBooking && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                      {isBooking ? "Booking…" : "Book flight"}
                    </button>
                  </div>
                </div>
              </article>
            );
          })
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white/60 px-6 py-14 text-center">
            <div
              aria-hidden
              className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400"
            >
              <PlaneTakeoff className="h-5 w-5" />
            </div>
            <p className="font-semibold text-lp-ink">
              {searched ? "No fares for this route and date" : "No fares yet"}
            </p>
            <p className="mx-auto mt-1.5 max-w-sm text-sm text-slate-500">
              {searched
                ? "Try a different date or a nearby airport."
                : "Pick a route and a departure date, then search to see live fares."}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
