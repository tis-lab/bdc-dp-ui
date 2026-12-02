import type {
  DemographicSummary,
  SummaryResponse,
  StudyCount,
} from "../api/graphql/queries/cohortSummary";
import { enumToLabel } from "./text";

export type DemographicSlot = DemographicSummary["summarized_slot"];

export interface CategoryCount {
  label: string;
  /** null = some values have absent study contributions; never display a number. */
  count: number | null;
}

export interface CohortTotals {
  participants: number;
  studies: number;
  demographics: Record<DemographicSlot, CategoryCount[]>;
}

/** Shown wherever totals from cohortTotals are displayed. */
export const SUMMED_TOTALS_NOTE =
  "Illustrative totals based on synthetic data; participants may be counted more than once across studies.";

/** Whole-number percentage; 0 for an empty cohort rather than NaN. */
export const percentOf = (count: number, total: number): number =>
  total > 0 ? Math.round((count / total) * 100) : 0;

const sumCounts = (studies: StudyCount[]): number =>
  studies.reduce((sum, s) => sum + s.participant_count, 0);

/**
 * Each value's codes and per-study counts. Switching on the group's slot
 * (not each value's) narrows group.values, so a value without its own
 * summarized_slot can't fall through and return undefined.
 */
const valuesOf = (
  group: DemographicSummary,
): { codes: string[]; studies: StudyCount[] }[] => {
  switch (group.summarized_slot) {
    case "sex":
      return group.values.map((v) => ({
        codes: v.sex ? [v.sex] : [],
        studies: v.studies,
      }));
    case "race":
      return group.values.map((v) => ({
        codes: v.race ?? [],
        studies: v.studies,
      }));
    case "ethnicity":
      return group.values.map((v) => ({
        codes: v.ethnicity ? [v.ethnicity] : [],
        studies: v.studies,
      }));
  }
};

/**
 * Per-category counts summed across studies, largest first.
 * "Not reported" = participants with no value for this slot (cohort minus the slot's own total).
 * Hidden = values with absent study contributions; listed without a count.
 */
const sumBreakdown = (
  summary: SummaryResponse,
  slot: DemographicSlot,
  participants: number,
): CategoryCount[] => {
  const group = summary.summary.demographics?.find(
    (d) => d.summarized_slot === slot,
  );
  // No study reports this slot.
  if (!group || group.studies.length === 0) return [];

  const counts = new Map<string, number>();
  for (const { codes, studies } of valuesOf(group)) {
    const label = codes.map(enumToLabel).join(", ");
    if (label) counts.set(label, (counts.get(label) ?? 0) + sumCounts(studies));
  }

  const rows: CategoryCount[] = [...counts]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);

  const slotTotal = sumCounts(group.studies);
  const shown = [...counts.values()].reduce((sum, c) => sum + c, 0);
  if (slotTotal > shown)
    rows.push({
      label: "Some values not shown",
      count: null,
    });

  const notReported = participants - slotTotal;
  if (notReported > 0) rows.push({ label: "Not reported", count: notReported });

  return rows;
};

/** Temporary: sums per-study counts until the endpoint returns global totals. */
export const cohortTotals = (summary: SummaryResponse): CohortTotals => {
  const participants = sumCounts(summary.studies);
  return {
    participants,
    studies: summary.studies.length,
    demographics: {
      sex: sumBreakdown(summary, "sex", participants),
      race: sumBreakdown(summary, "race", participants),
      ethnicity: sumBreakdown(summary, "ethnicity", participants),
    },
  };
};
