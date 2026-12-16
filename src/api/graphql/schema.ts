/**
 * Mirror of the Search API's GraphQL schema:
 * scalars, enums, input types and the full output object types.
 *
 * What belongs here: types that don't belong to a single query, such as
 * enums, filter inputs, and the complete shape of schema object types.
 *
 * What does NOT belong here: the result of a specific query. Those types
 * describe only the fields that query selects, and live next to the query
 * in `queries/`. Types here may declare fields a query never fetches, so
 * don't use them to type a response directly.
 */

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
  participant_count: number | null;
}

export interface StudyContribution extends Counted {
  research_study: string;
}

export interface FacetNode<V> extends Counted {
  id: string;
  studies: StudyContribution[] | null;
  record_count: number | null;
  values: V[] | null;
}

// ---------- Terms ----------

export interface TermNode {
  curie?: string;
  label?: string;
  vocabulary?: string;
  parents?: string[];
}

export type TermDictionary = Partial<Record<string, TermNode>>;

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
  bin_low: number | null;
  bin_high: number | null;
  bin_unit: string | null;
}

export interface DemographySummary extends FacetNode<DemographySummary> {
  summarized_slot: SummarizedSlot;
  sex: string | null;
  race: string[] | null;
  ethnicity: string | null;
}

export interface ConditionSummary extends FacetNode<ConditionSummary> {
  condition_concept: string | null;
  condition_status: string | null;
  relationship_to_participant: string | null;
}

export interface ProcedureSummary extends FacetNode<ProcedureSummary> {
  procedure_concept: string | null;
  procedure_status: string | null;
}

export interface DrugExposureSummary extends FacetNode<DrugExposureSummary> {
  drug_concept: string | null;
}

export interface MeasurementObservationSummary extends FacetNode<MeasurementObservationSummary> {
  observation_type: string | null;
  bin_low: number | null;
  bin_high: number | null;
  bin_unit: string | null;
  range_low: number | null;
  range_high: number | null;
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
  concept: string;
  selection?: SearchSelection | null;
  status?: SearchStatus | null;
  relationship?: SummaryConditionRelationship | null;
}

export interface SearchEventInput {
  sourceClass: SearchClass;
  concept: string;
  selection?: SearchSelection | null;
}

export type SearchMeasurementInput = {
  concept: string;
  value: number;
  unit: string;
} & (
  | { operator: Exclude<SearchNumericOperator, "BETWEEN">; upperValue?: null }
  | { operator: "BETWEEN"; upperValue: number }
);

export type SearchAgeInput =
  | { gteDays: number; ltDays?: number | null }
  | { gteDays?: number | null; ltDays: number };

export type NonEmpty<T> = [T, ...T[]];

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

// ---------- Output ----------

export interface SummaryResponse extends Counted {
  release: string;
  focus: string[];
  min_count: number;
  suppressed_study_count: number | null;
  studies: StudySummary[];
  terms: TermDictionary;
  research_studies: ResearchStudy[] | null;
  summary: SummaryFacets;
}
