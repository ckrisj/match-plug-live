import React from "react";

import { getAccaRecord } from "@/app/Hooks/getAccaRecord";
import { wonLost } from "@/components/results/accaRecord";

/**
 * One line of proof under the hero, linking down to the full results. Counts
 * the same accas over the same 30 days the results block opens on.
 */
const ResultsStrip = async () => {
  const record = await getAccaRecord();

  if (!record) {
    return null;
  }

  const { won, lost } = wonLost(record, 30);

  if (won + lost === 0) {
    return null;
  }

  return (
    <div className="border-b border-white/10 bg-[#0C1636] px-4 py-3 text-center text-sm text-white sm:text-base">
      <a href="#results" className="group inline-flex flex-wrap items-center justify-center gap-x-1.5">
        <span className="font-bold">Accas, last 30 days:</span>
        <span>
          <span className="font-bold text-[#03DD3C]">{won} won</span>
          {" · "}
          <span className="font-bold text-[#FF6B76]">{lost} lost</span>
        </span>
        <span className="font-semibold text-[#03DD3C] underline-offset-4 group-hover:underline">
          → See results
        </span>
      </a>
    </div>
  );
};

export default ResultsStrip;
