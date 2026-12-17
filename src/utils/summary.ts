import { type CountMode, type CountStatus } from "../api/graphql/schema";
import type {
  CohortSummaryResult,
  DemographyValue,
} from "../api/graphql/queries/cohortSummary";
import { enumToLabel } from "./text";

const SLOTS = ["sex", "race", "ethnicity"] as const;
export type DemographicSlot = (typeof SLOTS)[number];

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
  studies: number | null;
  demographics: Record<DemographicSlot, CategoryCount[]>;
}

export interface StatusText {
  mark: string;
  message: string;
  short: string;
  tone: "warning" | "neutral";
}

// the footnote under the counts in both panels
export const COUNTS_PRIVACY_NOTE =
  "Counts are estimates based on synthetic data and are adjusted to protect privacy, so categories may not add up to the total.";

// How each unreported count is shown, per the middleware's rendering rules.
const STATUS_TEXT: Record<Exclude<CountStatus, "REPORTED">, StatusText> = {
  BELOW_MIN_COUNT: {
    mark: "*",
    short: "Low count",
    tone: "warning",
    message: "Below reporting threshold (possibly zero)",
  },
  WITHHELD: {
    mark: "—",
    short: "Withheld",
    tone: "neutral",
    message: "Count withheld to protect confidentiality",
  },
  LISTED: {
    mark: "†",
    short: "Not reported",
    tone: "neutral",
    message: "Included; count not reported",
  },
};

const UNKNOWN_STATUS: StatusText = {
  mark: "?",
  short: "Not available",
  tone: "neutral",
  message: "Not available",
};

// returns the mark and message for an unreported count
export const statusText = (status: CountStatus | null): StatusText =>
  status && status !== "REPORTED" ? STATUS_TEXT[status] : UNKNOWN_STATUS;

// "~1,234" for an obfuscated count, "1,234" for an exact one.
export const formatCount = (count: number, approximate: boolean): string =>
  `${approximate ? "~" : ""}${count.toLocaleString()}`;

// Whole-number percentage; 0 for an empty or unknown total rather than NaN.
export const percentOf = (count: number, total: number | null): number =>
  total && total > 0 ? Math.round((count / total) * 100) : 0;

// "51%"; "<1%" when a nonzero count rounds to 0.
export const formatPercent = (count: number, total: number | null): string => {
  const percent = percentOf(count, total);
  return percent === 0 && count > 0 && total ? "<1%" : `${percent}%`;
};

// returns true when count_mode is "OBFUSCATED"
export const isApproximate = (mode: CountMode | null): boolean =>
  mode === "OBFUSCATED";

// returns the node's participant_count when its status is "REPORTED"
export const reportedCount = (node: {
  count_status: CountStatus | null;
  participant_count: number | null;
}): number | null =>
  node.count_status === "REPORTED" ? node.participant_count : null;

/** Listed studies plus any the response says were suppressed. */
const studyCount = (summary: CohortSummaryResult): number | null =>
  summary.count_status === "LISTED"
    ? null
    : summary.studies.length + (summary.suppressed_study_count ?? 0);

const codeLabel = (code: string) =>
  /^OMOP:\d+$/i.test(code) ? `Unmapped (${code})` : enumToLabel(code);

// returns a readable text for a
const valueLabel = (v: DemographyValue): string => {
  const codes = v.sex ? [v.sex] : v.ethnicity ? [v.ethnicity] : (v.race ?? []);
  return codes.map(codeLabel).join(", ") || v.id;
};

/**
 * One row per returned value, reported counts largest first, then unreported
 * rows in response order. Each count is the value's own released figure.
 */
const breakdown = (
  summary: CohortSummaryResult,
  slot: DemographicSlot,
): CategoryCount[] => {
  const group = summary.summary.demographics?.find(
    (d) => d.summarized_slot === slot,
  );
  if (!group?.values?.length) return [];

  const rows = group.values.map((v): CategoryCount => ({
    label: valueLabel(v),
    count: reportedCount(v),
    status: v.count_status,
    approximate: isApproximate(v.count_mode),
  }));

  const reported = rows
    .filter((r) => r.count !== null)
    .sort((a, b) => (b.count as number) - (a.count as number));
  const unreported = rows.filter((r) => r.count === null);
  return [...reported, ...unreported];
};

/** Totals for display. Uses released counts as-is; nothing is summed or subtracted. */
export const cohortTotals = (summary: CohortSummaryResult): CohortTotals => ({
  participants: reportedCount(summary),
  status: summary.count_status,
  approximate: isApproximate(summary.count_mode),
  studies: studyCount(summary),
  demographics: Object.fromEntries(
    SLOTS.map((slot) => [slot, breakdown(summary, slot)]),
  ) as Record<DemographicSlot, CategoryCount[]>,
});
