// SYNTHETIC: fictional study data, not derived from participant data.
// Generated from tis-lab/study-palette@884d71d schema/examples/profiles/*.yaml,
// keeping only the fields COHORT_SUMMARY_QUERY and AVAILABLE_PARTICIPANTS_QUERY
// select. Counts are obfuscated by the profile generator. Regenerate rather than
// hand-edit when the examples change.
import type {
  AvailableParticipantsData,
  CohortSummaryResult,
} from "../api/graphql/queries/cohortSummary";

/**
 * Page-load total on /open (public tier), as useAvailableParticipants receives it.
 * Source: SYNTHETIC.SummaryResponse-overview-public-totals.yaml
 */
export const overviewAvailable: NonNullable<
  AvailableParticipantsData["search"]
> = {
  count_mode: "OBFUSCATED",
  count_status: "REPORTED",
  participant_count: 2251,
};

/**
 * Type 2 diabetes cohort, authenticated tier, totals profile. Withheld and
 * below-threshold values are left out entirely (here: sex MALE and UNKNOWN).
 * Source: SYNTHETIC.SummaryResponse-t2d-authenticated-totals.yaml
 */
export const t2dSummary: CohortSummaryResult = {
  release: "example-release",
  min_count: 10,
  suppressed_study_count: 0,
  participant_count: 937,
  count_mode: "OBFUSCATED",
  count_status: "REPORTED",
  studies: [
    {
      research_study: "palette:study_one",
    },
    {
      research_study: "palette:study_two",
    },
  ],
  summary: {
    demographics: [
      {
        summarized_slot: "sex",
        values: [
          {
            id: "palette:demography/sex/FEMALE",
            sex: "FEMALE",
            race: null,
            ethnicity: null,
            count_mode: "OBFUSCATED",
            count_status: "REPORTED",
            participant_count: 482,
          },
        ],
      },
      {
        summarized_slot: "race",
        values: [
          {
            id: "palette:demography/race/WHITE",
            sex: null,
            race: ["WHITE"],
            ethnicity: null,
            count_mode: "OBFUSCATED",
            count_status: "REPORTED",
            participant_count: 513,
          },
          {
            id: "palette:demography/race/BLACK_OR_AFRICAN_AMERICAN",
            sex: null,
            race: ["BLACK_OR_AFRICAN_AMERICAN"],
            ethnicity: null,
            count_mode: "OBFUSCATED",
            count_status: "REPORTED",
            participant_count: 233,
          },
          {
            id: "palette:demography/race/ASIAN",
            sex: null,
            race: ["ASIAN"],
            ethnicity: null,
            count_mode: "OBFUSCATED",
            count_status: "REPORTED",
            participant_count: 44,
          },
          {
            id: "palette:demography/race/AMERICAN_INDIAN_OR_ALASKA_NATIVE",
            sex: null,
            race: ["AMERICAN_INDIAN_OR_ALASKA_NATIVE"],
            ethnicity: null,
            count_mode: "OBFUSCATED",
            count_status: "REPORTED",
            participant_count: 50,
          },
          {
            id: "palette:demography/race/MIDDLE_EASTERN_OR_NORTH_AFRICAN",
            sex: null,
            race: ["MIDDLE_EASTERN_OR_NORTH_AFRICAN"],
            ethnicity: null,
            count_mode: "OBFUSCATED",
            count_status: "REPORTED",
            participant_count: 45,
          },
          {
            id: "palette:demography/race/NATIVE_HAWAIIAN_OR_OTHER_PACIFIC_ISLANDER",
            sex: null,
            race: ["NATIVE_HAWAIIAN_OR_OTHER_PACIFIC_ISLANDER"],
            ethnicity: null,
            count_mode: "OBFUSCATED",
            count_status: "REPORTED",
            participant_count: 44,
          },
        ],
      },
      {
        summarized_slot: "ethnicity",
        values: [
          {
            id: "palette:demography/ethnicity/HISPANIC_OR_LATINO",
            sex: null,
            race: null,
            ethnicity: "HISPANIC_OR_LATINO",
            count_mode: "OBFUSCATED",
            count_status: "REPORTED",
            participant_count: 140,
          },
          {
            id: "palette:demography/ethnicity/NOT_HISPANIC_OR_LATINO",
            sex: null,
            race: null,
            ethnicity: "NOT_HISPANIC_OR_LATINO",
            count_mode: "OBFUSCATED",
            count_status: "REPORTED",
            participant_count: 797,
          },
        ],
      },
    ],
  },
};

/**
 * The same cohort as a breakdown profile: withheld and below-threshold values
 * are listed with their count_status and no count.
 * Source: SYNTHETIC.SummaryResponse-t2d-authenticated-breakdown.yaml
 */
