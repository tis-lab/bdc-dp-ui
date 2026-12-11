import { useQuery } from "@tanstack/react-query";
import { graphqlRequest } from "../api/graphql/graphqlRequest";
import type { SearchItem } from "../api/graphql/queries/resolveTerms";
import {
  COHORT_SUMMARY_QUERY,
  type CohortSummaryData,
  type CohortSummaryVariables,
  type SearchFilterInput,
} from "../api/graphql/queries/cohortSummary";
import { getQueryEndpoint } from "../api/queryEndpoint";
import { useFetch } from "../contexts/FetchContext";
import { filtersToSearch } from "../utils/filtersToSearch";
import { FilterValues } from "../components/AdditionalFilters/AdditionalFilters";

export type CriteriaKind = "include" | "exclude";
export type CriteriaMatch = "all" | "any";

export interface Criteria {
  include: SearchItem[];
  exclude: SearchItem[];
  match: CriteriaMatch;
}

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

const condition = (
  concept: string,
  selection: "INCLUDE" | "EXCLUDE",
): SearchFilterInput => ({ condition: { concept, selection } });

/** Includes combined by `match`, excludes ANDed; null when empty. */
export const searchFilter = (
  include: string[],
  exclude: string[],
  match: CriteriaMatch,
): SearchFilterInput | null => {
  const included = group(
    match === "any" ? "or" : "and",
    include.map((c) => condition(c, "INCLUDE")),
  );
  return group("and", [
    ...(included ? [included] : []),
    ...exclude.map((c) => condition(c, "EXCLUDE")),
  ]);
};

/** CURIEs only: BdcConcept.conceptType is a class name, not an ID the API accepts. */
const termIds = (items: SearchItem[]): string[] =>
  items.flatMap((i) => (i.__typename === "Term" ? [i.id] : []));

export const useCohortSummary = (
  criteria: Criteria,
  filters: FilterValues = {},
) => {
  const endpoint = getQueryEndpoint("auth");
  const fetch = useFetch();

  const include = criteria.include.map(conceptOf).sort();
  const exclude = criteria.exclude.map(conceptOf).sort();
  const concepts = searchFilter(include, exclude, criteria.match);
  const refinements = filtersToSearch(filters);
  const filter =
    concepts === null ? null : group("and", [concepts, ...refinements]);

  // Selected-concept snapshot: summarize only what the user included (max 20).
  const focus = termIds(criteria.include).sort().slice(0, 20);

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
