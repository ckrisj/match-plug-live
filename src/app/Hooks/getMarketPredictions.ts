import { DateTime } from "luxon";

import { MatchPrediction } from "@/components/sections/FootballPredictionDetailsTable";

/**
 * Picks are published each morning. A page rendered during a publishing gap
 * used to show an empty table, which is a thin page to a crawler — and with 23
 * market pages that was the whole commercial surface of the site. Instead of
 * rendering nothing we walk back to the most recent day that does have picks
 * and tell the reader which day they are looking at.
 */
const LOOKBACK_DAYS = 10;

/** How far ahead to look for the next day that already has picks. */
const LOOKAHEAD_DAYS = 5;

/**
 * Seconds before a cached predictions response is refetched. Short enough that
 * a morning publish and later team-news edits land quickly, long enough that
 * crawling all 23 market pages does not trigger a fresh upstream call for each.
 */
const REVALIDATE_SECONDS = 300;

/**
 * Days before yesterday are settled: their picks and Won/Lost outcomes no
 * longer change, so a response covering only those days is kept for a day.
 * Every cached response is rewritten when it expires, and on Vercel each
 * rewrite is billed, so refreshing settled days every five minutes was most of
 * the site's Runtime Cache writes.
 */
const SETTLED_REVALIDATE_SECONDS = 86400;

const revalidateFor = (lastDate: string) => {
  const yesterday = DateTime.now().minus({ days: 1 }).toISODate() ?? "";

  return lastDate < yesterday ? SETTLED_REVALIDATE_SECONDS : REVALIDATE_SECONDS;
};

export interface MarketPredictions {
  /** Rows to render. Empty only if no day in the window had any. */
  predictions: MatchPrediction[];
  /** ISO date the returned rows were actually published for. */
  servedDate: string;
  /** ISO date the visitor asked for. */
  requestedDate: string;
  /** True when `servedDate` is an earlier day than the one requested. */
  isFallback: boolean;
  /** Next day after the requested one that already has picks, if any. */
  nextDate: string | null;
}

type DatedPrediction = MatchPrediction & { date?: string };

/**
 * Fetched with `fetch` rather than axios so Next can cache the response.
 * The market key can contain spaces ("Mix Chance"), hence URLSearchParams.
 * One day is asked for with `date`, a window with `from` and `to`; every row
 * carries the day it was published for.
 */
async function fetchPredictions(
  market: string,
  from: string,
  to: string = from,
): Promise<DatedPrediction[]> {
  const base = process.env.NEXT_PUBLIC_BLOG_ADMIN_API_URL;

  if (!base) {
    console.error("NEXT_PUBLIC_BLOG_ADMIN_API_URL is not set");
    return [];
  }

  // Trailing slash: user.matchplug.com 308-redirects the bare path, which cost
  // a second function call on every refresh.
  const url = new URL(`${base}/api/predictions/`);

  if (from === to) {
    url.searchParams.set("date", from);
  } else {
    url.searchParams.set("from", from);
    url.searchParams.set("to", to);
  }

  url.searchParams.set("market", market);

  const span = from === to ? from : `${from}..${to}`;

  try {
    const response = await fetch(url, {
      headers: {
        "MATCHPLUG-API-KEY": process.env.NEXT_PUBLIC_BLOG_ADMIN_API_KEY ?? "",
      },
      next: { revalidate: revalidateFor(to) },
    });

    if (!response.ok) {
      console.error(
        `Predictions responded ${response.status} for "${market}" on ${span}`,
      );
      return [];
    }

    const body = await response.json();

    return Array.isArray(body) ? (body as DatedPrediction[]) : [];
  } catch (error) {
    console.error(
      `Predictions request failed for "${market}" on ${span}:`,
      error,
    );
    return [];
  }
}

const shiftDays = (date: string, days: number) =>
  DateTime.fromISO(date).plus({ days }).toISODate() ?? date;

export interface MarketPredictionsOptions {
  /**
   * "past" walks back to the most recent published day when the requested day
   * is empty. "none" leaves it empty — used for forward-looking views such as
   * the homepage's Tomorrow tab, where showing an earlier day's picks under a
   * future label would be wrong.
   */
  fallback?: "past" | "none";
}

/**
 * Resolves the rows to show for a market on a given day, falling back to the
 * most recent published day when that day is empty.
 */
export async function getMarketPredictions(
  market: string,
  requestedDate: string,
  { fallback = "past" }: MarketPredictionsOptions = {},
): Promise<MarketPredictions> {
  const onTheDay = await fetchPredictions(market, requestedDate);

  if (onTheDay.length) {
    return {
      predictions: onTheDay,
      servedDate: requestedDate,
      requestedDate,
      isFallback: false,
      nextDate: null,
    };
  }

  // Nothing for the requested day. Read the surrounding days in one request
  // rather than one per day: each request is its own cache entry, and sixteen
  // of them per empty market page were rewritten every five minutes. A
  // forward-looking view skips the backward window entirely.
  const earlier =
    fallback === "none"
      ? []
      : Array.from({ length: LOOKBACK_DAYS }, (_, index) =>
          shiftDays(requestedDate, -(index + 1)),
        );
  const later = Array.from({ length: LOOKAHEAD_DAYS }, (_, index) =>
    shiftDays(requestedDate, index + 1),
  );

  const windowStart = earlier.length
    ? earlier[earlier.length - 1]
    : later[0];
  const windowEnd = later[later.length - 1];

  const rows = await fetchPredictions(market, windowStart, windowEnd);

  const byDay = new Map<string, MatchPrediction[]>();

  for (const row of rows) {
    // The API returns a plain date, but slice in case it ever sends a timestamp.
    const day = String(row.date ?? "").slice(0, 10);

    if (day && day !== requestedDate) {
      byDay.set(day, [...(byDay.get(day) ?? []), row]);
    }
  }

  const earlierResults = earlier.map((date) => byDay.get(date) ?? []);
  const laterResults = later.map((date) => byDay.get(date) ?? []);

  // Both windows are ordered nearest-first, so the first hit is the closest day.
  const mostRecent = earlierResults.findIndex((rows) => rows.length);
  const upcoming = laterResults.findIndex((rows) => rows.length);

  return {
    predictions: mostRecent === -1 ? [] : earlierResults[mostRecent],
    servedDate: mostRecent === -1 ? requestedDate : earlier[mostRecent],
    requestedDate,
    isFallback: mostRecent !== -1,
    nextDate: upcoming === -1 ? null : later[upcoming],
  };
}
