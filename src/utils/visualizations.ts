import type {
  Curie,
  MeasurementBin,
  StudyCount,
  SummaryResponse,
  Term,
} from "../api/graphql/queries/cohortSummary";

export const TOP_COUNT = 20;

export interface ConceptCount {
  label: string;
  count: number;
}

export interface MeasurementChart {
  id: Curie;
  label: string;
  unit: string | null;
  bins: ConceptCount[];
}

const sumCounts = (studies: StudyCount[]): number =>
  studies.reduce((sum, s) => sum + s.participant_count, 0);

/** Cohort participants, summed across studies. */
export const cohortSize = (summary: SummaryResponse): number =>
  sumCounts(summary.studies);

const labelOf = (terms: Record<Curie, Term>, concept: Curie): string =>
  terms[concept]?.label ?? concept;

/** Participants with the concept PRESENT, summed across studies; largest first. */
const topPresent = (
  groups: {
    concept: Curie;
    values: { status: string | null; studies: StudyCount[] }[];
  }[],
  terms: Record<Curie, Term>,
  limit: number,
): ConceptCount[] =>
  groups
    .map(({ concept, values }) => ({
      label: labelOf(terms, concept),
      count: values
        .filter((v) => v.status === "PRESENT")
        .reduce((sum, v) => sum + sumCounts(v.studies), 0),
    }))
    .filter((row) => row.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);

export const topConditions = (
  summary: SummaryResponse,
  limit = TOP_COUNT,
): ConceptCount[] =>
  topPresent(
    (summary.summary.conditions ?? []).map((c) => ({
      concept: c.condition_concept,
      values: c.values.map((v) => ({
        status: v.condition_status,
        studies: v.studies,
      })),
    })),
    summary.terms,
    limit,
  );

export const topProcedures = (
  summary: SummaryResponse,
  limit = TOP_COUNT,
): ConceptCount[] =>
  topPresent(
    (summary.summary.procedures ?? []).map((p) => ({
      concept: p.procedure_concept,
      values: p.values.map((v) => ({
        status: v.procedure_status,
        studies: v.studies,
      })),
    })),
    summary.terms,
    limit,
  );

/** "<70", "70–100" or "≥126"; either end of a bin may be open. */
const binLabel = ({ bin_low, bin_high }: MeasurementBin): string =>
  bin_low == null
    ? `<${bin_high}`
    : bin_high == null
      ? `≥${bin_low}`
      : `${bin_low}–${bin_high}`;

/** One histogram per measurement, bins in ascending order. */
export const measurementCharts = (
  summary: SummaryResponse,
): MeasurementChart[] =>
  (summary.summary.measurements ?? []).map((m) => ({
    id: m.observation_type,
    label: labelOf(summary.terms, m.observation_type),
    // Units are carried per bin
    unit: m.values.find((v) => v.bin_unit)?.bin_unit ?? null,
    bins: [...m.values]
      .sort((a, b) => (a.bin_low ?? -Infinity) - (b.bin_low ?? -Infinity))
      .map((bin) => ({ label: binLabel(bin), count: sumCounts(bin.studies) })),
  }));
