"use client";
// The redesigned Results page's record card: "$5,000 since 5 Nov would now be" over the balance, the change, a stake
// chip that opens the bankroll and per-acca choices, and the bankroll chart (click a day with accas to open it).
// Whatever the page passes as children (the recent days) sits under the chart. Colours are theme tokens.
import { useId, useState, type ReactNode } from "react";
import { TOKENS, type Tokens } from "./tokens";
import { RESULTS_COPY, type PeriodView } from "./accaRecord";
import AccaRecordChart, { shortDate, signedUsd, usd } from "./AccaRecordChart";

const mix = (c: string, pct: number) => `color-mix(in srgb, ${c} ${pct}%, transparent)`;

function Options({
  label,
  options,
  value,
  format,
  onPick,
  t,
}: {
  label: string;
  options: readonly number[];
  value: number;
  format: (n: number) => string;
  onPick: (n: number) => void;
  t: Tokens;
}) {
  return (
    <div role="group" aria-label={label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
      <span style={{ fontSize: 12, fontWeight: 700, color: t.text2 }}>{label}</span>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {options.map((o) => {
          const on = o === value;
          return (
            <button
              key={o}
              type="button"
              aria-pressed={on}
              onClick={() => onPick(o)}
              style={{
                minHeight: 34,
                padding: "0 10px",
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 800,
                fontFamily: "inherit",
                fontVariantNumeric: "tabular-nums",
                cursor: "pointer",
                background: on ? t.text : t.surface,
                color: on ? t.surface : t.text2,
                border: `1px solid ${on ? t.text : mix(t.text, 12)}`,
              }}
            >
              {format(o)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function RecordCard({
  view,
  startOpts,
  pctOpts,
  onStart,
  onPct,
  onPickDay,
  canOpen,
  dayChange,
  desktop,
  children,
}: {
  view: PeriodView;
  startOpts: readonly number[];
  pctOpts: readonly number[];
  onStart: (start: number) => void;
  onPct: (pct: number) => void;
  onPickDay?: (date: string) => void;
  canOpen?: (date: string) => boolean;
  /** A day's change for the chart's readout (the page's dayNet for a day with accas). */
  dayChange?: (date: string) => number;
  desktop: boolean;
  children?: ReactNode;
}) {
  const t = TOKENS;
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <section
      style={{
        background: t.surface,
        border: `1px solid ${t.border}`,
        borderRadius: 20,
        padding: desktop ? 22 : 18,
        display: "flex",
        flexDirection: "column",
        gap: 20,
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 8, maxWidth: 640 }}>
        <div style={{ fontSize: 15, fontWeight: 600, color: t.text2 }}>{RESULTS_COPY.headline(usd(view.start), shortDate(view.since))}</div>
        <div
          style={{
            fontSize: desktop ? 48 : 40,
            fontWeight: 800,
            letterSpacing: "-0.03em",
            lineHeight: 1.05,
            color: t.text,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {usd(view.end)}
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
          <span style={{ fontSize: 17, fontWeight: 800, color: view.change >= 0 ? t.greenText : t.redText, fontVariantNumeric: "tabular-nums" }}>
            {signedUsd(view.change)}
          </span>
          <button
            type="button"
            aria-expanded={open}
            aria-controls={open ? panelId : undefined}
            onClick={() => setOpen((o) => !o)}
            style={{
              minHeight: 32,
              padding: "0 12px",
              borderRadius: 999,
              background: t.surface,
              border: `1px solid ${open ? t.text : mix(t.text, 14)}`,
              color: t.text,
              fontSize: 13,
              fontWeight: 700,
              fontFamily: "inherit",
              fontVariantNumeric: "tabular-nums",
              cursor: "pointer",
            }}
          >
            {RESULTS_COPY.perAcca(usd(view.stake), view.pct)} {open ? "▴" : "▾"}
          </button>
        </div>
        {open && (
          <div id={panelId} style={{ background: t.page, borderRadius: 12, padding: 12, display: "flex", flexDirection: "column", gap: 8 }}>
            <Options label={RESULTS_COPY.startWith} options={startOpts} value={view.start} format={usd} onPick={onStart} t={t} />
            <Options label={RESULTS_COPY.onEach} options={pctOpts} value={view.pct} format={(p) => `${p}%`} onPick={onPct} t={t} />
          </div>
        )}
      </div>

      <AccaRecordChart balances={view.balances} start={view.start} net={view.net} onPickDay={onPickDay} canOpen={canOpen} dayChange={dayChange} />

      {children}
    </section>
  );
}
