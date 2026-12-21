/** The API grades a pick WON, LOST or CANCELLED; null until it is graded. */
const OUTCOMES: Record<string, { label: string; className: string }> = {
  WON: { label: "Won", className: "bg-green-100 text-green-800" },
  LOST: { label: "Lost", className: "bg-red-100 text-red-800" },
  CANCELLED: { label: "Void", className: "bg-gray-200 text-gray-700" },
};

export default function OutcomeBadge({ outcome }: { outcome: string | null }) {
  const graded = OUTCOMES[outcome?.trim().toUpperCase() ?? ""];

  if (!graded) {
    return <span className="text-xs text-gray-500 sm:text-sm">Pending</span>;
  }

  return (
    <span
      className={`inline-block text-nowrap px-2 sm:px-3 py-1 rounded-full text-xs sm:text-sm font-semibold ${graded.className}`}
    >
      {graded.label}
    </span>
  );
}
