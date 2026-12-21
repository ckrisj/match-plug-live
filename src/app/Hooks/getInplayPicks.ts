import { cache } from "react";

import {
  INPLAY_URL,
  type InplayPick,
  inplayPicksOf,
} from "@/components/utils/inplayData";

/** The latest free in-play picks. Empty when they cannot be read, so no card is shown rather than a made-up one. */
export const getInplayPicks = cache(async (): Promise<InplayPick[]> => {
  try {
    const response = await fetch(INPLAY_URL, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      console.error(`In-play picks responded ${response.status}`);

      return [];
    }

    return inplayPicksOf(await response.json()) ?? [];
  } catch (error) {
    console.error("In-play picks request failed:", error);

    return [];
  }
});
