import { SearchItem } from "../api/graphql/queries/resolveTerms";
import { SearchFilterInput } from "../api/graphql/schema";
import { ValueRefinementValue } from "../components/Refinement/ValueRefinement";
import { UNITS_BY_CONCEPT } from "../constants/measurementUnits";
import { Criteria } from "./criteria";
import { getSearchItemKey, sourceClassOf } from "./searchItem";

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
  const unit = r?.unit ?? (units.length === 1 ? units[0] : null);
  if (!r || r.op == null || r.value == null || !unit) return null;
  if (r.op === "between") {
    if (r.upperValue == null || r.upperValue < r.value) return null;
    return {
      measurement: {
        concept,
        operator: "BETWEEN",
        value: r.value,
        upperValue: r.upperValue,
        unit,
      },
    };
  }
  return { measurement: { concept, operator: OP[r.op], value: r.value, unit } };
};

// builds the filter for one selected concept
export const criterionNode = (
  item: SearchItem,
  selection: "INCLUDE" | "EXCLUDE",
  refinement: ValueRefinementValue | undefined,
): SearchFilterInput | null => {
  const concept = conceptOf(item);
  const cls = sourceClassOf(item);
  if (cls === null) return null;
  if (cls === "Condition") return { condition: { concept, selection } };

  if (cls === "MeasurementObservation") {
    const numeric = measurementNode(concept, refinement, unitsFor(item));
    if (numeric) return selection === "EXCLUDE" ? { not: numeric } : numeric;
  }
  return { event: { sourceClass: cls, concept, selection } };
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
