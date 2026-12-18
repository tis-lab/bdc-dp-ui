import type {
  CohortVisualizationResult,
  MeasurementBin,
  MeasurementFacet,
} from "../api/graphql/queries/cohortSummary";
import type {
  CountStatus,
  Counted,
  TermDictionary,
} from "../api/graphql/schema";
import { isApproximate, reportedCount } from "./summary";
import { enumToLabel, ucumToLabel } from "./text";

export const TOP_COUNT = 20;

export interface ConceptCount {
  label: string;
  count: number;
  approximate: boolean;
}

export interface BinCount {
  label: string;
  /** null when the bin's count isn't reported */
  count: number | null;
  status: CountStatus | null;
  approximate: boolean;
}

export interface MeasurementChart {
  label: string;
  unit: string | null;
  /** Participants with the measurement; the denominator for its bins. */
  measured: number;
  approximate: boolean;
  bins: BinCount[];
}

/** Cohort participants, or null when the count isn't reported. */
export const cohortSize = (result: CohortVisualizationResult): number | null =>
  reportedCount(result);

// Prefix the synthetic release puts on term labels
const SYNTHETIC_PREFIX = /^Synthetic label:\s*/;

const labelOf = (terms: TermDictionary, concept: string | null): string =>
  (concept && terms[concept]?.label?.replace(SYNTHETIC_PREFIX, "")) ||
  concept ||
  "Unknown";

/** Reported rows only, largest first. */
const topConcepts = (
  rows: (Counted & { concept: string | null })[],
  terms: TermDictionary,
  limit: number,
): ConceptCount[] =>
  rows
    .flatMap((row) => {
      const count = reportedCount(row);
      return count === null
        ? []
        : [
            {
              label: labelOf(terms, row.concept),
              count,
              approximate: isApproximate(row.count_mode),
            },
          ];
    })
    .sort((first, second) => second.count - first.count)
    .slice(0, limit);

export const topConditions = (
  result: CohortVisualizationResult,
  limit = TOP_COUNT,
): ConceptCount[] =>
  topConcepts(
    (result.summary.conditions ?? []).map((condition) => ({
      ...condition,
      concept: condition.condition_concept,
    })),
    result.terms,
    limit,
  );

export const topProcedures = (
  result: CohortVisualizationResult,
  limit = TOP_COUNT,
): ConceptCount[] =>
  topConcepts(
    (result.summary.procedures ?? []).map((procedure) => ({
      ...procedure,
      concept: procedure.procedure_concept,
    })),
    result.terms,
    limit,
  );

const formatBound = (value: number) =>
  value.toLocaleString(undefined, { maximumFractionDigits: 1 });

/** "<82.1", "82.1–106.3" or "≥131.8"; either end of a bin may be open. */
const binLabel = ({ bin_low, bin_high }: MeasurementBin): string =>
  bin_low == null
    ? `<${formatBound(bin_high ?? 0)}`
    : bin_high == null
      ? `≥${formatBound(bin_low)}`
      : `${formatBound(bin_low)}–${formatBound(bin_high)}`;

// Name from terms, else the code in words: "GLUCOSE_IN_BLOOD" -> "Glucose in Blood"
const measurementLabel = (terms: TermDictionary, code: string | null) =>
  (code && terms[code]?.label) || enumToLabel(code ?? "Unknown");

// Units are carried on the group or its bins
const unitOf = (measurement: MeasurementFacet): string | null => {
  const unit =
    measurement.bin_unit ??
    measurement.values?.find((bin) => bin.bin_unit)?.bin_unit;
  return unit ? ucumToLabel(unit) : null;
};

/**
 * Per measurement with a reported count, sorted by name then unit, its bins
 * in ascending order. Bin counts overlap (they sum past the measurement's
 * participant_count), so each bin is a share of that count and shares can
 * sum past 100%.
 */
export const measurementCharts = (
  result: CohortVisualizationResult,
): MeasurementChart[] =>
  (result.summary.measurements ?? [])
    .filter((measurement) => reportedCount(measurement) !== null)
    .map((measurement) => ({
      label: measurementLabel(result.terms, measurement.observation_type),
      unit: unitOf(measurement),
      measured: reportedCount(measurement) as number,
      approximate: isApproximate(measurement.count_mode),
      bins: [...(measurement.values ?? [])]
        .sort(
          (first, second) =>
            (first.bin_low ?? -Infinity) - (second.bin_low ?? -Infinity),
        )
        .map((bin) => ({
          label: binLabel(bin),
          count: reportedCount(bin),
          status: bin.count_status,
          approximate: isApproximate(bin.count_mode),
        })),
    }))
    .sort(
      (first, second) =>
        first.label.localeCompare(second.label) ||
        (first.unit ?? "").localeCompare(second.unit ?? ""),
    );
