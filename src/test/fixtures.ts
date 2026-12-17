import type {
  CohortSummaryResult,
  DemographyGroup,
  DemographyValue,
} from "../api/graphql/queries/cohortSummary";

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
