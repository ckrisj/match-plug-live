import { Plus_Jakarta_Sans } from "next/font/google";

import { getAccaRecord } from "@/app/Hooks/getAccaRecord";
import AccaRecordView from "@/components/results/AccaRecordView";
import { TOKENS } from "@/components/results/tokens";

/** The dashboard's font, so the block looks the same here. */
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

/**
 * The member dashboard's Results page: the acca record, losses included.
 * Renders nothing when the record cannot be read — never dummy numbers.
 * No z-index here: the day panel and calendar must open above the site header.
 */
const ResultsSection = async () => {
  const record = await getAccaRecord();

  if (!record) {
    return null;
  }

  return (
    <section
      id="results"
      className={`scroll-mt-20 px-4 py-12 sm:py-16 ${jakarta.className}`}
      style={{ background: TOKENS.page, fontVariantNumeric: "tabular-nums" }}
    >
      <AccaRecordView initial={record} />
    </section>
  );
};

export default ResultsSection;
