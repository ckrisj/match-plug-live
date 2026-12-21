"use client";
// The redesigned Results page's "Every day" calendar (design_handoff_results "Calendar dialog"), opened from "See every
// day". A centred dialog (520 wide, up to 86% tall): "Every day" over "35 days up · 30 down · accas won that day", a
// Monday-first grid of the record's days (won/total; up green, down red at the member's stake), today dashed and
// labelled, the days after it faded, the chosen day ringed; an even day is neutral. Folded to the last CALENDAR_WEEKS weeks until the member asks for more.
// Only a day with accas can be picked: onPick(date) (the page closes this and opens the day panel).
// Escape, the scrim and ✕ close it; focus goes to ✕ on open and back to the opener on close.
// Days are UTC dates (the record's); today is the UTC date now. Colours are theme tokens (light and dark).
import { CSSProperties, useMemo, useRef, useState } from "react";
import { TOKENS, type Tokens } from "./tokens";
import {
  CALENDAR_WEEKS,
  RESULTS_COPY,
  calendarSummary,
  calendarWeeks,
  dayNet,
  hiddenWeeks,
  netTone,
  type AccaDayView,
  type AccaRecordBody,
} from "./accaRecord";
import { CloseButton, RING_CLASS, RING_CSS, mix, overlayTints, useOverlay } from "./AccaDayPanel";
import { shortDate } from "./AccaRecordChart";

const TITLE_ID = "mp-results-every-day-title";
const DAY_MS = 86_400_000;
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
/** At most this many days are added after the record's last day (today and the rest of its week). */
const MAX_TAIL = 14;

type Cell = { date: string; day: AccaDayView | null };

const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const ms = (date: string) => new Date(`${date}T00:00:00Z`).getTime();

/** Every date from the record's first day to the Sunday of the week holding today (or the last day), no gaps. */
function calendarCells(days: AccaDayView[], today: string): Cell[] {
  if (!days.length) return [];
  const byDate = new Map(days.map((d) => [d.date, d]));
  const first = ms(days[0].date);
  const last = ms(days[days.length - 1].date);
  let end = Math.min(Math.max(last, ms(today)), last + MAX_TAIL * DAY_MS);
  end += ((7 - new Date(end).getUTCDay()) % 7) * DAY_MS;
  const out: Cell[] = [];
  for (let m = first; m <= end; m += DAY_MS) {
    const date = iso(m);
    out.push({ date, day: byDate.get(date) ?? null });
  }
  return out;
}

