// The acca record, exactly as the member dashboard's Results page works it out (matchp: src/utils/accaRecordView.ts).
// Keep the two in step: both sites read the same public API and must show the same numbers. The API's record is for a
// $5,000 bankroll with a flat $250 on every acca; other choices scale it. Pure: no React, no fetch. Dates are UTC.
export type AccaLegView = { home: string | null; away: string | null; pick: string | null; odds: number | null; result: "won" | "lost" | "void" };
export type AccaTicketView = { market: string; tier: "VIP" | "Elite" | "Free"; won: boolean; odds: number; units: number; legs: AccaLegView[] };
export type AccaDayView = { date: string; won: number; lost: number; units: number; tickets: AccaTicketView[] };
export type AccaRecordBody = {
  day: string;
  range: "all" | "30d";
  from: string;
  to: string;
  record: { bets: number; won: number; units: number; bankroll: { start: number; stake: number; end: number } };
  balances: { date: string; balance: number }[];
  days: AccaDayView[];
};

/** The member page's defaults: the email's example. */
export const ACCA_VIEW_DEFAULT = { start: 5000, pct: 5 } as const;

/** The trailing slash matters: the app redirects without it, which breaks a cross-site request. */
export const ACCA_RECORD_URL = `${process.env.NEXT_PUBLIC_BLOG_ADMIN_API_URL || "https://user.matchplug.com"}/api/accas/record/`;

/** A response that has what the page draws; anything else is treated as a failed load. */
export function isAccaRecordBody(v: any): v is AccaRecordBody {
  return (
    !!v &&
    typeof v.from === "string" &&
    typeof v.to === "string" &&
    Array.isArray(v.days) &&
    Array.isArray(v.balances) &&
    typeof v.record?.bankroll?.start === "number" &&
    typeof v.record?.bankroll?.stake === "number" &&
    v.record.bankroll.stake > 0
  );
}

// ---- the calendar's weeks (Monday first), with only the last few shown until the member asks for more.

export const CALENDAR_WEEKS = 5;

