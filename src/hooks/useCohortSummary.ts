import { useQuery } from "@tanstack/react-query";
import { graphqlRequest } from "../api/graphql/graphqlRequest";
import {
  COHORT_SUMMARY_QUERY,
  type CohortSummaryData,
  type CohortSummaryVariables,
} from "../api/graphql/queries/cohortSummary";
import { getQueryEndpoint } from "../api/queryEndpoint";
import { useFetch } from "../contexts/FetchContext";
import { ValueRefinementValue } from "../components/Refinement/ValueRefinement";
import { FilterValues } from "../utils/filters";
import { Criteria } from "../utils/criteria";
import {
  cohortFilter,
  conceptOf,
  hasPendingRefinement,
} from "../utils/criteriaToSearch";
import { sortByCodePoint } from "../utils/sort";
import { useAuth } from "../contexts/AuthContext";
/**
 * For migrating to other environment, remove the above line and add this line:
 * import { useAuth } from "@nhlbi/bdcp-frontend";
 */

export const useCohortSummary = (
  criteria: Criteria,
  filters: FilterValues = {},
  refinements: Record<string, ValueRefinementValue> = {},
) => {
  const { isAuthenticated } = useAuth();
  const endpoint = getQueryEndpoint(isAuthenticated ? "auth" : "open");
  const fetch = useFetch();

  const filter = cohortFilter(criteria, filters, refinements);

  // Selected-concept snapshot: summarize only what the user included (max 20).
  const focus = [...new Set(criteria.include.map(conceptOf))]
    .sort(sortByCodePoint)
    .slice(0, 20);

  const onHold = hasPendingRefinement(criteria, refinements);

  const result = useQuery({
    queryKey: ["cohortSummary", endpoint, onHold ? "on-hold" : filter, focus],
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
    enabled: filter !== null && !onHold,
    placeholderData: (previous) => (onHold ? previous : undefined),
  });

  return { ...result, onHold };
};
