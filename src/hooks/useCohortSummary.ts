import { useQuery } from "@tanstack/react-query";
import { graphqlRequest } from "../api/graphql/graphqlRequest";
import { type SearchItem } from "../api/graphql/queries/resolveTerms";
import {
  COHORT_SUMMARY_QUERY,
  type CohortSummaryData,
  type CohortSummaryVariables,
} from "../api/graphql/queries/cohortSummary";
import { getQueryEndpoint } from "../api/queryEndpoint";
import { useFetch } from "../contexts/FetchContext";
import { FilterValues } from "../components/AdditionalFilters/AdditionalFilters";
import { ValueRefinementValue } from "../components/Refinement/ValueRefinement";
import { sourceClassOf } from "../utils/findConceptType";
import { filtersToSearch } from "../utils/filtersToSearch";
import { SearchFilterInput } from "../api/graphql/schema";
import { getSearchItemKey } from "../utils/getSearchItemKey";

export type CriteriaKind = "include" | "exclude";
export type CriteriaMatch = "all" | "any";

export interface Criteria {
  include: SearchItem[];
  exclude: SearchItem[];
  match: CriteriaMatch;
}

const OP = {
  eq: "EQ",
  gt: "GT",
  gte: "GTE",
  lt: "LT",
  lte: "LTE",
  between: "BETWEEN",
} as const;

// mapping of units to measurement concepts used by synthetic data, should be provided later by middleware
const UNITS_BY_CONCEPT: Record<string, string[]> = {
  "OMOP:3000905": ["10*3/uL"],
  "OMOP:3007070": ["mg/dL"],
  "OMOP:3013682": ["mg/dL"],
  "OMOP:3025315": ["kg"],
  "OMOP:3036277": ["cm"],
  "OMOP:3038553": ["kg/m2"],
  "OMOP:4156660": ["mg/dL"],
  "OMOP:4184637": ["%"],
};

export const unitsFor = (item: SearchItem): string[] =>
  UNITS_BY_CONCEPT[conceptOf(item)] ?? [];

const conceptOf = (item: SearchItem) =>
  item.__typename === "Term" ? item.id : item.conceptType;

/** Groups two or more nodes; returns one node as-is, null for none. */
const group = (
  op: "and" | "or",
  nodes: SearchFilterInput[],
): SearchFilterInput | null => {
  if (nodes.length === 0) return null;
  if (nodes.length === 1) return nodes[0];
  const [first, ...rest] = nodes;
  return op === "and" ? { and: [first, ...rest] } : { or: [first, ...rest] };
};

const measurementNode = (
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

const criterionNode = (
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

/** Includes combined by `match`, excludes ANDed; null when empty. */
export const searchFilter = (
  criteria: Criteria,
  refinements: Record<string, ValueRefinementValue>,
): SearchFilterInput | null => {
  const nodes = (items: SearchItem[], kind: "INCLUDE" | "EXCLUDE") =>
    sorted(items)
      .map((item) =>
        criterionNode(item, kind, refinements[getSearchItemKey(item)]),
      )
      .filter((n): n is SearchFilterInput => n !== null);

  const sorted = (items: SearchItem[]) =>
    [...items].sort((a, b) =>
      getSearchItemKey(a).localeCompare(getSearchItemKey(b)),
    );

  const included = group(
    criteria.match === "any" ? "or" : "and",
    nodes(criteria.include, "INCLUDE"),
  );
  return group("and", [
    ...(included ? [included] : []),
    ...nodes(criteria.exclude, "EXCLUDE"),
  ]);
};

/** CURIEs only: BdcConcept.conceptType is a class name, not an ID the API accepts. */
const termIds = (items: SearchItem[]): string[] =>
  items.flatMap((i) => (i.__typename === "Term" ? [i.id] : []));

export const useCohortSummary = (
  criteria: Criteria,
  filters: FilterValues = {},
  refinements: Record<string, ValueRefinementValue> = {},
) => {
  const endpoint = getQueryEndpoint("auth");
  const fetch = useFetch();

  const concepts = searchFilter(criteria, refinements);
  const demographics = filtersToSearch(filters);
  const filter =
    concepts === null ? null : group("and", [concepts, ...demographics]);

  // Selected-concept snapshot: summarize only what the user included (max 20).
  const focus = [...new Set(criteria.include.map(conceptOf))]
    .sort()
    .slice(0, 20);

  return useQuery({
    queryKey: ["cohortSummary", endpoint, filter, focus],
    queryFn: async ({ signal }) => {
      const data = await graphqlRequest<
        CohortSummaryData,
        CohortSummaryVariables
      >({
        fetch,
        endpoint,
        query: COHORT_SUMMARY_QUERY,
        variables: { filter, focus },
        signal,
      });
      return data?.search ?? null;
    },
    enabled: filter !== null,
  });
};
