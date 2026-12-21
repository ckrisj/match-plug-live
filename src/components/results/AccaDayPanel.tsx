"use client";
// The redesigned Results page's day panel (design_handoff_results "Day panel"): opened from a chart day, a recent-day
// row or a calendar cell. A right drawer (480 wide) on desktop, a bottom sheet (up to 90vh, scrolling) on phones.
// Header: the date over "2 won · 1 lost · +$288 at $250 each". One card per acca: ✓ / ✗, the market, the tier pill,
// "4 legs · total odds 3.52" and the amount at the member's stake; then its legs with ✓ / ✗ (a void leg "–").
// Escape, the scrim and ✕ close it; focus goes to ✕ on open and back to the opener on close; Tab stays inside.
// Colours are theme tokens (light and dark).
import { CSSProperties, RefObject, useEffect, useRef } from "react";
import { TOKENS, type Tokens } from "./tokens";
import { RESULTS_COPY, dayAmount, dayHeader, netTone, type AccaDayView, type AccaLegView, type AccaTicketView } from "./accaRecord";
import { signedUsd, usd } from "./AccaRecordChart";

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
export const RING_CLASS = "mp-results-overlay-focus";
export const RING_CSS = `.${RING_CLASS}{outline:none}.${RING_CLASS}:focus-visible{outline:2px solid var(--mp-results-ring);outline-offset:2px}`;

export const mix = (c: string, pct: number) => `color-mix(in srgb, ${c} ${pct}%, transparent)`;

/** Scrim and shadow tints for the overlays. */
export function overlayTints(t: Tokens) {
  return { scrim: mix(t.text, 30), shadow: (pct: number) => mix(t.text, pct) };
}

/**
 * Shared overlay behaviour: while open, remember the opener, focus `initial`, lock page scroll, close on Escape and keep
 * Tab inside `panel`; on close, restore scroll and send focus back to the opener.
 */
export function useOverlay(open: boolean, panel: RefObject<HTMLElement | null>, initial: RefObject<HTMLElement | null>, onClose: () => void) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const openerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open || typeof document === "undefined") return;
    const active = document.activeElement;
    openerRef.current = active instanceof HTMLElement && active !== document.body ? active : null;
    initial.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
      const el = openerRef.current;
      openerRef.current = null;
      if (el && el.isConnected) el.focus();
    };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open || typeof document === "undefined") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab") return;
      const el = panel.current;
      if (!el) return;
      const items = Array.from(el.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (!el.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
}

/** The ✕ button of both overlays (36×36, radius 10, 1px border). */
export function CloseButton({ btnRef, onClose, t }: { btnRef: RefObject<HTMLButtonElement | null>; onClose: () => void; t: Tokens }) {
  return (
    <button
      ref={btnRef}
      type="button"
      className={RING_CLASS}
      onClick={onClose}
      aria-label={RESULTS_COPY.close}
      style={{
        flex: "none", width: 36, height: 36, borderRadius: 10, border: `1px solid ${t.border}`, background: t.surface, color: t.text,
        fontFamily: "inherit", fontSize: 16, lineHeight: 1, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
      }}
    >
      <span aria-hidden="true">✕</span>
    </button>
  );
}

const TITLE_ID = "mp-results-day-title";

function TierPill({ tier, t }: { tier: AccaTicketView["tier"]; t: Tokens }) {
  const colors =
    tier === "Elite" ? { color: t.elite, background: t.tintViolet }
    : tier === "VIP" ? { color: t.greenText, background: t.tintGreen }
    : { color: t.text2, background: t.fill };
  return (
    <span
      style={{
        ...colors, flex: "none", display: "inline-block", padding: "3px 7px", borderRadius: 999, fontSize: 10, fontWeight: 800, lineHeight: 1.1,
        whiteSpace: "nowrap",
      }}
    >
      {tier}
    </span>
  );
}

function legMark(l: AccaLegView, t: Tokens): { mark: string; color: string; label: string } {
  if (l.result === "won") return { mark: "✓", color: t.greenText, label: "won" };
  if (l.result === "lost") return { mark: "✗", color: t.redText, label: "lost" };
  return { mark: "–", color: t.muted, label: "void" };
}

function Leg({ l, t }: { l: AccaLegView; t: Tokens }) {
  const m = legMark(l, t);
  const match = [l.home, l.away].filter(Boolean).join(" vs ");
  return (
    <li
      style={{
        display: "grid", gridTemplateColumns: "1fr auto 22px", gap: 10, alignItems: "center", padding: "10px 14px",
        borderTop: `1px solid ${mix(t.text, 6)}`,
      }}
    >
      <span style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
        {match ? <span style={{ fontSize: 12, color: t.muted, overflowWrap: "anywhere" }}>{match}</span> : null}
        <span style={{ fontSize: 14, fontWeight: 700, color: t.text, overflowWrap: "anywhere" }}>{l.pick ?? "–"}</span>
      </span>
      <span style={{ fontSize: 13, fontWeight: 700, color: t.text2 }}>{l.odds != null ? l.odds.toFixed(2) : ""}</span>
      <span style={{ fontSize: 14, fontWeight: 800, color: m.color, textAlign: "center" }}>
        <span aria-hidden="true">{m.mark}</span>
        <span style={srOnly}>{m.label}</span>
      </span>
    </li>
  );
}

const srOnly: CSSProperties = {
  position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0,0,0,0)", whiteSpace: "nowrap", border: 0,
};

