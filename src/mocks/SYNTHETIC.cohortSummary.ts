// SYNTHETIC: illustrative counts for two fictional studies, not derived from
// participant data. Class-first copies of schema/examples/SYNTHETIC.SummaryResponse-*.yaml,
// used only as fixed responses in tests; the app reads the summary API.
import type { SummaryResponse } from "../api/graphql/queries/cohortSummary";

/** Converted in full from schema/examples/SYNTHETIC.SummaryResponse-overview.yaml. */
export const overviewSummary: SummaryResponse = {
  release: "example-release",
  filter: [],
  focus: [],
  min_count: 10,
  studies: [
    {
      research_study: "palette:study_one",
      participant_count: 1200,
      name: "Example Study One",
    },
    {
      research_study: "palette:study_two",
      participant_count: 1050,
      name: "Example Study Two",
    },
  ],
  summary: {
    demographics: [
      {
        id: "palette:demography/sex",
        summarized_slot: "sex",
        studies: [
          {
            research_study: "palette:study_one",
            participant_count: 1200,
          },
          {
            research_study: "palette:study_two",
            participant_count: 1050,
          },
        ],
        values: [
          {
            id: "palette:demography/sex/FEMALE",
            summarized_slot: "sex",
            sex: "FEMALE",
            studies: [
              {
                research_study: "palette:study_one",
                participant_count: 610,
              },
              {
                research_study: "palette:study_two",
                participant_count: 560,
              },
            ],
          },
          {
            id: "palette:demography/sex/MALE",
            summarized_slot: "sex",
            sex: "MALE",
            studies: [
              {
                research_study: "palette:study_one",
                participant_count: 580,
              },
              {
                research_study: "palette:study_two",
                participant_count: 490,
              },
            ],
          },
          {
            id: "palette:demography/sex/UNKNOWN",
            summarized_slot: "sex",
            sex: "UNKNOWN",
            studies: [
              {
                research_study: "palette:study_one",
                participant_count: 10,
              },
            ],
          },
        ],
      },
      {
        id: "palette:demography/race",
        summarized_slot: "race",
        studies: [
          {
            research_study: "palette:study_one",
            participant_count: 1185,
          },
          {
            research_study: "palette:study_two",
            participant_count: 1040,
          },
        ],
        values: [
          {
            id: "palette:demography/race/WHITE",
            summarized_slot: "race",
            race: ["WHITE"],
            studies: [
              {
                research_study: "palette:study_one",
                participant_count: 590,
              },
              {
                research_study: "palette:study_two",
                participant_count: 620,
              },
            ],
          },
          {
            id: "palette:demography/race/BLACK_OR_AFRICAN_AMERICAN",
            summarized_slot: "race",
            race: ["BLACK_OR_AFRICAN_AMERICAN"],
            studies: [
              {
                research_study: "palette:study_one",
                participant_count: 350,
              },
              {
                research_study: "palette:study_two",
                participant_count: 220,
              },
            ],
          },
          {
            id: "palette:demography/race/ASIAN",
            summarized_slot: "race",
            race: ["ASIAN"],
            studies: [
              {
                research_study: "palette:study_one",
                participant_count: 125,
              },
            ],
          },
          {
            id: "palette:demography/race/AMERICAN_INDIAN_OR_ALASKA_NATIVE",
            summarized_slot: "race",
            race: ["AMERICAN_INDIAN_OR_ALASKA_NATIVE"],
            studies: [
              {
                research_study: "palette:study_one",
                participant_count: 120,
              },
            ],
          },
          {
            id: "palette:demography/race/MIDDLE_EASTERN_OR_NORTH_AFRICAN",
            summarized_slot: "race",
            race: ["MIDDLE_EASTERN_OR_NORTH_AFRICAN"],
            studies: [
              {
                research_study: "palette:study_two",
                participant_count: 100,
              },
            ],
          },
          {
            id: "palette:demography/race/NATIVE_HAWAIIAN_OR_OTHER_PACIFIC_ISLANDER",
            summarized_slot: "race",
            race: ["NATIVE_HAWAIIAN_OR_OTHER_PACIFIC_ISLANDER"],
            studies: [
              {
                research_study: "palette:study_two",
                participant_count: 100,
              },
            ],
          },
        ],
      },
      {
        id: "palette:demography/ethnicity",
        summarized_slot: "ethnicity",
        studies: [
          {
            research_study: "palette:study_one",
            participant_count: 1200,
          },
          {
            research_study: "palette:study_two",
            participant_count: 1050,
          },
        ],
        values: [
          {
            id: "palette:demography/ethnicity/HISPANIC_OR_LATINO",
            summarized_slot: "ethnicity",
            ethnicity: "HISPANIC_OR_LATINO",
            studies: [
              {
                research_study: "palette:study_one",
                participant_count: 180,
              },
              {
                research_study: "palette:study_two",
                participant_count: 160,
              },
            ],
          },
          {
            id: "palette:demography/ethnicity/NOT_HISPANIC_OR_LATINO",
            summarized_slot: "ethnicity",
            ethnicity: "NOT_HISPANIC_OR_LATINO",
            studies: [
              {
                research_study: "palette:study_one",
                participant_count: 1020,
              },
              {
                research_study: "palette:study_two",
                participant_count: 890,
              },
            ],
          },
        ],
      },
    ],
  },
  terms: {},
};