function CalendarCell({
  cell,
  first,
  today,
  stake,
  selected,
  onPick,
  t,
}: {
  cell: Cell;
  first: boolean;
  today: string;
  stake: number;
  selected: boolean;
  onPick: (date: string) => void;
  t: Tokens;
}) {
  const d = cell.day;
  const hasDay = !!d && d.tickets.length > 0;
  const net = hasDay ? dayNet(d, stake) : 0;
  const isToday = cell.date === today;
  const future = cell.date > today;
  const won = hasDay ? d.tickets.filter((x) => x.won).length : 0;
  const total = hasDay ? d.tickets.length : 0;
  const tone = hasDay ? netTone(net) : null;
  const bg = tone === "up" ? mix(t.green, 20) : tone === "down" ? mix(t.red, 18) : t.page;
  const ink = tone === "up" ? t.greenText : tone === "down" ? t.redText : t.muted;
  const label = isToday ? RESULTS_COPY.today : first || cell.date.endsWith("-01") ? shortDate(cell.date) : String(Number(cell.date.slice(8)));
  const border = selected ? `2px solid ${t.text}` : isToday ? `1px dashed ${mix(t.text, 25)}` : "1px solid transparent";
  const aria = hasDay
    ? `${shortDate(cell.date)}: ${RESULTS_COPY.dayLine(won, total - won)}${tone === "up" ? `, ${RESULTS_COPY.dayUp}` : tone === "down" ? `, ${RESULTS_COPY.dayDown}` : ""}`
    : `${shortDate(cell.date)}: ${RESULTS_COPY.noAccas}`;

  return (
    <button
      type="button"
      className={RING_CLASS}
      disabled={!hasDay}
      aria-label={aria}
      aria-pressed={hasDay ? selected : undefined}
      onClick={() => {
        if (hasDay) onPick(cell.date);
      }}
      style={{
        aspectRatio: "1 / 1", minWidth: 0, boxSizing: "border-box", borderRadius: 9, padding: "5px 6px", border, background: bg,
        color: ink, fontFamily: "inherit", display: "flex", flexDirection: "column", justifyContent: "space-between", alignItems: "stretch",
        textAlign: "left", cursor: hasDay ? "pointer" : "default", opacity: future ? 0.55 : 1,
      }}
    >
      <span style={{ fontSize: 11, fontWeight: 700, color: t.text2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{label}</span>
      {hasDay ? <span style={{ alignSelf: "flex-end", fontSize: 13, fontWeight: 800, color: ink }}>{`${won}/${total}`}</span> : null}
    </button>
  );
}

export default function EveryDayDialog({
  open,
  body,
  stake,
  selected,
  onPick,
  onClose,
  phone,
}: {
  open: boolean;
  body: AccaRecordBody;
  stake: number;
  selected: string | null;
  onPick: (date: string) => void;
  onClose: () => void;
  phone: boolean;
}) {
  const t = TOKENS;
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [expanded, setExpanded] = useState(false);
  useOverlay(open, panelRef, closeRef, onClose);

  const today = useMemo(() => new Date(Date.now()).toISOString().slice(0, 10), [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const weeks = useMemo(() => calendarWeeks(calendarCells(body.days, today)), [body.days, today]);
  const summary = useMemo(() => calendarSummary(body, stake), [body, stake]);

  if (!open) return null;

  const hide = hiddenWeeks(weeks, selected ?? "", expanded);
  const shown = weeks.slice(hide);
  const foldable = weeks.length > CALENDAR_WEEKS;
  const { scrim, shadow } = overlayTints(t);
  const panel: CSSProperties = {
    position: "absolute", left: "50%", top: "50%", transform: "translate(-50%, -50%)", width: phone ? "calc(100vw - 24px)" : 520,
    maxWidth: "calc(100vw - 24px)", maxHeight: "86%", boxSizing: "border-box", overflowY: "auto", overscrollBehavior: "contain",
    borderRadius: 20, padding: phone ? 16 : 22, background: t.surface, color: t.text, boxShadow: `0 20px 60px ${shadow(22)}`,
    display: "flex", flexDirection: "column", gap: 12, fontVariantNumeric: "tabular-nums",
  };
  const swatch = (c: string): CSSProperties => ({ width: 10, height: 10, borderRadius: 3, background: c, display: "inline-block" });

  return (
    <div style={{ "--mp-results-ring": t.text, position: "fixed", inset: 0, zIndex: 1200 } as CSSProperties}>
      <style>{RING_CSS}</style>
      <div aria-hidden="true" onClick={onClose} style={{ position: "absolute", inset: 0, background: scrim }} />
      <div ref={panelRef} role="dialog" aria-modal="true" aria-labelledby={TITLE_ID} style={panel}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, flex: "none" }}>
          <div style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 4 }}>
            <h2 id={TITLE_ID} style={{ margin: 0, fontSize: 20, fontWeight: 800, lineHeight: 1.25 }}>{RESULTS_COPY.everyDay}</h2>
            <p style={{ margin: 0, fontSize: 13, color: t.text2 }}>{RESULTS_COPY.everySub(summary.up, summary.down)}</p>
          </div>
          <CloseButton btnRef={closeRef} onClose={onClose} t={t} />
        </div>

        <div aria-hidden="true" style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 5, flex: "none" }}>
          {WEEKDAYS.map((w) => (
            <span key={w} style={{ fontSize: 10, fontWeight: 800, letterSpacing: "0.06em", textTransform: "uppercase", color: t.muted, textAlign: "center" }}>
              {w}
            </span>
          ))}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 5, flex: "none" }}>
          {shown.flatMap((week, wi) =>
            Array.from({ length: 7 }, (_, ci) => {
              const cell = week[ci];
              if (!cell) return <span key={`${wi}-${ci}`} aria-hidden="true" />;
              const firstShown = wi === 0 && week.findIndex(Boolean) === ci;
              return (
                <CalendarCell
                  key={cell.date}
                  cell={cell}
                  first={firstShown}
                  today={today}
                  stake={stake}
                  selected={cell.date === selected}
                  onPick={onPick}
                  t={t}
                />
              );
            }),
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", flex: "none" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 11, color: t.text2 }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <span aria-hidden="true" style={swatch(mix(t.green, 20))} />
              {RESULTS_COPY.dayUp}
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <span aria-hidden="true" style={swatch(mix(t.red, 18))} />
              {RESULTS_COPY.dayDown}
            </span>
          </div>
          {foldable && (hide > 0 || expanded) ? (
            <button
              type="button"
              className={RING_CLASS}
              onClick={() => setExpanded((e) => !e)}
              style={{
                minHeight: 34, padding: "0 12px", borderRadius: 9, border: `1px solid ${t.border}`, background: t.surface, color: t.text,
                fontFamily: "inherit", fontSize: 12, fontWeight: 700, cursor: "pointer",
              }}
            >
              {hide > 0 ? RESULTS_COPY.showEarlier(hide) : RESULTS_COPY.showLast}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
