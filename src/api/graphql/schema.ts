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

export type NonEmpty<T> = [T, ...T[]];

export interface ValueRangeInput {
  gte?: number;
  gt?: number;
  lte?: number;
  lt?: number;
  unit: string;
}

export interface AgeRangeInput {
  gte_days?: number;
  lt_days?: number;
}

interface ConceptFields {
  concept: string; // CURIE
  include_descendants?: boolean;
}

export type CriterionInput =
  | ({
      criterion_type: "ConditionCriterion";
      status: NonEmpty<SearchStatus>;
    } & ConceptFields)
  | ({
      criterion_type: "ProcedureCriterion";
      status: NonEmpty<SearchStatus>;
    } & ConceptFields)
  | ({
      criterion_type: "DrugExposureCriterion";
      status: NonEmpty<SearchStatus>;
    } & ConceptFields)
  | ({
      criterion_type: "MeasurementObservationCriterion";
      value?: ValueRangeInput;
    } & ConceptFields)
  | { criterion_type: "ParticipantCriterion"; age_at_index: AgeRangeInput }
  | {
      criterion_type: "DemographyCriterion";
      sex?: NonEmpty<string>;
      race?: NonEmpty<string>;
      ethnicity?: NonEmpty<string>;
    };

export type CriteriaNode =
  | { criterion: CriterionInput }
  | { group: CriteriaGroup };

/** all = and, any = or (at least two), none = not recorded. */
export interface CriteriaGroup {
  all?: NonEmpty<CriteriaNode>;
  any?: CriteriaNode[];
  none?: NonEmpty<CriteriaNode>;
}

export interface CohortExpressionInput {
  criteria: CriteriaNode;
}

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
