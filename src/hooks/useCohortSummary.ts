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

/** Demo: always the authenticated (counting) route. Disabled until a concept is chosen. */
export const useCohortSummary = (criteria: Criteria) => {
  const endpoint = getQueryEndpoint("auth");
  const fetch = useFetch();

  const include = criteria.include.map(conceptOf).sort();
  const exclude = criteria.exclude.map(conceptOf).sort();
  const filter = searchFilter(include, exclude, criteria.match);

  return useQuery({
    queryKey: ["cohortSummary", endpoint, filter],
    queryFn: async ({ signal }) => {
      const data = await graphqlRequest<
        CohortSummaryData,
        CohortSummaryVariables
      >({
        fetch,
        endpoint,
        query: COHORT_SUMMARY_QUERY,
        variables: { filter },
        signal,
      });
      return data?.search ?? null;
    },
    enabled: filter !== null,
  });
};
