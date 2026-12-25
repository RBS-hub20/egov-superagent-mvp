"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
  airportByIata,
  formatAirport,
  searchAirports,
  type Airport,
} from "@/lib/flights/airports";

/**
 * Airport picker.
 *
 * Suggestions appear while typing, each showing the airport name, city,
 * country and IATA code. Picking one puts "City (CODE)" in the field, while
 * `value.code` keeps the bare IATA code — that code is the only thing the
 * caller ever sends to the search API.
 *
 * A three-letter code typed directly is accepted even when it isn't in the
 * bundled list, so a finite dataset never blocks a search.
 */

export type AirportValue = {
  /** What the field displays. "Manila (MNL)" once an airport is chosen. */
  query: string;
  /** The resolved IATA code, or "" while the field is unresolved. */
  code: string;
};

export function toAirportValue(code: string): AirportValue {
  const a = airportByIata(code);
  return a ? { query: formatAirport(a), code: a.iata } : { query: code, code };
}

/** Pull a code out of free text: "Manila (MNL)" or a bare "MNL". */
function resolveTyped(text: string): AirportValue | null {
  const t = text.trim();
  if (!t) return null;

  const bracketed = t.match(/\(([A-Za-z]{3})\)\s*$/);
  if (bracketed) return toAirportValue(bracketed[1].toUpperCase());

  if (/^[A-Za-z]{3}$/.test(t)) return toAirportValue(t.toUpperCase());

  const hits = searchAirports(t, 2);
  if (hits.length === 1) return { query: formatAirport(hits[0]), code: hits[0].iata };

  return null;
}

export function AirportField({
  id,
  label,
  icon,
  placeholder,
  value,
  onChange,
  fieldClassName,
  labelClassName,
}: {
  id: string;
  label: string;
  icon: ReactNode;
  placeholder: string;
  value: AirportValue;
  onChange: (next: AirportValue) => void;
  fieldClassName: string;
  labelClassName: string;
}) {
  const listId = `${useId()}-listbox`;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);

  // Only suggest while the field is being typed into, never for the settled
  // "City (CODE)" text of an airport already chosen.
  const suggestions = open && !value.code ? searchAirports(value.query) : [];
  const rawCode = /^[A-Za-z]{3}$/.test(value.query.trim()) ? value.query.trim().toUpperCase() : null;
  const offerRawCode = Boolean(open && !value.code && rawCode && suggestions.length === 0);

  useEffect(() => {
    if (!open) return;
    function onDocPointerDown(e: PointerEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onDocPointerDown);
    return () => document.removeEventListener("pointerdown", onDocPointerDown);
  }, [open]);

  function choose(a: Airport) {
    onChange({ query: formatAirport(a), code: a.iata });
    setOpen(false);
    setActive(0);
  }

  function commitTyped() {
    if (value.code) return;
    const resolved = resolveTyped(value.query);
    if (resolved) onChange(resolved);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") {
      setOpen(false);
      return;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!open) {
        setOpen(true);
        return;
      }
      if (!suggestions.length) return;
      e.preventDefault();
      setActive((i) =>
        e.key === "ArrowDown"
          ? (i + 1) % suggestions.length
          : (i - 1 + suggestions.length) % suggestions.length,
      );
      return;
    }
    if (e.key === "Enter") {
      if (open && suggestions[active]) {
        e.preventDefault();
        choose(suggestions[active]);
      } else if (open && offerRawCode && rawCode) {
        e.preventDefault();
        onChange(toAirportValue(rawCode));
        setOpen(false);
      }
    }
  }

  return (
    <div ref={wrapRef} className="relative">
      <label htmlFor={id} className={labelClassName}>
        {icon} {label}
      </label>
      <input
        id={id}
        role="combobox"
        aria-expanded={open && (suggestions.length > 0 || offerRawCode)}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={
          open && suggestions[active] ? `${listId}-opt-${active}` : undefined
        }
        autoComplete="off"
        placeholder={placeholder}
        value={value.query}
        onChange={(e) => {
          // Typing always clears the resolved code: the field is unresolved
          // again until an airport is picked or the text resolves on its own.
          onChange({ query: e.target.value, code: "" });
          setActive(0);
          setOpen(true);
        }}
        onFocus={(e) => {
          e.target.select();
          setOpen(true);
        }}
        onBlur={commitTyped}
        onKeyDown={onKeyDown}
        className={fieldClassName}
      />

      {open && (suggestions.length > 0 || offerRawCode) && (
        <ul
          id={listId}
          role="listbox"
          aria-label={`${label} suggestions`}
          className="absolute z-30 mt-1.5 max-h-72 w-full min-w-[17rem] overflow-auto rounded-xl border border-slate-200 bg-white py-1 shadow-xl shadow-slate-900/10"
        >
          {suggestions.map((a, i) => (
            <li
              key={a.iata}
              id={`${listId}-opt-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseEnter={() => setActive(i)}
              // pointerdown fires before blur, so the pick isn't lost.
              onPointerDown={(e) => {
                e.preventDefault();
                choose(a);
              }}
              className={`flex cursor-pointer items-center gap-3 px-3 py-2 ${
                i === active ? "bg-lp-primary/10" : ""
              }`}
            >
              <span className="w-10 shrink-0 rounded-md bg-slate-100 py-1 text-center font-mono text-xs font-bold text-slate-700">
                {a.iata}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-lp-ink">{a.name}</span>
                <span className="block truncate text-xs text-slate-500">
                  {a.city}, {a.country}
                </span>
              </span>
            </li>
          ))}

          {offerRawCode && rawCode && (
            <li
              role="option"
              aria-selected
              onPointerDown={(e) => {
                e.preventDefault();
                onChange(toAirportValue(rawCode));
                setOpen(false);
              }}
              className="flex cursor-pointer items-center gap-3 bg-lp-primary/10 px-3 py-2"
            >
              <span className="w-10 shrink-0 rounded-md bg-slate-100 py-1 text-center font-mono text-xs font-bold text-slate-700">
                {rawCode}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-medium text-lp-ink">
                  Use {rawCode} as an airport code
                </span>
                <span className="block text-xs text-slate-500">Not in the suggestion list</span>
              </span>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
