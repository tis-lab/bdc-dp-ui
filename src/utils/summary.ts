import type {
  CountMode,
  CountStatus,
  DemographySummary,
  SummaryResponse,
} from "../api/graphql/queries/cohortSummary";
import { enumToLabel } from "./text";

export type DemographicSlot = "sex" | "race" | "ethnicity";

const SLOTS: DemographicSlot[] = ["sex", "race", "ethnicity"];

export interface CategoryCount {
  label: string;
  count: number | null;
  status: CountStatus | null;
  approximate: boolean;
}

export interface CohortTotals {
  participants: number | null;
  status: CountStatus | null;
  approximate: boolean;
  studies: number;
  suppressedStudies: number;
  demographics: Record<DemographicSlot, CategoryCount[]>;
}

/**
 * Footnote wherever these totals are shown. Name kept for existing imports;
 * the counts are no longer summed.
 */
export const SUMMED_TOTALS_NOTE =
  "Counts are estimates based on synthetic data and are adjusted to protect privacy, so categories may not add up to the total.";

/** Whole-number percentage; 0 for an empty or unknown total rather than NaN. */
export const percentOf = (count: number, total: number | null): number =>
  total && total > 0 ? Math.round((count / total) * 100) : 0;

/** Text for a count that isn't REPORTED, per the middleware's rendering rules. */
export const statusMessage = (status: CountStatus | null): string => {
  switch (status) {
    case "WITHHELD":
      return "Count withheld to protect confidentiality.";
    case "BELOW_MIN_COUNT":
      return "Below reporting threshold (possibly zero).";
    case "LISTED":
      return "Included; count not reported.";
    default:
      return "Not available.";
  }
};

const isApproximate = (mode: CountMode | null): boolean =>
  mode === "OBFUSCATED";

/** The node's own count, only when it is REPORTED. Never derived or summed. */
const reportedCount = (node: {
  count_status: CountStatus | null;
  participant_count: number | null;
}): number | null =>
  node.count_status === "REPORTED" ? node.participant_count : null;

const valueLabel = (v: DemographySummary): string => {
  const codes = v.sex ? [v.sex] : v.ethnicity ? [v.ethnicity] : (v.race ?? []);
  return codes.map(enumToLabel).join(", ") || v.id;
};

/**
 * One row per returned value, reported counts largest first, then unreported
 * rows in response order. Each count is the value's own released figure.
 */
const breakdown = (
  summary: SummaryResponse,
  slot: DemographicSlot,
): CategoryCount[] => {
  const group = summary.summary.demographics?.find(
    (d) => d.summarized_slot === slot,
  );
  if (!group?.values?.length) return [];

  const rows = group.values.map(
    (v): CategoryCount => ({
      label: valueLabel(v),
      count: reportedCount(v),
      status: v.count_status,
      approximate: isApproximate(v.count_mode),
    }),
  );

  const reported = rows
    .filter((r) => r.count !== null)
    .sort((a, b) => (b.count as number) - (a.count as number));
  const unreported = rows.filter((r) => r.count === null);
  return [...reported, ...unreported];
};

/** Totals for display. Uses released counts as-is; nothing is summed or subtracted. */
export const cohortTotals = (summary: SummaryResponse): CohortTotals => ({
  participants: reportedCount(summary),
  status: summary.count_status,
  approximate: isApproximate(summary.count_mode),
  studies: summary.studies.length,
  suppressedStudies: summary.suppressed_study_count ?? 0,
  demographics: Object.fromEntries(
    SLOTS.map((slot) => [slot, breakdown(summary, slot)]),
  ) as Record<DemographicSlot, CategoryCount[]>,
});
