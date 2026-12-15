import { useQuery } from "@tanstack/react-query";
import { visualizationSummary } from "../mocks/SYNTHETIC.visualizations";
import { conceptOf, summaryFilter, type Criteria } from "./useCohortSummary";

/** Charts requested from search; the middleware returns a facet for each. */
export const VISUALIZATION_FOCUS = [
  "condition-top-20",
  "procedure-top-20",
  "diabetes-labs",
];

/**
 * Data for the fixed visualizations: the search query with the cohort filter
 * and VISUALIZATION_FOCUS. Resolves to synthetic data until search and its
 * visualization focus items are available.
 */
export const useVisualizationSummary = (criteria: Criteria) => {
  const include = criteria.include.map(conceptOf).sort();
  const exclude = criteria.exclude.map(conceptOf).sort();
  const filter = summaryFilter(include, exclude, criteria.match);

  return useQuery({
    queryKey: ["visualizationSummary", filter, VISUALIZATION_FOCUS],
    queryFn: async () => visualizationSummary,
    enabled: filter !== null,
  });
};
