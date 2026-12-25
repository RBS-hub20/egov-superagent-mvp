"use client";

import { useState } from "react";

/**
 * Flight search and booking.
 *
 * Nothing here claims an eTravel declaration was raised: the booking route does
 * not create one yet. Fares are shown in the currency Duffel quoted them in,
 * and the PHP service fee is only added to a total that is already in PHP — we
 * do not convert between currencies.
 */

type Offer = {
  id: string;
  offer_id: string;
  passenger_ids: string[];
  airline: string;
  from?: string;
  to?: string;
  base_amount: string;
  currency: string;
  fee_php: number | null;
  grand_total: string | null;
};

type Mode = "test" | "live" | "unknown";

const MODE_LABEL: Record<Mode, string> = {
  test: "TEST KEY — bookings are not real tickets.",
  live: "LIVE KEY — bookings create real orders.",
  unknown: "Duffel environment could not be determined from the configured key.",
};

export function FlightsScreen() {
  const [from, setFrom] = useState("MNL");
  const [to, setTo] = useState("SIN");
  const [date, setDate] = useState("2026-08-18");
  const [name, setName] = useState("");
  const [offers, setOffers] = useState<Offer[]>([]);
  const [mode, setMode] = useState<Mode | null>(null);
  const [loading, setLoading] = useState(false);
  const [bookingRef, setBookingRef] = useState<string | null>(null);
  const [msg, setMsg] = useState("Search a route to see live Duffel fares.");

  async function search() {
    setLoading(true);
    setMsg("Searching Duffel…");
    setBookingRef(null);
    setOffers([]);
    setMode(null);
    try {
      const res = await fetch("/api/flights/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ from, to, departure_date: date }),
      });
      const data = await res.json();
      setMode((data.mode as Mode) ?? null);
      setOffers(data.offers || []);
      if (data.offers?.length) {
        setMsg(`${data.offers.length} offer${data.offers.length === 1 ? "" : "s"} found.`);
      } else {
        setMsg(data.error || "No offers returned for that route and date.");
      }
    } catch {
      setMsg("LOCAL: search request failed.");
    }
    setLoading(false);
  }

  async function book(offer: Offer) {
    if (!offer.offer_id && !offer.id) {
      setMsg("LOCAL: this offer has no id. Search again.");
      return;
    }
    if (!offer.passenger_ids?.length) {
      setMsg("LOCAL: Missing Duffel passenger id. Search again.");
      return;
    }
    if (!name.trim()) {
      setMsg("LOCAL: enter the passenger name first.");
      return;
    }

    setLoading(true);
    setMsg(`Booking ${offer.airline}…`);
    try {
      const res = await fetch("/api/flights/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          offer_id: offer.offer_id || offer.id,
          passenger_ids: offer.passenger_ids,
          passenger: name.trim(),
        }),
      });
      const data = await res.json();
      if (data.success) {
        setBookingRef(data.pnr);
        setMsg(
          `Order created. PNR ${data.pnr}. ` +
            (mode === "live"
              ? "This is a live Duffel order."
              : "This is a test-key booking, not a real ticket.") +
            " eTravel bundling is not connected yet — file the eTravel declaration separately.",
        );
      } else {
        setMsg(data.error || "Booking failed.");
      }
    } catch {
      setMsg("LOCAL: booking request failed.");
    }
    setLoading(false);
  }

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Flights</h1>
        <p className="text-sm opacity-60">
          Live Duffel fare search. eTravel is not bundled with a booking yet — it still has to be
          filed separately.
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-zinc-900 p-4 rounded-xl">
        <div>
          <label className="text-xs opacity-60">FROM</label>
          <input
            value={from}
            onChange={(e) => setFrom(e.target.value.toUpperCase())}
            className="w-full bg-zinc-800 p-2 rounded mt-1"
          />
        </div>
        <div>
          <label className="text-xs opacity-60">TO</label>
          <input
            value={to}
            onChange={(e) => setTo(e.target.value.toUpperCase())}
            className="w-full bg-zinc-800 p-2 rounded mt-1"
          />
        </div>
        <div>
          <label className="text-xs opacity-60">DATE</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full bg-zinc-800 p-2 rounded mt-1"
          />
        </div>
        <div>
          <label className="text-xs opacity-60">PASSENGER</label>
          <input
            value={name}
            placeholder="Given name Family name"
            onChange={(e) => setName(e.target.value)}
            className="w-full bg-zinc-800 p-2 rounded mt-1"
          />
        </div>
      </div>

      <button
        onClick={search}
        disabled={loading}
        className="bg-blue-600 px-6 py-2 rounded-full disabled:opacity-50"
      >
        {loading ? "Processing…" : "Search flights"}
      </button>

      <div className="text-xs p-3 rounded-lg bg-zinc-800 border border-zinc-700 space-y-1">
        <div>
          {msg}
          {bookingRef && <span className="font-bold text-green-400"> PNR {bookingRef}</span>}
        </div>
        {mode && <div className="opacity-60">{MODE_LABEL[mode]}</div>}
      </div>

      <div className="space-y-3">
        {offers.map((f) => {
          const feeApplies = f.fee_php !== null && f.grand_total !== null;
          return (
            <div
              key={f.id}
              className="bg-zinc-900 p-4 rounded-xl flex justify-between gap-4 border border-zinc-800"
            >
              <div>
                <div className="font-bold">{f.airline}</div>
                <div className="text-xs opacity-60">
                  {f.from} to {f.to}
                </div>
                <div className="text-xs text-yellow-400 mt-1">
                  {feeApplies ? (
                    <>
                      Base {f.base_amount} {f.currency} + {f.fee_php} PHP service fee ={" "}
                      {f.grand_total} {f.currency}
                    </>
                  ) : (
                    <>
                      Base fare in {f.currency}. PHP 350 service fee not included in this test total
                      yet.
                    </>
                  )}
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-xl font-bold">
                  {feeApplies ? f.grand_total : f.base_amount} {f.currency}
                </div>
                <button
                  onClick={() => book(f)}
                  disabled={loading}
                  className="mt-2 bg-blue-600 px-4 py-2 rounded-full text-sm disabled:opacity-50"
                >
                  Book flight
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
