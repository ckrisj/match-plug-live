"use client";
// The member dashboard's Results page (matchp: src/views/memberResults/AccaRecordView.tsx), light theme, for visitors:
// the same acca record from the same API, laid out the same way. Copy lives in RESULTS_COPY.
import { CSSProperties, ReactNode, useEffect, useMemo, useState } from "react";
import { useMediaQuery } from "./useMediaQuery";
import { TOKENS, type Tokens } from "./tokens";
import {
  ACCA_RECORD_URL,
  ACCA_VIEW_DEFAULT,
  PCT_OPTIONS,
  PERIODS,
  PERIOD_DEFAULT,
  RESULTS_COPY,
  START_OPTIONS,
  dayNet,
  hasAccas,
  isAccaRecordBody,
  netTone,
  periodRecord,
  recentDays,
  type AccaRecordBody,
  type Period,
} from "./accaRecord";
import RecordCard from "./RecordCard";
import AccaDayPanel, { RING_CLASS, RING_CSS, mix, overlayTints } from "./AccaDayPanel";
import EveryDayDialog from "./EveryDayDialog";
import { signedUsd } from "./AccaRecordChart";

const ELITE_URL = "https://user.matchplug.com/subscriptions/?plan=elite";
const PHONE_MAX_WIDTH = 520;

/** The server's copy, replaced by a fresh one once the page is open: a cached page can be older than the dashboard. */
function useAccaRecord(initial: AccaRecordBody): AccaRecordBody {
  const [body, setBody] = useState(initial);
  useEffect(() => {
    const stop = new AbortController();
    fetch(ACCA_RECORD_URL, { signal: stop.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (isAccaRecordBody(data)) setBody(data);
      })
      .catch(() => {}); // the server's copy stays
    return () => stop.abort();
  }, []);
  return body;
}

/** 7 days / 30 days / All time: a segmented control (full width on a phone). */
function PeriodControl({ value, onPick, t, desktop }: { value: Period; onPick: (p: Period) => void; t: Tokens; desktop: boolean }) {
  const { shadow } = overlayTints(t);
  return (
    <div
      role="group"
      aria-label="Period"
      style={{ display: "flex", gap: 2, padding: 3, borderRadius: 10, background: t.fill, flex: desktop ? "0 1 320px" : "1 1 100%", minWidth: 0 }}
    >
      {PERIODS.map((p) => {
        const on = p.key === value;
        return (
          <button
            key={p.key}
            type="button"
            className={RING_CLASS}
            aria-pressed={on}
            onClick={() => onPick(p.key)}
            style={{
              flex: 1, minHeight: 36, borderRadius: 8, border: "none", fontFamily: "inherit", fontSize: 13, fontWeight: 700, cursor: "pointer",
              background: on ? t.surface : "transparent", color: on ? t.text : t.muted, boxShadow: on ? `0 1px 3px ${shadow(14)}` : "none",
            }}
          >
            {p.label}
          </button>
        );
      })}
    </div>
  );
}

/** The last five days with accas, newest first; each row opens its day. "See every day" opens the calendar. */
function RecentDays({
  body,
  stake,
  onPick,
  onSeeEvery,
  t,
}: {
  body: AccaRecordBody;
  stake: number;
  onPick: (date: string) => void;
  onSeeEvery: () => void;
  t: Tokens;
}) {
  const rows = useMemo(() => recentDays(body, stake), [body, stake]);
  return (
    <div style={{ display: "flex", flexDirection: "column", paddingTop: 10 }}>
      <style>{`.mp-results-recent:hover{background:${mix(t.text, 3)}}`}</style>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, paddingBottom: 6 }}>
        <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: t.text }}>{RESULTS_COPY.recent}</h3>
        <button
          type="button"
          className={RING_CLASS}
          onClick={() => onSeeEvery()}
          style={{ minHeight: 32, padding: "0 4px", border: "none", background: "transparent", color: t.greenText, fontFamily: "inherit", fontSize: 13, fontWeight: 700, cursor: "pointer" }}
        >
          {RESULTS_COPY.seeEvery}
        </button>
      </div>
      {rows.length === 0 ? (
        <p style={{ margin: 0, padding: "12px 0", fontSize: 14, color: t.muted }}>{RESULTS_COPY.noRecent}</p>
      ) : (
        rows.map((r) => {
          const tone = netTone(r.net);
          return (
            <button
              key={r.date}
              type="button"
              className={`${RING_CLASS} mp-results-recent`}
              onClick={() => onPick(r.date)}
              aria-label={`${r.label}: ${signedUsd(r.net)}`}
              style={{
                display: "grid", gridTemplateColumns: "8px minmax(0, 1fr) auto 14px", alignItems: "center", gap: 12, minHeight: 48, padding: "0 4px",
                border: "none", borderTop: `1px solid ${mix(t.text, 8)}`, background: "transparent", color: t.text, fontFamily: "inherit",
                textAlign: "left", cursor: "pointer",
              }}
            >
              <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 4, background: tone === "up" ? t.green : tone === "down" ? t.red : t.muted }} />
              <span style={{ fontSize: 14, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{r.label}</span>
              <span style={{ minWidth: 64, textAlign: "right", fontSize: 14, fontWeight: 800, color: tone === "up" ? t.greenText : tone === "down" ? t.redText : t.muted, fontVariantNumeric: "tabular-nums" }}>
                {signedUsd(r.net)}
              </span>
              <span aria-hidden="true" style={{ fontSize: 16, color: t.muted }}>
                ›
              </span>
            </button>
          );
        })
      )}
    </div>
  );
}