/** The record's days as Monday-first weeks; null cells are the blanks before the first day. */
export function calendarWeeks<T extends { date: string }>(days: T[]): (T | null)[][] {
  if (!days.length) return [];
  const lead = (new Date(`${days[0].date}T00:00:00Z`).getUTCDay() + 6) % 7;
  const cells: (T | null)[] = [...Array.from({ length: lead }, () => null), ...days];
  const weeks: (T | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

/** How many of the earliest weeks to hide: none when expanded, when short enough, or when the chosen day is in them. */
export function hiddenWeeks<T extends { date: string }>(weeks: (T | null)[][], selected: string, expanded: boolean): number {
  if (expanded || weeks.length <= CALENDAR_WEEKS) return 0;
  const hide = weeks.length - CALENDAR_WEEKS;
  const selectedWeek = weeks.findIndex((w) => w.some((c) => c?.date === selected));
  return selectedWeek >= 0 && selectedWeek < hide ? 0 : hide;
}

// ---- the redesigned Results page: period, recent days, day and calendar maths, and its copy (all UTC dates).

export type Period = "7" | "30" | "all";
export const PERIODS: { key: Period; label: string }[] = [
  { key: "7", label: "7 days" },
  { key: "30", label: "30 days" },
  { key: "all", label: "All time" },
];
export const PERIOD_DEFAULT: Period = "30";
export const START_OPTIONS = [1000, 5000, 10000] as const;
export const PCT_OPTIONS = [1, 2, 5] as const;

/** The whole-dollar stake for a starting bankroll and a percentage (unknown values fall back to $5,000 and 5%). */
export function stakeFor(start: number, pct: number): number {
  const s = (START_OPTIONS as readonly number[]).includes(start) ? start : 5000;
  const p = (PCT_OPTIONS as readonly number[]).includes(pct) ? pct : 5;
  return Math.round((s * p) / 100);
}

export type PeriodView = {
  since: string;
  start: number;
  stake: number;
  pct: number;
  end: number;
  change: number;
  balances: { date: string; balance: number }[];
  net: Record<string, number>;
};

const DAY_MS = 86_400_000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function utc(date: string): Date {
  return new Date(`${date}T00:00:00Z`);
}
function shortDate(date: string): string {
  const d = utc(date);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

/**
 * The record over a window ending on the record's last day, restarted at the chosen bankroll and scaled to the chosen
 * stake: each day's balance moves by the email's own change that day × stake / the email's stake, never below zero.
 */
export function periodRecord(body: AccaRecordBody, period: Period, start: number, pct: number): PeriodView {
  const bank = (START_OPTIONS as readonly number[]).includes(start) ? start : 5000;
  const p = (PCT_OPTIONS as readonly number[]).includes(pct) ? pct : 5;
  const stake = stakeFor(bank, p);
  const base = body.record.bankroll;
  const k = stake / base.stake;
  let cutoff = body.from;
  if (period !== "all") {
    const c = new Date(utc(body.to).getTime() - (Number(period) - 1) * DAY_MS).toISOString().slice(0, 10);
    if (c > cutoff) cutoff = c;
  }
  // Each balance comes straight from the email's balance (no step-by-step rounding that could drift), and a bankroll
  // that reaches zero stays at zero.
  let emailAtCutoff = base.start;
  for (const b of body.balances) if (b.date < cutoff) emailAtCutoff = b.balance;
  const balances: { date: string; balance: number }[] = [];
  const net: Record<string, number> = {};
  let prev = bank;
  for (const b of body.balances) {
    if (b.date < cutoff) continue;
    const next = prev === 0 ? 0 : Math.max(0, Math.round(bank + (b.balance - emailAtCutoff) * k));
    balances.push({ date: b.date, balance: next });
    net[b.date] = next - prev;
    prev = next;
  }
  return { since: balances.length ? balances[0].date : cutoff, start: bank, stake, pct: p, end: prev, change: prev - bank, balances, net };
}

export const dayAmount = (t: AccaTicketView, stake: number): number => Math.round(t.units * stake);
/**
 * A day's total, as the daily acca email works it out: the unrounded amounts summed, then rounded once (half a dollar
 * away from zero, like the email's usd()). The per-acca amounts on the cards (dayAmount) are rounded each.
 */
export const dayNet = (d: AccaDayView, stake: number): number => {
  const sum = d.tickets.reduce((s, t) => s + t.units * stake, 0);
  const r = Math.round(Math.abs(sum));
  return sum < 0 && r !== 0 ? -r : r;
};

/** One colour rule for a day's net everywhere (recent days, day panel, calendar): even days are neutral. */
export const netTone = (net: number): "up" | "down" | "even" => (net > 0 ? "up" : net < 0 ? "down" : "even");

/** How many days the Results page's "Recent days" list shows (owner 2026-12-07: a week, was 5). */
export const RECENT_DAYS = 7;

/** The last n days with at least one acca, newest first. */
export function recentDays(body: AccaRecordBody, stake: number, n = RECENT_DAYS): { date: string; net: number; label: string }[] {
  const out: { date: string; net: number; label: string }[] = [];
  for (let i = body.days.length - 1; i >= 0 && out.length < n; i--) {
    const d = body.days[i];
    if (!d.tickets.length) continue;
    const lead = d.date === body.day ? "Yesterday" : WEEKDAYS[utc(d.date).getUTCDay()].slice(0, 3);
    out.push({ date: d.date, net: dayNet(d, stake), label: `${lead} · ${shortDate(d.date)}` });
  }
  return out;
}

export function dayHeader(d: AccaDayView, stake: number): { title: string; won: number; lost: number; net: number } {
  const t = utc(d.date);
  return {
    title: `${WEEKDAYS[t.getUTCDay()]} ${t.getUTCDate()} ${MONTHS_LONG[t.getUTCMonth()]}`,
    won: d.tickets.filter((x) => x.won).length,
    lost: d.tickets.filter((x) => !x.won).length,
    net: dayNet(d, stake),
  };
}

/** Days with accas that finished up or down at this stake. */
export function calendarSummary(body: AccaRecordBody, stake: number): { up: number; down: number } {
  let up = 0;
  let down = 0;
  for (const d of body.days) {
    if (!d.tickets.length) continue;
    const n = dayNet(d, stake);
    if (n > 0) up++;
    else if (n < 0) down++;
  }
  return { up, down };
}

export const hasAccas = (body: AccaRecordBody, date: string): boolean => body.days.some((d) => d.date === date && d.tickets.length > 0);

export const RESULTS_COPY = {
  title: "Results",
  sub: "Our accas, our strongest market",
  headline: (start: string, since: string) => `${start} since ${since} would now be`,
  perAcca: (stake: string, pct: number) => `${stake} per acca · ${pct}%`,
  startWith: "Start with",
  onEach: "On each acca",
  recent: "Recent days",
  seeEvery: "See every day",
  noRecent: "No settled accas yet.",
  tapHint: "Tap to see its accas",
  clickHint: "Click to see its accas",
  noAccas: "no accas",
  thatDay: (s: string) => `${s} that day`,
  everyDay: "Every day",
  everySub: (up: number, down: number) => `${up} days up · ${down} down · accas won that day`,
  dayUp: "Day up",
  dayDown: "Day down",
  today: "Today",
  showEarlier: (n: number) => `Show ${n} earlier ${n === 1 ? "week" : "weeks"}`,
  showLast: `Show last ${CALENDAR_WEEKS} weeks`,
  legs: (n: number, odds: string) => `${n} legs · total odds ${odds}`,
  dayLine: (w: number, l: number) => `${w} won · ${l} lost`,
  atEach: (s: string) => `at ${s} each`,
  banner: "Get every acca before kick-off",
  close: "Close",
};

/** Settled accas over the last n days of the record. */
export function wonLost(body: AccaRecordBody, n: number): { won: number; lost: number } {
  return body.days.slice(-n).reduce((s, d) => ({ won: s.won + d.won, lost: s.lost + d.lost }), { won: 0, lost: 0 });
}
