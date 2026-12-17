import { type SearchItem } from "../api/graphql/queries/resolveTerms";
import { type SearchClass } from "../api/graphql/schema";

// lookup table for BDC concept classes
const BDCHM_CLASS: Record<string, SearchClass> = {
  condition: "Condition",
  procedure: "Procedure",
  drugexposure: "DrugExposure",
  observation: "MeasurementObservation",
};

// lookup table for ontology terms, matched on their Biolink category
const BIOLINK_CLASS: Record<string, SearchClass> = {
  "biolink:ClinicalMeasurement": "MeasurementObservation",
};

// returns a string that identifies a search result
export function getSearchItemKey(item: SearchItem): string {
  return item.__typename === "BdcConcept"
    ? `BdcConcept:${item.conceptType}`
    : `Term:${item.id}`;
}

// returns the SearchClass shape for a search result
export const sourceClassOf = (item: SearchItem): SearchClass | null =>
  item.__typename === "BdcConcept"
    ? (BDCHM_CLASS[item.bdchmType?.toLowerCase() ?? ""] ?? null)
    : (BIOLINK_CLASS[item.category] ?? "Condition");

// checks if a concept is a measurement
export const isMeasurement = (item: SearchItem): boolean =>
  sourceClassOf(item) === "MeasurementObservation";
