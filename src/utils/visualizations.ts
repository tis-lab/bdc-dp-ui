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
import {
  MEASUREMENT_LABELS,
  UNIT_LABELS,
} from "../constants/measurementLabels";
import { isApproximate, reportedCount } from "./summary";
import { enumToLabel } from "./text";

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
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);

export const topConditions = (
  result: CohortVisualizationResult,
  limit = TOP_COUNT,
): ConceptCount[] =>
  topConcepts(
    (result.summary.conditions ?? []).map((c) => ({
      ...c,
      concept: c.condition_concept,
    })),
    result.terms,
    limit,
  );

export const topProcedures = (
  result: CohortVisualizationResult,
  limit = TOP_COUNT,
): ConceptCount[] =>
  topConcepts(
    (result.summary.procedures ?? []).map((p) => ({
      ...p,
      concept: p.procedure_concept,
    })),
    result.terms,
    limit,
  );

const formatBound = (n: number) =>
  n.toLocaleString(undefined, { maximumFractionDigits: 1 });

/** "<82.1", "82.1–106.3" or "≥131.8"; either end of a bin may be open. */
const binLabel = ({ bin_low, bin_high }: MeasurementBin): string =>
  bin_low == null
    ? `<${formatBound(bin_high ?? 0)}`
    : bin_high == null
      ? `≥${formatBound(bin_low)}`
      : `${formatBound(bin_low)}–${formatBound(bin_high)}`;

const unitLabel = (unit: string | null): string | null =>
  unit && (UNIT_LABELS[unit] ?? unit);

const measurementLabel = (m: MeasurementFacet, terms: TermDictionary) =>
  (m.observation_type && MEASUREMENT_LABELS[m.observation_type]) ??
  (m.observation_type && terms[m.observation_type]?.label) ??
  enumToLabel(m.observation_type ?? "Unknown");

/** Position in MEASUREMENT_LABELS; unlisted codes go last. */
const knownOrder = (m: MeasurementFacet) => {
  const i = Object.keys(MEASUREMENT_LABELS).indexOf(m.observation_type ?? "");
  return i === -1 ? Infinity : i;
};

/**
 * Per measurement with a reported count, its bins in ascending order. Bin
 * counts overlap (they sum past the measurement's participant_count), so each
 * bin is a share of that count and shares can sum past 100%.
 */
export const measurementCharts = (
  result: CohortVisualizationResult,
): MeasurementChart[] =>
  (result.summary.measurements ?? [])
    .filter((m) => reportedCount(m) !== null)
    .sort((a, b) => knownOrder(a) - knownOrder(b))
    .map((m) => ({
      label: measurementLabel(m, result.terms),
      unit: unitLabel(
        m.bin_unit ?? m.values?.find((v) => v.bin_unit)?.bin_unit ?? null,
      ),
      measured: reportedCount(m) as number,
      approximate: isApproximate(m.count_mode),
      bins: [...(m.values ?? [])]
        .sort((a, b) => (a.bin_low ?? -Infinity) - (b.bin_low ?? -Infinity))
        .map((bin) => ({
          label: binLabel(bin),
          count: reportedCount(bin),
          status: bin.count_status,
          approximate: isApproximate(bin.count_mode),
        })),
    }));
