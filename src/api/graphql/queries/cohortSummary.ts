import {
  ConditionSummary,
  DemographySummary,
  MeasurementObservationSummary,
  ProcedureSummary,
  SearchFilterInput,
  StudySummary,
  SummaryResponse,
} from "../schema";

const TOTALS = `
  release participant_count count_mode count_status min_count suppressed_study_count
  studies { research_study }
`;

const DEMOGRAPHICS = `
  demographics {
    summarized_slot
    values { id sex race ethnicity count_mode count_status participant_count }
  }
`;

const COUNTS = "count_mode count_status participant_count";

// Conditions and procedures come back ranked, one row per concept with its own
// counts; measurements as groups of value bins
const FACETS = `
  conditions { id condition_concept condition_status ${COUNTS} }
  procedures { id procedure_concept procedure_status ${COUNTS} }
  measurements {
    id observation_type bin_unit ${COUNTS}
    values { id bin_low bin_high bin_unit ${COUNTS} }
  }
`;

/** Refinement: totals and demographics only. */
export const COHORT_SUMMARY_QUERY = `
  query CohortSummary($filter: SearchFilterInput, $focus: [ID!]) {
    search(filter: $filter, focus: $focus) { ${TOTALS} summary { ${DEMOGRAPHICS} } }
  }
`;

/** Visualization: the condition, procedure and measurement facets, with labels. */
export const COHORT_VISUALIZATION_QUERY = `
  query CohortVisualization($filter: SearchFilterInput, $focus: [ID!]) {
    search(filter: $filter, focus: $focus) { ${COUNTS} terms summary { ${FACETS} } }
  }
`;

// for retrieving landing counts
export const AVAILABLE_PARTICIPANTS_QUERY = `
  query AvailableParticipants($filter: SearchFilterInput) {
    search(filter: $filter) {
      count_mode
      count_status
      participant_count
    }
  }
`;

// ---------- Input ----------

export interface CohortSummaryVariables {
  filter?: SearchFilterInput | null;
  focus?: string[] | null;
}

// ---------- Output ----------

type Counts = "id" | "count_mode" | "count_status" | "participant_count";

export type DemographyValue = Pick<
  DemographySummary,
  Counts | "sex" | "race" | "ethnicity"
>;

export type DemographyGroup = Pick<DemographySummary, "summarized_slot"> & {
  values: DemographyValue[] | null;
};

export type ConditionFacet = Pick<
  ConditionSummary,
  Counts | "condition_concept" | "condition_status"
>;

export type ProcedureFacet = Pick<
  ProcedureSummary,
  Counts | "procedure_concept" | "procedure_status"
>;

export type MeasurementBin = Pick<
  MeasurementObservationSummary,
  Counts | "bin_low" | "bin_high" | "bin_unit"
>;

/** Its own participant_count is the denominator for its bins. */
export type MeasurementFacet = Pick<
  MeasurementObservationSummary,
  Counts | "observation_type" | "bin_unit"
> & {
  values: MeasurementBin[] | null;
};

export interface CohortSummaryResult extends Pick<
  SummaryResponse,
  | "release"
  | "min_count"
  | "suppressed_study_count"
  | "participant_count"
  | "count_mode"
  | "count_status"
> {
  /** Only counted (`.length`); GraphQL requires a subfield, so one is selected. */
  studies: Pick<StudySummary, "research_study">[];
  summary: {
    demographics: DemographyGroup[] | null;
  };
}

export interface CohortSummaryData {
  /** null when no summary matches the selection; not an error. */
  search: CohortSummaryResult | null;
}

export interface AvailableParticipantsData {
  search: Pick<
    SummaryResponse,
    "count_mode" | "count_status" | "participant_count"
  > | null;
}

export interface CohortVisualizationResult extends Pick<
  SummaryResponse,
  "participant_count" | "count_mode" | "count_status" | "terms"
> {
  summary: {
    conditions: ConditionFacet[] | null;
    procedures: ProcedureFacet[] | null;
    measurements: MeasurementFacet[] | null;
  };
}

export interface CohortVisualizationData {
  search: CohortVisualizationResult | null;
}
