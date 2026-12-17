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

const FACETS = `
  conditions {
    id condition_concept
    values { id condition_status relationship_to_participant count_mode count_status participant_count }
  }
  procedures {
    id procedure_concept
    values { id procedure_status count_mode count_status participant_count }
  }
  measurements {
    id observation_type count_mode count_status participant_count
    values { id count_mode count_status participant_count bin_low bin_high bin_unit range_low range_high }
  }
`;

/** Refinement: totals and demographics only. */
export const COHORT_SUMMARY_QUERY = `
  query CohortSummary($filter: SearchFilterInput, $focus: [ID!]) {
    search(filter: $filter, focus: $focus) { ${TOTALS} summary { ${DEMOGRAPHICS} } }
  }
`;

/** Visualization: adds the condition, procedure and measurement facets. */
export const COHORT_VISUALIZATION_QUERY = `
  query CohortFacets($filter: SearchFilterInput, $focus: [ID!]) {
    search(filter: $filter, focus: $focus) { ${TOTALS} summary { ${DEMOGRAPHICS} ${FACETS} } }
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

export type ConditionValue = Pick<
  ConditionSummary,
  Counts | "condition_status" | "relationship_to_participant"
>;
export type ConditionGroup = Pick<
  ConditionSummary,
  "id" | "condition_concept"
> & {
  values: ConditionValue[] | null;
};

export type ProcedureValue = Pick<
  ProcedureSummary,
  Counts | "procedure_status"
>;
export type ProcedureGroup = Pick<
  ProcedureSummary,
  "id" | "procedure_concept"
> & {
  values: ProcedureValue[] | null;
};

export type MeasurementValue = Pick<
  MeasurementObservationSummary,
  Counts | "bin_low" | "bin_high" | "bin_unit" | "range_low" | "range_high"
>;
/** Keeps its own counts: the denominator for quartiles. */
export type MeasurementGroup = Pick<
  MeasurementObservationSummary,
  Counts | "observation_type"
> & {
  values: MeasurementValue[] | null;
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

export interface CohortFacetsResult extends CohortSummaryResult {
  summary: CohortSummaryResult["summary"] & {
    conditions: ConditionGroup[] | null;
    procedures: ProcedureGroup[] | null;
    measurements: MeasurementGroup[] | null;
  };
}

export interface CohortFacetsData {
  search: CohortFacetsResult | null;
}
