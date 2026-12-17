import { useQuery } from "@tanstack/react-query";
import { graphqlRequest } from "../api/graphql/graphqlRequest";
import {
  AVAILABLE_PARTICIPANTS_QUERY,
  type AvailableParticipantsData,
} from "../api/graphql/queries/cohortSummary";
import { getQueryEndpoint } from "../api/queryEndpoint";
import { useFetch } from "../contexts/FetchContext";

/**
 * Page-load total from the published overview. Stays on /open: with filter null,
 * /auth returns the same published row, so it gains nothing.
 * Null when the total isn't REPORTED (withheld or below threshold); never 0.
 */
export const useAvailableParticipants = () => {
  const endpoint = getQueryEndpoint("open");
  const fetch = useFetch();

  return useQuery({
    queryKey: ["availableParticipants", endpoint],
    queryFn: async ({ signal }) => {
      const data = await graphqlRequest<
        AvailableParticipantsData,
        { filter: null }
      >({
        fetch,
        endpoint,
        query: AVAILABLE_PARTICIPANTS_QUERY,
        variables: { filter: null },
        signal,
      });
      const search = data?.search;
      if (
        search?.count_status !== "REPORTED" ||
        search.participant_count == null
      ) {
        return null;
      }
      return { count: search.participant_count, mode: search.count_mode };
    },
    staleTime: Infinity,
  });
};