function AccaCard({ a, stake, t }: { a: AccaTicketView; stake: number; t: Tokens }) {
  const amount = dayAmount(a, stake);
  const tone = a.won ? t.greenText : t.redText;
  return (
    <article style={{ border: `1px solid ${t.border}`, borderRadius: 16, overflow: "hidden", flex: "none" }}>
      <div style={{ background: t.page, padding: "12px 14px", display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
        <div style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 3 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
            <span style={{ fontSize: 15, fontWeight: 800, color: tone }}>
              <span aria-hidden="true">{a.won ? "✓" : "✗"}</span>
              <span style={srOnly}>{a.won ? "won" : "lost"}</span>
            </span>
            <span style={{ fontSize: 15, fontWeight: 800, color: t.text, overflowWrap: "anywhere" }}>{a.market}</span>
            <TierPill tier={a.tier} t={t} />
          </div>
          <span style={{ fontSize: 12, color: t.text2 }}>{RESULTS_COPY.legs(a.legs.length, a.odds.toFixed(2))}</span>
        </div>
        <span style={{ flex: "none", fontSize: 16, fontWeight: 800, color: tone }}>{signedUsd(amount)}</span>
      </div>
      {a.legs.length ? (
        <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {a.legs.map((l, i) => (
            <Leg key={i} l={l} t={t} />
          ))}
        </ul>
      ) : null}
    </article>
  );
}

export default function AccaDayPanel({
  day,
  stake,
  variant,
  onClose,
}: {
  day: AccaDayView | null;
  stake: number;
  variant: "drawer" | "sheet";
  onClose: () => void;
}) {
  const t = TOKENS;
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useOverlay(day !== null, panelRef, closeRef, onClose);

  if (!day) return null;

  const h = dayHeader(day, stake);
  const tone = netTone(h.net);
  const sheet = variant === "sheet";
  const { scrim, shadow } = overlayTints(t);
  const panel: CSSProperties = sheet
    ? {
        position: "fixed", left: 0, right: 0, bottom: 0, maxHeight: "90vh", borderRadius: "24px 24px 0 0",
        padding: "10px 20px max(28px, calc(16px + env(safe-area-inset-bottom)))", boxShadow: `0 -12px 40px ${shadow(14)}`,
      }
    : { position: "fixed", top: 0, right: 0, bottom: 0, width: 480, maxWidth: "100vw", padding: 24, boxShadow: `-12px 0 40px ${shadow(14)}` };

  return (
    <div style={{ "--mp-results-ring": t.text, position: "fixed", inset: 0, zIndex: 1200 } as CSSProperties}>
      <style>{RING_CSS}</style>
      <div aria-hidden="true" onClick={onClose} style={{ position: "absolute", inset: 0, background: scrim }} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={TITLE_ID}
        style={{
          ...panel, boxSizing: "border-box", overflowY: "auto", overscrollBehavior: "contain", background: t.surface, color: t.text,
          display: "flex", flexDirection: "column", gap: 14, fontVariantNumeric: "tabular-nums",
        }}
      >
        {sheet ? <span aria-hidden="true" style={{ alignSelf: "center", flex: "none", width: 40, height: 5, borderRadius: 999, background: t.fill }} /> : null}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, flex: "none" }}>
          <div style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 4 }}>
            <h2 id={TITLE_ID} style={{ margin: 0, fontSize: 20, fontWeight: 800, lineHeight: 1.25 }}>{h.title}</h2>
            <p style={{ margin: 0, fontSize: 13, color: t.text2 }}>
              {RESULTS_COPY.dayLine(h.won, h.lost)} ·{" "}
              <strong style={{ fontWeight: 800, color: tone === "up" ? t.greenText : tone === "down" ? t.redText : t.muted }}>{signedUsd(h.net)}</strong>{" "}
              {RESULTS_COPY.atEach(usd(stake))}
            </p>
          </div>
          <CloseButton btnRef={closeRef} onClose={onClose} t={t} />
        </div>
        {day.tickets.map((a, i) => (
          <AccaCard key={`${a.market}-${i}`} a={a} stake={stake} t={t} />
        ))}
      </div>
    </div>
  );
}
