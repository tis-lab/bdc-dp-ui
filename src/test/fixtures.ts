import type {
  CohortSummaryResult,
  CohortVisualizationResult,
  ConditionFacet,
  DemographyGroup,
  DemographyValue,
  MeasurementBin,
  MeasurementFacet,
  ProcedureFacet,
} from "../api/graphql/queries/cohortSummary";
import type { Counted } from "../api/graphql/schema";

/** A response shaped exactly like COHORT_SUMMARY_QUERY's result. */
export const summaryOf = (
  overrides: Partial<CohortSummaryResult> = {},
): CohortSummaryResult => ({
  release: "example-release",
  min_count: 10,
  suppressed_study_count: 0,
  participant_count: 940,
  count_mode: "EXACT",
  count_status: "REPORTED",
  studies: [
    { research_study: "palette:study_one" },
    { research_study: "palette:study_two" },
  ],
  summary: { demographics: [] },
  ...overrides,
});

export const demographyValue = (
  overrides: Partial<DemographyValue> = {},
): DemographyValue => ({
  id: "palette:demography/value",
  sex: null,
  race: null,
  ethnicity: null,
  count_mode: "EXACT",
  count_status: "REPORTED",
  participant_count: 0,
  ...overrides,
});

export const demographyGroup = (
  summarized_slot: DemographyGroup["summarized_slot"],
  values: DemographyValue[] | null,
): DemographyGroup => ({ summarized_slot, values });

// ---------- Visualization ----------

const reported = (participant_count: number | null): Counted => ({
  count_mode: "EXACT",
  count_status: participant_count === null ? "BELOW_MIN_COUNT" : "REPORTED",
  participant_count,
});

/** A response shaped exactly like COHORT_VISUALIZATION_QUERY's result. */
export const visualizationOf = (
  overrides: Partial<CohortVisualizationResult> = {},
): CohortVisualizationResult => ({
  ...reported(1000),
  terms: {},
  summary: { conditions: [], procedures: [], measurements: [] },
  ...overrides,
});

/** A condition row; a null count is below the reporting threshold. */
export const conditionFacet = (
  concept: string,
  count: number | null,
): ConditionFacet => ({
  id: `urn:test:${concept}`,
  condition_concept: concept,
  condition_status: "PRESENT",
  ...reported(count),
});

export const procedureFacet = (
  concept: string,
  count: number | null,
): ProcedureFacet => ({
  id: `urn:test:${concept}`,
  procedure_concept: concept,
  procedure_status: "PRESENT",
  ...reported(count),
});

/** [bin_low, bin_high, participants]; a null count is below the threshold. */
type Bin = [number | null, number | null, number | null];

export const measurementFacet = (
  observation_type: string,
  unit: string,
  count: number | null,
  bins: Bin[],
): MeasurementFacet => ({
  id: `urn:test:${observation_type}:${unit}`,
  observation_type,
  bin_unit: unit,
  ...reported(count),
  values: bins.map(([bin_low, bin_high, n], i): MeasurementBin => ({
    id: `urn:test:${observation_type}:${unit}:${i}`,
    bin_low,
    bin_high,
    bin_unit: unit,
    ...reported(n),
  })),
});