/** The dashboard's Elite banner, as someone without a plan sees it. */
function EliteBanner({ t, desktop }: { t: Tokens; desktop: boolean }) {
  return (
    <section
      aria-label={RESULTS_COPY.banner}
      style={{
        display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12, borderRadius: 16,
        padding: desktop ? "14px 14px 14px 20px" : 16, background: t.text, color: t.surface,
      }}
    >
      <span style={{ fontSize: 15, fontWeight: 800, flex: "1 1 200px" }}>{RESULTS_COPY.banner}</span>
      <a
        href={ELITE_URL}
        className={RING_CLASS}
        style={{
          display: "inline-flex", alignItems: "center", justifyContent: "center", minHeight: 44, padding: "0 18px", borderRadius: 11,
          background: t.eliteFill, color: t.onGreen, fontSize: 14, fontWeight: 800, textDecoration: "none", textAlign: "center",
          flex: desktop ? "none" : "1 1 100%",
        }}
      >
        Get Elite · $99/month
      </a>
    </section>
  );
}

function Body({
  body,
  title,
  desktop,
  t,
}: {
  body: AccaRecordBody;
  title: ReactNode;
  desktop: boolean;
  t: Tokens;
}) {
  const [period, setPeriod] = useState<Period>(PERIOD_DEFAULT);
  const [start, setStart] = useState<number>(ACCA_VIEW_DEFAULT.start);
  const [pct, setPct] = useState<number>(ACCA_VIEW_DEFAULT.pct);
  const [selDay, setSelDay] = useState<string | null>(null);
  const [calOpen, setCalOpen] = useState(false);
  const view = useMemo(() => periodRecord(body, period, start, pct), [body, period, start, pct]);
  const day = selDay ? body.days.find((d) => d.date === selDay) ?? null : null;
  const byDate = useMemo(() => new Map(body.days.map((d) => [d.date, d])), [body]);
  // A day with accas shows the email's day total (dayNet) on the chart too, the same number as the recent days and panel.
  const dayChange = (date: string) => {
    const d = byDate.get(date);
    return d && d.tickets.length ? dayNet(d, view.stake) : view.net[date] ?? 0;
  };

  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 14 }}>
        {title}
        <PeriodControl value={period} onPick={setPeriod} t={t} desktop={desktop} />
      </div>
      <RecordCard
        view={view}
        startOpts={START_OPTIONS}
        pctOpts={PCT_OPTIONS}
        onStart={setStart}
        onPct={setPct}
        onPickDay={(d) => setSelDay(d)}
        canOpen={(d) => hasAccas(body, d)}
        dayChange={dayChange}
        desktop={desktop}
      >
        <RecentDays body={body} stake={view.stake} onPick={(d) => setSelDay(d)} onSeeEvery={() => setCalOpen(true)} t={t} />
      </RecordCard>
      <EliteBanner t={t} desktop={desktop} />
      <EveryDayDialog
        open={calOpen}
        body={body}
        stake={view.stake}
        selected={selDay}
        onPick={(d) => {
          setCalOpen(false);
          setSelDay(d);
        }}
        onClose={() => setCalOpen(false)}
        phone={!desktop}
      />
      <AccaDayPanel day={day} stake={view.stake} variant={desktop ? "drawer" : "sheet"} onClose={() => setSelDay(null)} />
    </>
  );
}

export default function AccaRecordView({ initial }: { initial: AccaRecordBody }) {
  const t = TOKENS;
  const desktop = useMediaQuery("(min-width:1024px)");
  const body = useAccaRecord(initial);
  const title = (
    <div style={{ display: "flex", flexDirection: "column", gap: 2, flex: "1 1 200px", minWidth: 0 }}>
      <h2 style={{ margin: 0, fontSize: desktop ? 28 : 24, fontWeight: 800, letterSpacing: "-0.02em", lineHeight: 1.2 }}>{RESULTS_COPY.title}</h2>
      <span style={{ fontSize: 14, fontWeight: 600, color: t.text2 }}>{RESULTS_COPY.sub}</span>
    </div>
  );
  return (
    <div
      style={{ "--mp-results-ring": t.text, maxWidth: desktop ? 1040 : PHONE_MAX_WIDTH, margin: "0 auto", color: t.text, display: "flex", flexDirection: "column", gap: desktop ? 20 : 14 } as CSSProperties}
    >
      <style>{RING_CSS}</style>
      <Body body={body} title={title} desktop={desktop} t={t} />
    </div>
  );
}
