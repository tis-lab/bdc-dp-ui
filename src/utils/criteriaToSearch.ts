import { SearchItem } from "../api/graphql/queries/resolveTerms";
import {
  CohortExpressionInput,
  CriteriaNode,
  CriterionInput,
  ValueRangeInput,
} from "../api/graphql/schema";
import {
  refinementState,
  ValueOp,
  ValueRefinementValue,
} from "../components/Refinement/ValueRefinement";
import { UNITS_BY_CONCEPT } from "../constants/measurementUnits";
import { Criteria } from "./criteria";
import { FilterValues } from "./filters";
import { filtersToCriteria } from "./filtersToSearch";
import { getSearchItemKey, isMeasurement, sourceClassOf } from "./searchItem";

// status sent on every event criterion; matches the current API's default
const STATUS = ["PRESENT"] as const;

// a UI comparison as value-range bounds (unit added by the caller)
const BOUNDS: Record<
  Exclude<ValueOp, "between">,
  (v: number) => Omit<ValueRangeInput, "unit">
> = {
  eq: (v) => ({ gte: v, lte: v }),
  gt: (v) => ({ gt: v }),
  gte: (v) => ({ gte: v }),
  lt: (v) => ({ lt: v }),
  lte: (v) => ({ lte: v }),
};

// returns the concept's CURIE for harmonized and non-harmonized concepts
export const conceptOf = (item: SearchItem) =>
  item.__typename === "Term" ? item.id : item.conceptType;

// returns the units a measurement cna be filtered in
export const unitsFor = (item: SearchItem): string[] =>
  UNITS_BY_CONCEPT[conceptOf(item)] ?? [];

// joins nodes with all/any; one node stands alone, none gives null
export const group = (
  op: "all" | "any",
  nodes: CriteriaNode[],
): CriteriaNode | null => {
  if (nodes.length === 0) return null;
  if (nodes.length === 1) return nodes[0];
  const [first, ...rest] = nodes;
  return { group: { [op]: [first, ...rest] } };
};

// the value range for a finished measurement refinement, else null
export const valueRange = (
  r: ValueRefinementValue | undefined,
  units: string[],
): ValueRangeInput | null => {
  if (!r || refinementState(r, units) !== "complete") return null;
  const unit = r.unit ?? units[0];
  const { op, value, upperValue } = r;
  if (op == null || value == null || unit == null) return null;
  if (op === "between")
    return upperValue == null ? null : { gte: value, lte: upperValue, unit };
  return { ...BOUNDS[op](value), unit };
};

// the criterion one concept matches; where it goes (all/any/none) is the caller's choice
export const criterionNode = (
  item: SearchItem,
  refinement: ValueRefinementValue | undefined,
): CriteriaNode | null => {
  const concept = conceptOf(item);
  const c = (criterion: CriterionInput): CriteriaNode => ({ criterion });
  switch (sourceClassOf(item)) {
    case "Condition":
      return c({
        criterion_type: "ConditionCriterion",
        concept,
        status: [...STATUS],
      });
    case "Procedure":
      return c({
        criterion_type: "ProcedureCriterion",
        concept,
        status: [...STATUS],
      });
    case "DrugExposure":
      return c({
        criterion_type: "DrugExposureCriterion",
        concept,
        status: [...STATUS],
      });
    case "MeasurementObservation": {
      const value = valueRange(refinement, unitsFor(item));
      return c({
        criterion_type: "MeasurementObservationCriterion",
        concept,
        ...(value && { value }),
      });
    }
    default:
      return null;
  }
};

// the cohort's criteria: included concepts (all or any) and demographics,
// with exclusions in none. Null until a concept is selected.
export const cohortCriteria = (
  criteria: Criteria,
  filters: FilterValues,
  refinements: Record<string, ValueRefinementValue>,
): CriteriaNode | null => {
  const nodes = (items: SearchItem[]) =>
    [...items]
      .sort((a, b) => getSearchItemKey(a).localeCompare(getSearchItemKey(b)))
      .map((item) => criterionNode(item, refinements[getSearchItemKey(item)]))
      .filter((n): n is CriteriaNode => n !== null);

  const included = nodes(criteria.include);
  const excluded = nodes(criteria.exclude);
  if (included.length === 0 && excluded.length === 0) return null;

  const demo = filtersToCriteria(filters);
  const anyOf = criteria.match === "any" ? group("any", included) : null;
  const all = [
    ...(criteria.match === "any" ? (anyOf ? [anyOf] : []) : included),
    ...demo.include,
  ];
  const none = [...excluded, ...demo.exclude];

  if (none.length === 0) return group("all", all);
  const [n0, ...nRest] = none;
  return {
    group: {
      ...(all.length > 0 && {
        all: [all[0], ...all.slice(1)] as [CriteriaNode, ...CriteriaNode[]],
      }),
      none: [n0, ...nRest],
    },
  };
};

// the full expression sent to search; null until there are criteria
export const cohortExpression = (
  criteria: Criteria,
  filters: FilterValues,
  refinements: Record<string, ValueRefinementValue>,
): CohortExpressionInput | null => {
  const c = cohortCriteria(criteria, filters, refinements);
  return c ? { criteria: c } : null;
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
