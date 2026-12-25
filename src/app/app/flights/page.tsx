import type { Metadata } from "next";
import { FlightsScreen } from "@/components/flights/FlightsScreen";

export const metadata: Metadata = {
  title: "Flights",
  description:
    // Static metadata cannot know which Duffel environment the key belongs to,
    // so it stays neutral. The page itself states test vs live once known.
    "Fare search via Duffel. Book a flight in a few taps — the eTravel declaration is still filed separately for now.",
  alternates: { canonical: "/app/flights" },
};

export default function FlightsPage() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50">
      <FlightsScreen />
    </main>
  );
}
