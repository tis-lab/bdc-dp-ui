import { useQuery } from "@tanstack/react-query";
import { graphqlRequest } from "../api/graphql/graphqlRequest";
import {
  COHORT_VISUALIZATION_QUERY,
  type CohortSummaryVariables,
  type CohortVisualizationData,
} from "../api/graphql/queries/cohortSummary";
import { getQueryEndpoint } from "../api/queryEndpoint";
import { type ValueRefinementValue } from "../components/Refinement/ValueRefinement";
import { useFetch } from "../contexts/FetchContext";
import { type Criteria } from "../utils/criteria";
import {
  cohortExpression,
  hasPendingRefinement,
} from "../utils/criteriaToSearch";
import { type FilterValues } from "../utils/filters";

/** Charts requested from search; the middleware returns a facet for each. */
export const VISUALIZATION_FOCUS = [
  "condition-top-20",
  "procedure-top-20",
  "diabetes-labs",
];

/**
 * Facets for the fixed visualizations: the cohort's search filter with
 * VISUALIZATION_FOCUS. Held, like the snapshot, while a value refinement is
 * unfinished or invalid.
 */
export const useVisualizationSummary = (
  criteria: Criteria,
  filters: FilterValues,
  refinements: Record<string, ValueRefinementValue>,
) => {
  const endpoint = getQueryEndpoint("auth");
  const fetch = useFetch();

  const filter = cohortExpression(criteria, filters, refinements);
  const onHold = hasPendingRefinement(criteria, refinements);

  const result = useQuery({
    queryKey: ["visualizationSummary", endpoint, filter, VISUALIZATION_FOCUS],
    queryFn: async ({ signal }) => {
      const data = await graphqlRequest<
        CohortVisualizationData,
        CohortSummaryVariables
      >({
        fetch,
        endpoint,
        query: COHORT_VISUALIZATION_QUERY,
        variables: { filter, focus: VISUALIZATION_FOCUS },
        signal,
      });
      return data?.search ?? null;
    },
    enabled: filter !== null && !onHold,
  });

  return { ...result, onHold };
};
