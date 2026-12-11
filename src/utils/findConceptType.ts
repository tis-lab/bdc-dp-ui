import { SearchClass } from "../api/graphql/queries/cohortSummary";
import type { SearchItem } from "../api/graphql/queries/resolveTerms";

const BDCHM_CLASS: Record<string, SearchClass> = {
  condition: "Condition",
  procedure: "Procedure",
  drugexposure: "DrugExposure",
  observation: "MeasurementObservation",
};

const BIOLINK_CLASS: Record<string, SearchClass> = {
  "biolink:ClinicalMeasurement": "MeasurementObservation",
};

export const sourceClassOf = (item: SearchItem): SearchClass | null =>
  item.__typename === "BdcConcept"
    ? (BDCHM_CLASS[item.bdchmType?.toLowerCase() ?? ""] ?? null)
    : (BIOLINK_CLASS[item.category] ?? "Condition");

export const isMeasurement = (item: SearchItem): boolean =>
  sourceClassOf(item) === "MeasurementObservation";
