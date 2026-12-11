// for retrieving data for cohort snapshot and demographic breakdown
export const COHORT_SUMMARY_QUERY = `
  query Search($filter: SearchFilterInput, $focus: [ID!]) {
    search(filter: $filter, focus: $focus) {
      release
      focus
      participant_count
      count_mode
      count_status
      min_count
      suppressed_study_count
      studies { research_study count_status }
      summary {
        demographics {
          id summarized_slot count_status participant_count
          values { id sex race ethnicity count_status participant_count }
        }
        conditions {
          id condition_concept count_status participant_count
          values { condition_status relationship_to_participant count_status participant_count }
        }
      }
      terms
      research_studies { id name }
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

// ---------- Scalars ----------

export type Curie = string;
export type Count = number;
export type Decimal = number;

// ---------- Enums ----------
export type CountStatus =
  | "REPORTED"
  | "LISTED"
  | "BELOW_MIN_COUNT"
  | "WITHHELD";

export type CountMode = "EXACT" | "OBFUSCATED";

export type SummarizedSlot = "sex" | "race" | "ethnicity" | "age_at_index";

export type Sex = "FEMALE" | "MALE" | "UNKNOWN";

export type Race =
  | "WHITE"
  | "BLACK_OR_AFRICAN_AMERICAN"
  | "ASIAN"
  | "AMERICAN_INDIAN_OR_ALASKA_NATIVE"
  | "MIDDLE_EASTERN_OR_NORTH_AFRICAN"
  | "NATIVE_HAWAIIAN_OR_OTHER_PACIFIC_ISLANDER"
  | "MORE_THAN_ONE_RACE"
  | "UNKNOWN";

export type Ethnicity = "HISPANIC_OR_LATINO" | "NOT_HISPANIC_OR_LATINO";

export type SearchSelection = "INCLUDE" | "EXCLUDE";

export type SearchStatus = "PRESENT" | "ABSENT" | "HISTORICAL" | "UNKNOWN";

export type SummaryConditionRelationship =
  | "ONESELF"
  | "NATURAL_PARENT"
  | "NATURAL_FATHER"
  | "NATURAL_MOTHER"
  | "NATURAL_SIBLING"
  | "NATURAL_BROTHER"
  | "NATURAL_SISTER"
  | "NATURAL_CHILD"
  | "BLOOD_RELATIVE";

export type SearchClass =
  | "Condition"
  | "Procedure"
  | "DrugExposure"
  | "MeasurementObservation";

export type SearchNumericOperator =
  | "EQ"
  | "GT"
  | "GTE"
  | "LT"
  | "LTE"
  | "BETWEEN";

// ---------- Shared building blocks ----------

export interface Counted {
  count_mode: CountMode | null;
  count_status: CountStatus | null;
  participant_count: Count | null;
}

/** Count for one study. A study may be absent from a value's list; absent is not zero. */
export interface StudyContribution extends Counted {
  research_study: string;
}

interface FacetNode<V> extends Counted {
  id: Curie;
  studies: StudyContribution[] | null;
  record_count: Count | null;
  values: V[] | null;
}

// ---------- Terms ----------

export interface Term {
  label?: string;
  vocabulary?: string;
  parents?: Curie[];
}

export type TermDictionary = Partial<Record<Curie, Term>>;

// ---------- Studies ----------

export interface StudySummary extends Counted {
  research_study: string;
  name: string | null;
}

export interface ResearchStudy {
  id: string;
  name: string | null;
  research_project_type: string | null;
  program: string | null;
  principal_investigator: string[];
}

// ---------- Summary Facets ----------
export interface ParticipantSummary extends FacetNode<ParticipantSummary> {
  summarized_slot: SummarizedSlot;
  bin_low: Decimal | null;
  bin_high: Decimal | null;
  bin_unit: string | null;
}

export interface DemographySummary extends FacetNode<DemographySummary> {
  summarized_slot: SummarizedSlot;
  sex: string | null; // String in the response, not the SearchSex enum
  race: string[] | null;
  ethnicity: string | null;
}

export interface ConditionSummary extends FacetNode<ConditionSummary> {
  condition_concept: Curie | null;
  condition_status: string | null;
  relationship_to_participant: string | null;
}

export interface ProcedureSummary extends FacetNode<ProcedureSummary> {
  procedure_concept: Curie | null;
  procedure_status: string | null;
}

export interface DrugExposureSummary extends FacetNode<DrugExposureSummary> {
  drug_concept: Curie | null;
}

export interface MeasurementObservationSummary extends FacetNode<MeasurementObservationSummary> {
  observation_type: string | null;
  bin_low: Decimal | null;
  bin_high: Decimal | null;
  bin_unit: string | null;
  range_low: Decimal | null;
  range_high: Decimal | null;
}

export interface SummaryFacets {
  participants: ParticipantSummary[] | null;
  demographics: DemographySummary[] | null;
  conditions: ConditionSummary[] | null;
  procedures: ProcedureSummary[] | null;
  drug_exposures: DrugExposureSummary[] | null;
  measurements: MeasurementObservationSummary[] | null;
}

// ---------- Input ----------

export interface SearchConditionInput {
  concept: Curie;
  selection?: SearchSelection | null;
  status?: SearchStatus | null;
  relationship?: SummaryConditionRelationship | null;
}

export interface SearchEventInput {
  sourceClass: SearchClass;
  concept: Curie;
  selection?: SearchSelection | null;
}

export type SearchMeasurementInput = {
  concept: Curie;
  value: Decimal;
  unit: string;
} & (
  | { operator: Exclude<SearchNumericOperator, "BETWEEN">; upperValue?: null }
  | { operator: "BETWEEN"; upperValue: Decimal }
);

export type SearchAgeInput =
  | { gteDays: number; ltDays?: number | null }
  | { gteDays?: number | null; ltDays: number };

type NonEmpty<T> = [T, ...T[]];

export type SearchFilterInput =
  | { and: NonEmpty<SearchFilterInput> }
  | { or: NonEmpty<SearchFilterInput> }
  | { not: SearchFilterInput }
  | { condition: SearchConditionInput }
  | { event: SearchEventInput }
  | { measurement: SearchMeasurementInput }
  | { age: SearchAgeInput }
  | { sex: NonEmpty<Sex> }
  | { race: NonEmpty<Race> }
  | { ethnicity: NonEmpty<Ethnicity> };

export interface CohortSummaryVariables {
  filter?: SearchFilterInput | null;
  focus?: Curie[] | null;
}

// ---------- Output ----------

export interface SummaryResponse extends Counted {
  release: string;
  focus: Curie[];
  min_count: Count;
  suppressed_study_count: Count | null;
  studies: StudySummary[];
  terms: TermDictionary;
  research_studies: ResearchStudy[];
  summary: SummaryFacets;
}

export interface CohortSummaryData {
  /** null when no summary matches the selection; not an error. */
  search: SummaryResponse | null;
}

export interface AvailableParticipantsData {
  search: Pick<
    SummaryResponse,
    "count_mode" | "count_status" | "participant_count"
  > | null;
}
