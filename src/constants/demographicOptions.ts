import type {
  Ethnicity,
  Race,
  Sex,
} from "../api/graphql/queries/cohortSummary";

// hardcoded options, middleware will supply these in the future
export const SEX_OPTIONS = {
  Female: "FEMALE",
  Male: "MALE",
  Unknown: "UNKNOWN",
} as const satisfies Record<string, Sex>;

export const RACE_OPTIONS = {
  "American Indian or Alaska Native": "AMERICAN_INDIAN_OR_ALASKA_NATIVE",
  Asian: "ASIAN",
  "Black or African American": "BLACK_OR_AFRICAN_AMERICAN",
  "Middle Eastern or North African": "MIDDLE_EASTERN_OR_NORTH_AFRICAN",
  "Native Hawaiian or Other Pacific Islander":
    "NATIVE_HAWAIIAN_OR_OTHER_PACIFIC_ISLANDER",
  White: "WHITE",
  "More than one race": "MORE_THAN_ONE_RACE",
  Unknown: "UNKNOWN",
} as const satisfies Record<string, Race>;

export const ETHNICITY_OPTIONS = {
  "Hispanic or Latino": "HISPANIC_OR_LATINO",
  "Not Hispanic or Latino": "NOT_HISPANIC_OR_LATINO",
} as const satisfies Record<string, Ethnicity>;

export const labelsOf = (table: Record<string, string>): string[] =>
  Object.keys(table);
