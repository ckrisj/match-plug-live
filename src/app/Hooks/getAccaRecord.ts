import { cache } from "react";

import {
  ACCA_RECORD_URL,
  type AccaRecordBody,
  isAccaRecordBody,
} from "@/components/results/accaRecord";

/**
 * The public acca record the member dashboard's Results page shows. Settled
 * accas only: the API never returns a pending or upcoming pick. Null when it
 * cannot be read, so the results blocks are hidden rather than made up.
 */
export const getAccaRecord = cache(
  async (): Promise<AccaRecordBody | null> => {
    try {
      const response = await fetch(ACCA_RECORD_URL, {
        next: { revalidate: 60 },
        signal: AbortSignal.timeout(8000),
      });

      if (!response.ok) {
        console.error(`Acca record responded ${response.status}`);

        return null;
      }

      const body = await response.json();

      return isAccaRecordBody(body) ? body : null;
    } catch (error) {
      console.error("Acca record request failed:", error);

      return null;
    }
  },
);
