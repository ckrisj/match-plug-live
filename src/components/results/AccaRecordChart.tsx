"use client";
// The acca record's bankroll chart (member Results page): move the cursor, drag a finger or use the arrow keys / Home /
// End along it to read any day's balance and that day's change (for a day with accas, dayChange: the same day total as
// the recent days, the day panel and the email). The readout shows only while a day is active (nothing when idle: the
// last balance is already the headline); screen readers get it from the slider's aria-valuetext. Clicking, tapping or pressing Enter on a day that had accas
// opens it (onPickDay, only when canOpen says so). Vertical scrolling still works on touch (touch-action: pan-y).
// Colours are theme tokens.
import { useState } from "react";
import { useMediaQuery } from "./useMediaQuery";
import { TOKENS } from "./tokens";
import { RESULTS_COPY } from "./accaRecord";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const shortDate = (iso: string) => `${Number(iso.slice(8))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;
const longDate = (iso: string) => `${DAYS[new Date(`${iso}T00:00:00Z`).getUTCDay()]} ${Number(iso.slice(8))} ${MONTHS_LONG[Number(iso.slice(5, 7)) - 1]}`;
export const usd = (n: number) => `$${Math.round(Math.abs(n)).toLocaleString("en-US")}`;
export const signedUsd = (n: number) => `${Math.round(n) >= 0 ? "+" : "−"}${usd(n)}`;

const W = 600;
const H = 150;
const PAD = 6;

export default function AccaRecordChart({
  balances,
  start,
  net,
  onPickDay,
  canOpen,
  dayChange,
}: {
  balances: { date: string; balance: number }[];
  start: number;
  net: Record<string, number>;
  /** Opens a day's panel; only called for a day canOpen accepts. */
  onPickDay?: (date: string) => void;
  /** Whether a day had accas (so it can be opened). */
  canOpen?: (date: string) => boolean;
  /** A day's change in dollars, used for days with accas (falls back to the balance difference). */
  dayChange?: (date: string) => number;
}) {
  const t = TOKENS;
  const [active, setActive] = useState<number | null>(null);
  const finePointer = useMediaQuery("(pointer: fine)");
  const n = balances.length;
  if (n < 2) return null;

  const values = [start, ...balances.map((b) => b.balance)];
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const x = (i: number) => PAD + (i / (n - 1)) * (W - 2 * PAD);
  const y = (v: number) => PAD + (1 - (v - min) / span) * (H - 2 * PAD);
  const line = balances.map((b, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(b.balance).toFixed(1)}`).join(" ");
  const area = `${line} L${x(n - 1).toFixed(1)},${H} L${x(0).toFixed(1)},${H} Z`;

  const i = active === null ? n - 1 : Math.min(active, n - 1);
  const point = balances[i];
  const moved = net[point.date] ?? 0;
  // Without canOpen (older callers) a day that moved the balance is taken to have had accas.
  const hadAccas = canOpen ? canOpen(point.date) : Math.round(moved) !== 0;
  const change = hadAccas && dayChange ? dayChange(point.date) : moved;
  const changeText = hadAccas ? RESULTS_COPY.thatDay(signedUsd(change)) : RESULTS_COPY.noAccas;
  const tone = (v: number) => (v > 0 ? t.greenText : v < 0 ? t.redText : t.muted);

  const indexAt = (clientX: number, el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    const svgX = ((clientX - r.left) / r.width) * W;
    return Math.max(0, Math.min(n - 1, Math.round(((svgX - PAD) / (W - 2 * PAD)) * (n - 1))));
  };
  const pick = (clientX: number, el: HTMLElement) => setActive(indexAt(clientX, el));
  const open = (k: number) => {
    const date = balances[k]?.date;
    if (date && canOpen?.(date) && onPickDay) onPickDay(date);
  };
  const clickable = !!onPickDay && hadAccas && active !== null;

  return (
    <figure style={{ margin: 0, display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", columnGap: 12, rowGap: 4, fontSize: 13, minHeight: 22 }}>
        {active !== null && (
          <>
            <span style={{ fontWeight: 700, color: t.text2 }}>{longDate(point.date)}</span>
            <span style={{ fontSize: 16, fontWeight: 800, color: t.text, fontVariantNumeric: "tabular-nums" }}>{usd(point.balance)}</span>
            <span style={{ fontWeight: 700, color: hadAccas ? tone(change) : t.muted, fontVariantNumeric: "tabular-nums" }}>{changeText}</span>
            {onPickDay && hadAccas && <span style={{ color: t.muted }}>· {finePointer ? RESULTS_COPY.clickHint : RESULTS_COPY.tapHint}</span>}
          </>
        )}
      </div>

      <div
        tabIndex={0}
        role="slider"
        aria-label="Bankroll by day"
        aria-valuemin={0}
        aria-valuemax={n - 1}
        aria-valuenow={i}
        aria-valuetext={`${longDate(point.date)}: ${usd(point.balance)}, ${changeText}`}
        onPointerMove={(e) => pick(e.clientX, e.currentTarget)}
        onPointerDown={(e) => pick(e.clientX, e.currentTarget)}
        onPointerLeave={(e) => {
          if (e.pointerType === "mouse") setActive(null); // a finger lifting keeps the day it was on
        }}
        onBlur={() => setActive(null)}
        onClick={(e) => open(indexAt(e.clientX, e.currentTarget))}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") setActive(Math.max(0, (active ?? n) - 1)); // from idle, the first press lands on the last day
          else if (e.key === "ArrowRight") setActive(Math.min(n - 1, i + 1));
          else if (e.key === "Home") setActive(0);
          else if (e.key === "End") setActive(n - 1);
          else if (e.key === "Enter" && active !== null) open(i);
          else return;
          e.preventDefault();
        }}
        className="mp-acca-chart"
        style={{ position: "relative", height: 150, cursor: clickable ? "pointer" : "crosshair", touchAction: "pan-y", userSelect: "none", outline: "none", borderRadius: 8 }}
      >
        <style>{`.mp-acca-chart:focus-visible{box-shadow:0 0 0 2px ${t.green}}`}</style>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true" style={{ width: "100%", height: "100%", display: "block" }}>
          <path d={area} fill={t.tintGreen} />
          <line x1={PAD} x2={W - PAD} y1={y(start)} y2={y(start)} stroke={t.muted} strokeOpacity={0.6} strokeDasharray="4 6" strokeWidth={1} vectorEffect="non-scaling-stroke" />
          <path d={line} fill="none" stroke={t.green} strokeWidth={2.5} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        </svg>
        {active !== null && (
          <>
            {/* Cursor line and dot in HTML, so they stay round and thin however the chart stretches. */}
            <div style={{ pointerEvents: "none", position: "absolute", top: 0, bottom: 0, width: 1, background: `color-mix(in srgb, ${t.text} 18%, transparent)`, left: `${(x(i) / W) * 100}%` }} />
            <div
              style={{
                pointerEvents: "none",
                position: "absolute",
                width: 12,
                height: 12,
                boxSizing: "border-box",
                transform: "translate(-50%, -50%)",
                borderRadius: "50%",
                border: `2px solid ${t.surface}`,
                background: t.green,
                boxShadow: `0 0 0 3px color-mix(in srgb, ${t.green} 22%, transparent)`,
                left: `${(x(i) / W) * 100}%`,
                top: `${(y(point.balance) / H) * 100}%`,
              }}
            />
          </>
        )}
      </div>

      <figcaption style={{ display: "flex", justifyContent: "space-between", gap: 12, whiteSpace: "nowrap", fontSize: 12, color: t.muted }}>
        <span>{shortDate(balances[0].date)}</span>
        <span>{shortDate(balances[n - 1].date)}</span>
      </figcaption>
    </figure>
  );
}
