export const COHORT_SUMMARY_QUERY = `
  query GetSummary($filter: SummaryFilterInput, $focus: [ID!]) {
    summary(filter: $filter, focus: $focus) {
      release
      min_count
      filter
      focus
      terms
      studies { research_study name participant_count }
      summary {
        demographics {
          id summarized_slot
          studies { research_study participant_count }
          values { id summarized_slot sex race ethnicity studies { research_study participant_count } }
        }
      }
    }
  }
`;

export type Curie = string;

// ---------- Enums (observed values only) ----------

export type Sex = "FEMALE" | "MALE" | "UNKNOWN";

export type Race =
  | "WHITE"
  | "BLACK_OR_AFRICAN_AMERICAN"
  | "ASIAN"
  | "AMERICAN_INDIAN_OR_ALASKA_NATIVE"
  | "MIDDLE_EASTERN_OR_NORTH_AFRICAN"
  | "NATIVE_HAWAIIAN_OR_OTHER_PACIFIC_ISLANDER";

export type Ethnicity = "HISPANIC_OR_LATINO" | "NOT_HISPANIC_OR_LATINO";

// ---------- Shared building blocks ----------

/** Count for one study. A study is omitted when its count is suppressed (< min_count) or absent. */
export interface StudyCount {
  research_study: Curie;
  participant_count: number;
}

/** One summarized class (a slot, condition or measurement) and its values. */
export interface ClassSummary<V> {
  id: Curie;
  studies: StudyCount[];
  values: V[];
}

export interface StudyTotal extends StudyCount {
  name: string | null;
}

// ---------- Vocabulary ----------

export interface Term {
  label: string;
  vocabulary?: string;
}

// ---------- Summary: demographics (discriminated on summarized_slot) ----------

interface DemographicValueBase {
  id: Curie;
  studies: StudyCount[];
}

export interface SexValue extends DemographicValueBase {
  summarized_slot: "sex";
  sex: Sex;
}

export interface RaceValue extends DemographicValueBase {
  summarized_slot: "race";
  race: Race[];
}

export interface EthnicityValue extends DemographicValueBase {
  summarized_slot: "ethnicity";
  ethnicity: Ethnicity;
}

export interface SexSummary extends ClassSummary<SexValue> {
  summarized_slot: "sex";
}

export interface RaceSummary extends ClassSummary<RaceValue> {
  summarized_slot: "race";
}

export interface EthnicitySummary extends ClassSummary<EthnicityValue> {
  summarized_slot: "ethnicity";
}

export type DemographicSummary = SexSummary | RaceSummary | EthnicitySummary;

/** One demographic value of any slot: SexValue | RaceValue | EthnicityValue. */
export type DemographicValue = DemographicSummary["values"][number];

export interface Summary {
  demographics?: DemographicSummary[];
}

export interface SummaryResponse {
  release: string;
  min_count: number;
  filter: string[];
  focus: Curie[];
  terms: Record<Curie, Term>;
  studies: StudyTotal[];
  summary: Summary;
}

type ConditionSelection = "INCLUDE" | "EXCLUDE";

/** One field per node; nesting defines grouping. Groups must be non-empty. */
export type SummaryFilter =
  | { condition: { concept: string; selection: ConditionSelection } }
  | { and: SummaryFilter[] }
  | { or: SummaryFilter[] };

export interface CohortSummaryVariables {
  /** null returns the unfiltered (page load) summary. */
  filter: SummaryFilter | null;
  focus?: Curie[];
}

export interface CohortSummaryData {
  /** null when no summary matches the selection; not an error. */
  summary: SummaryResponse | null;
}
