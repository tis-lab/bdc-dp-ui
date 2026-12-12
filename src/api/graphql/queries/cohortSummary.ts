import {
  DemographySummary,
  SearchFilterInput,
  StudySummary,
  SummaryResponse,
} from "../schema";

// for retrieving data for cohort snapshot and demographic breakdown
export const COHORT_SUMMARY_QUERY = `
  query Search($filter: SearchFilterInput, $focus: [ID!]) {
    search(filter: $filter, focus: $focus) {
      release
      participant_count
      count_mode
      count_status
      min_count
      suppressed_study_count
      studies { research_study }
      summary {
        demographics {
          summarized_slot
          values { id sex race ethnicity count_mode count_status participant_count }
        }
      }
    }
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

export type DemographyValue = Pick<
  DemographySummary,
  | "id"
  | "sex"
  | "race"
  | "ethnicity"
  | "count_mode"
  | "count_status"
  | "participant_count"
>;

export type DemographyGroup = Pick<DemographySummary, "summarized_slot"> & {
  values: DemographyValue[] | null;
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
