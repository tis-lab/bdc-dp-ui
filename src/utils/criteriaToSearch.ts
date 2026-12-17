import { SearchItem } from "../api/graphql/queries/resolveTerms";
import { SearchFilterInput } from "../api/graphql/schema";
import {
  refinementState,
  ValueRefinementValue,
} from "../components/Refinement/ValueRefinement";
import { UNITS_BY_CONCEPT } from "../constants/measurementUnits";
import { Criteria } from "./criteria";
import { FilterValues } from "./filters";
import { filtersToSearch } from "./filtersToSearch";
import { getSearchItemKey, isMeasurement, sourceClassOf } from "./searchItem";

// maps the UI's comparison operator names to the API's
const OP = {
  eq: "EQ",
  gt: "GT",
  gte: "GTE",
  lt: "LT",
  lte: "LTE",
  between: "BETWEEN",
} as const;

// returns the concept's CURIE for harmonized and non-harmonized concepts
export const conceptOf = (item: SearchItem) =>
  item.__typename === "Term" ? item.id : item.conceptType;

// returns the units a measurement cna be filtered in
export const unitsFor = (item: SearchItem): string[] =>
  UNITS_BY_CONCEPT[conceptOf(item)] ?? [];

// combines filters with and/or
export const group = (
  op: "and" | "or",
  nodes: SearchFilterInput[],
): SearchFilterInput | null => {
  if (nodes.length === 0) return null;
  if (nodes.length === 1) return nodes[0];
  const [first, ...rest] = nodes;
  return op === "and" ? { and: [first, ...rest] } : { or: [first, ...rest] };
};

// builds a value filter for a measurement concept
export const measurementNode = (
  concept: string,
  r: ValueRefinementValue | undefined,
  units: string[],
): SearchFilterInput | null => {
  if (!r || refinementState(r, units) !== "complete") return null;
  const unit = r.unit ?? units[0];
  const { op, value, upperValue } = r;
  // Already ruled out by "complete"; repeated so TypeScript can narrow.
  if (op == null || value == null || unit == null) return null;
  if (op === "between") {
    if (upperValue == null) return null;
    return {
      measurement: { concept, operator: "BETWEEN", value, upperValue, unit },
    };
  }
  return { measurement: { concept, operator: OP[op], value, unit } };
};

// builds the filter one concept matches, before inclusion or exclusion
const matchNode = (
  item: SearchItem,
  refinement: ValueRefinementValue | undefined,
): SearchFilterInput | null => {
  const concept = conceptOf(item);
  const cls = sourceClassOf(item);
  if (cls === null) return null;
  if (cls === "Condition") return { condition: { concept } };

  if (cls === "MeasurementObservation") {
    const numeric = measurementNode(concept, refinement, unitsFor(item));
    if (numeric) return numeric;
  }
  return { event: { sourceClass: cls, concept } };
};

// builds the filter for one selected concept; an exclusion is the match
// wrapped in not, the same for every kind of concept
export const criterionNode = (
  item: SearchItem,
  selection: "INCLUDE" | "EXCLUDE",
  refinement: ValueRefinementValue | undefined,
): SearchFilterInput | null => {
  const node = matchNode(item, refinement);
  if (node === null) return null;
  return selection === "EXCLUDE" ? { not: node } : node;
};

// builds the entire SearchFilterInput to feed to search API
export const searchFilter = (
  criteria: Criteria,
  refinements: Record<string, ValueRefinementValue>,
): SearchFilterInput | null => {
  const sorted = (items: SearchItem[]) =>
    [...items].sort((a, b) =>
      getSearchItemKey(a).localeCompare(getSearchItemKey(b)),
    );

  const nodes = (items: SearchItem[], kind: "INCLUDE" | "EXCLUDE") =>
    sorted(items)
      .map((item) =>
        criterionNode(item, kind, refinements[getSearchItemKey(item)]),
      )
      .filter((n): n is SearchFilterInput => n !== null);

  const included = group(
    criteria.match === "any" ? "or" : "and",
    nodes(criteria.include, "INCLUDE"),
  );
  return group("and", [
    ...(included ? [included] : []),
    ...nodes(criteria.exclude, "EXCLUDE"),
  ]);
};

// the cohort's concepts ANDed with its demographic filters; null until a
// concept is selected
export const cohortFilter = (
  criteria: Criteria,
  filters: FilterValues,
  refinements: Record<string, ValueRefinementValue>,
): SearchFilterInput | null => {
  const concepts = searchFilter(criteria, refinements);
  return concepts === null
    ? null
    : group("and", [concepts, ...filtersToSearch(filters)]);
};

// true while any measurement row is started but not finished, or invalid:
// the summary waits rather than run a query that differs from the screen
export const hasPendingRefinement = (
  criteria: Criteria,
  refinements: Record<string, ValueRefinementValue>,
): boolean =>
  [...criteria.include, ...criteria.exclude].some((item) => {
    if (!isMeasurement(item)) return false;
    const state = refinementState(
      refinements[getSearchItemKey(item)],
      unitsFor(item),
    );
    return state === "incomplete" || state === "invalid";
  });
