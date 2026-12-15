import { useQuery } from "@tanstack/react-query";
import { visualizationSummary } from "../mocks/SYNTHETIC.visualizations";
import { conceptOf, summaryFilter, type Criteria } from "./useCohortSummary";

/**
 * Data for the fixed visualizations. Resolves to synthetic data until the
 * middleware returns conditions, procedures and measurements; the request
 * shape for it is not settled.
 */
export const useVisualizationSummary = (criteria: Criteria) => {
  const include = criteria.include.map(conceptOf).sort();
  const exclude = criteria.exclude.map(conceptOf).sort();
  const filter = summaryFilter(include, exclude, criteria.match);

  return useQuery({
    queryKey: ["visualizationSummary", filter],
    queryFn: async () => visualizationSummary,
    enabled: filter !== null,
  });
};
