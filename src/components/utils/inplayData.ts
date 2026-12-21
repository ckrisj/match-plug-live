/**
 * The in-play picks on the homepage: the FREE ones the bot posts to the
 * channel, read from the member app. Paid picks are only a yes/no flag there,
 * so nothing locked ever reaches this page.
 */
export const INPLAY_URL = "https://user.matchplug.com/api/inplay/recent/";

/**
 * Telegram channel the whole section funnels into — matches the handle already
 * used in Footer and BetNowSectionServer.
 */
export const TELEGRAM_CHANNEL_URL = "https://t.me/MATCHPLUG";

export interface InplayScore {
  home: number;
  away: number;
  /** API status code: 1H, HT, 2H... */
  status: string;
  minute: number | null;
  /** True only while the bot is still updating it. */
  live: boolean;
}

export interface InplayPick {
  id: number;
  kickoffMs: number | null;
  league: string;
  country: string | null;
  home: string;
  away: string;
  homeLogo: string | null;
  awayLogo: string | null;
  pick: string;
  odds: number | null;
  postedAt: string | null;
  postedMinute: number | null;
  postedScore: string | null;
  result: "won" | "lost" | "void" | null;
  goalMinute: number | null;
  score: InplayScore | null;
  paidPick: boolean;
}

/** The picks in an API answer, or null when it is not one. */
export function inplayPicksOf(body: unknown): InplayPick[] | null {
  const picks = (body as { picks?: unknown } | null)?.picks;
  if (!Array.isArray(picks)) return null;

  return picks.filter(
    (p): p is InplayPick =>
      !!p &&
      typeof p.id === "number" &&
      typeof p.home === "string" &&
      typeof p.away === "string" &&
      typeof p.pick === "string",
  );
}