/** Converted in full from schema/examples/SYNTHETIC.SummaryResponse-t2d.yaml. */
export const t2dSummary: SummaryResponse = {
  release: "example-release",
  focus: ["MONDO:0005148"],
  filter: ["palette:measurement/FAST_GLUC_BLD"],
  min_count: 10,
  terms: {
    "MONDO:0005148": {
      label: "type 2 diabetes mellitus",
      vocabulary: "MONDO",
    },
    "MONDO:0005015": {
      label: "diabetes mellitus",
      vocabulary: "MONDO",
    },
    "MONDO:0005267": {
      label: "heart disorder",
      vocabulary: "MONDO",
    },
    "MONDO:0024643": {
      label: "myocardial disorder",
      vocabulary: "MONDO",
    },
    "MONDO:0005068": {
      label: "myocardial infarction",
      vocabulary: "MONDO",
    },
    "MONDO:0005252": {
      label: "heart failure",
      vocabulary: "MONDO",
    },
    "OMOP:4156660": {
      label: "Fasting blood glucose measurement",
      vocabulary: "SNOMED",
    },
  },

  studies: [
    {
      research_study: "palette:study_one",
      participant_count: 480,
      name: "Example Study One",
    },
    {
      research_study: "palette:study_two",
      participant_count: 460,
      name: "Example Study Two",
    },
  ],
  summary: {
    demographics: [
      {
        id: "palette:demography/sex",
        summarized_slot: "sex",
        studies: [
          {
            research_study: "palette:study_one",
            participant_count: 480,
          },
          {
            research_study: "palette:study_two",
            participant_count: 460,
          },
        ],
        values: [
          {
            id: "palette:demography/sex/FEMALE",
            summarized_slot: "sex",
            sex: "FEMALE",
            studies: [
              {
                research_study: "palette:study_one",
                participant_count: 230,
              },
              {
                research_study: "palette:study_two",
                participant_count: 250,
              },
            ],
          },
          {
            id: "palette:demography/sex/MALE",
            summarized_slot: "sex",
            sex: "MALE",
            studies: [
              {
                research_study: "palette:study_one",
                participant_count: 245,
              },
              {
                research_study: "palette:study_two",
                participant_count: 205,
              },
            ],
          },
        ],
      },
      {
        id: "palette:demography/race",
        summarized_slot: "race",
        studies: [
          {
            research_study: "palette:study_one",
            participant_count: 470,
          },
          {
            research_study: "palette:study_two",
            participant_count: 455,
          },
        ],
        values: [
          {
            id: "palette:demography/race/WHITE",
            summarized_slot: "race",
            race: ["WHITE"],
            studies: [
              {
                research_study: "palette:study_one",
                participant_count: 235,
              },
              {
                research_study: "palette:study_two",
                participant_count: 275,
              },
            ],
          },
          {
            id: "palette:demography/race/BLACK_OR_AFRICAN_AMERICAN",
            summarized_slot: "race",
            race: ["BLACK_OR_AFRICAN_AMERICAN"],
            studies: [
              {
                research_study: "palette:study_one",
                participant_count: 141,
              },
              {
                research_study: "palette:study_two",
                participant_count: 90,
              },
            ],
          },
          {
            id: "palette:demography/race/ASIAN",
            summarized_slot: "race",
            race: ["ASIAN"],
            studies: [
              {
                research_study: "palette:study_one",
                participant_count: 47,
              },
            ],
          },
          {
            id: "palette:demography/race/AMERICAN_INDIAN_OR_ALASKA_NATIVE",
            summarized_slot: "race",
            race: ["AMERICAN_INDIAN_OR_ALASKA_NATIVE"],
            studies: [
              {
                research_study: "palette:study_one",
                participant_count: 47,
              },
            ],
          },
          {
            id: "palette:demography/race/MIDDLE_EASTERN_OR_NORTH_AFRICAN",
            summarized_slot: "race",
            race: ["MIDDLE_EASTERN_OR_NORTH_AFRICAN"],
            studies: [
              {
                research_study: "palette:study_two",
                participant_count: 45,
              },
            ],
          },
          {
            id: "palette:demography/race/NATIVE_HAWAIIAN_OR_OTHER_PACIFIC_ISLANDER",
            summarized_slot: "race",
            race: ["NATIVE_HAWAIIAN_OR_OTHER_PACIFIC_ISLANDER"],
            studies: [
              {
                research_study: "palette:study_two",
                participant_count: 45,
              },
            ],
          },
        ],
      },
      {
        id: "palette:demography/ethnicity",
        summarized_slot: "ethnicity",
        studies: [
          {
            research_study: "palette:study_one",
            participant_count: 480,
          },
          {
            research_study: "palette:study_two",
            participant_count: 460,
          },
        ],
        values: [
          {
            id: "palette:demography/ethnicity/HISPANIC_OR_LATINO",
            summarized_slot: "ethnicity",
            ethnicity: "HISPANIC_OR_LATINO",
            studies: [
              {
                research_study: "palette:study_one",
                participant_count: 70,
              },
              {
                research_study: "palette:study_two",
                participant_count: 70,
              },
            ],
          },
          {
            id: "palette:demography/ethnicity/NOT_HISPANIC_OR_LATINO",
            summarized_slot: "ethnicity",
            ethnicity: "NOT_HISPANIC_OR_LATINO",
            studies: [
              {
                research_study: "palette:study_one",
                participant_count: 410,
              },
              {
                research_study: "palette:study_two",
                participant_count: 390,
              },
            ],
          },
        ],
      },
    ],
  },
};

/** t2dSummary with only the sex slot: race and ethnicity not reported. */
export const t2dSexOnlySummary: SummaryResponse = {
  ...t2dSummary,
  summary: {
    demographics: t2dSummary.summary.demographics?.filter(
      (d) => d.summarized_slot === "sex",
    ),
  },
};