export const t2dBreakdownSummary: CohortSummaryResult = {
  release: "example-release",
  min_count: 10,
  suppressed_study_count: null,
  participant_count: 937,
  count_mode: "OBFUSCATED",
  count_status: "REPORTED",
  studies: [
    {
      research_study: "palette:study_one",
    },
    {
      research_study: "palette:study_two",
    },
  ],
  summary: {
    demographics: [
      {
        summarized_slot: "sex",
        values: [
          {
            id: "palette:demography/sex/FEMALE",
            sex: "FEMALE",
            race: null,
            ethnicity: null,
            count_mode: "OBFUSCATED",
            count_status: "REPORTED",
            participant_count: 482,
          },
          {
            id: "palette:demography/sex/MALE",
            sex: "MALE",
            race: null,
            ethnicity: null,
            count_mode: "OBFUSCATED",
            count_status: "WITHHELD",
            participant_count: null,
          },
          {
            id: "palette:demography/sex/UNKNOWN",
            sex: "UNKNOWN",
            race: null,
            ethnicity: null,
            count_mode: "OBFUSCATED",
            count_status: "BELOW_MIN_COUNT",
            participant_count: null,
          },
        ],
      },
      {
        summarized_slot: "race",
        values: [
          {
            id: "palette:demography/race/WHITE",
            sex: null,
            race: ["WHITE"],
            ethnicity: null,
            count_mode: "OBFUSCATED",
            count_status: "REPORTED",
            participant_count: 513,
          },
          {
            id: "palette:demography/race/BLACK_OR_AFRICAN_AMERICAN",
            sex: null,
            race: ["BLACK_OR_AFRICAN_AMERICAN"],
            ethnicity: null,
            count_mode: "OBFUSCATED",
            count_status: "REPORTED",
            participant_count: 233,
          },
          {
            id: "palette:demography/race/ASIAN",
            sex: null,
            race: ["ASIAN"],
            ethnicity: null,
            count_mode: "OBFUSCATED",
            count_status: "REPORTED",
            participant_count: 44,
          },
          {
            id: "palette:demography/race/AMERICAN_INDIAN_OR_ALASKA_NATIVE",
            sex: null,
            race: ["AMERICAN_INDIAN_OR_ALASKA_NATIVE"],
            ethnicity: null,
            count_mode: "OBFUSCATED",
            count_status: "REPORTED",
            participant_count: 50,
          },
          {
            id: "palette:demography/race/MIDDLE_EASTERN_OR_NORTH_AFRICAN",
            sex: null,
            race: ["MIDDLE_EASTERN_OR_NORTH_AFRICAN"],
            ethnicity: null,
            count_mode: "OBFUSCATED",
            count_status: "REPORTED",
            participant_count: 45,
          },
          {
            id: "palette:demography/race/NATIVE_HAWAIIAN_OR_OTHER_PACIFIC_ISLANDER",
            sex: null,
            race: ["NATIVE_HAWAIIAN_OR_OTHER_PACIFIC_ISLANDER"],
            ethnicity: null,
            count_mode: "OBFUSCATED",
            count_status: "REPORTED",
            participant_count: 44,
          },
        ],
      },
      {
        summarized_slot: "ethnicity",
        values: [
          {
            id: "palette:demography/ethnicity/HISPANIC_OR_LATINO",
            sex: null,
            race: null,
            ethnicity: "HISPANIC_OR_LATINO",
            count_mode: "OBFUSCATED",
            count_status: "REPORTED",
            participant_count: 140,
          },
          {
            id: "palette:demography/ethnicity/NOT_HISPANIC_OR_LATINO",
            sex: null,
            race: null,
            ethnicity: "NOT_HISPANIC_OR_LATINO",
            count_mode: "OBFUSCATED",
            count_status: "REPORTED",
            participant_count: 797,
          },
        ],
      },
    ],
  },
};

/**
 * Type 2 diabetes, female only, authenticated tier, totals profile.
 * Source: SYNTHETIC.SummaryResponse-t2d-female-authenticated-totals.yaml
 */
export const t2dFemaleSummary: CohortSummaryResult = {
  release: "example-release",
  min_count: 10,
  suppressed_study_count: 0,
  participant_count: 482,
  count_mode: "OBFUSCATED",
  count_status: "REPORTED",
  studies: [
    {
      research_study: "palette:study_one",
    },
    {
      research_study: "palette:study_two",
    },
  ],
  summary: {
    demographics: [
      {
        summarized_slot: "sex",
        values: [
          {
            id: "palette:demography/sex/FEMALE",
            sex: "FEMALE",
            race: null,
            ethnicity: null,
            count_mode: "OBFUSCATED",
            count_status: "REPORTED",
            participant_count: 482,
          },
        ],
      },
      {
        summarized_slot: "race",
        values: [
          {
            id: "palette:demography/race/WHITE",
            sex: null,
            race: ["WHITE"],
            ethnicity: null,
            count_mode: "OBFUSCATED",
            count_status: "REPORTED",
            participant_count: 262,
          },
          {
            id: "palette:demography/race/BLACK_OR_AFRICAN_AMERICAN",
            sex: null,
            race: ["BLACK_OR_AFRICAN_AMERICAN"],
            ethnicity: null,
            count_mode: "OBFUSCATED",
            count_status: "REPORTED",
            participant_count: 120,
          },
          {
            id: "palette:demography/race/ASIAN",
            sex: null,
            race: ["ASIAN"],
            ethnicity: null,
            count_mode: "OBFUSCATED",
            count_status: "REPORTED",
            participant_count: 24,
          },
          {
            id: "palette:demography/race/MIDDLE_EASTERN_OR_NORTH_AFRICAN",
            sex: null,
            race: ["MIDDLE_EASTERN_OR_NORTH_AFRICAN"],
            ethnicity: null,
            count_mode: "OBFUSCATED",
            count_status: "REPORTED",
            participant_count: 25,
          },
          {
            id: "palette:demography/race/NATIVE_HAWAIIAN_OR_OTHER_PACIFIC_ISLANDER",
            sex: null,
            race: ["NATIVE_HAWAIIAN_OR_OTHER_PACIFIC_ISLANDER"],
            ethnicity: null,
            count_mode: "OBFUSCATED",
            count_status: "REPORTED",
            participant_count: 25,
          },
        ],
      },
    ],
  },
};
