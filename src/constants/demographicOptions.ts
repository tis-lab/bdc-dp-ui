// hardcoded options, middleware will supply these in the future
// BDC-HM SexEnum / RaceEnum / EthnicityEnum CURIEs
export const SEX_OPTIONS: Record<string, string> = {
  Female: "OMOP:8532",
  Male: "OMOP:8507",
  Unknown: "OMOP:45877986",
};

export const RACE_OPTIONS: Record<string, string> = {
  "American Indian or Alaska Native": "OMOP:8657",
  Asian: "OMOP:8515",
  "Black or African American": "OMOP:8516",
  "Middle Eastern or North African": "OMOP:38003615",
  "Native Hawaiian or Other Pacific Islander": "OMOP:8557",
  White: "OMOP:8527",
  "More than one race": "OMOP:45880900",
  Unknown: "OMOP:45877986",
};

export const ETHNICITY_OPTIONS: Record<string, string> = {
  "Hispanic or Latino": "OMOP:38003563",
  "Not Hispanic or Latino": "OMOP:38003564",
};
