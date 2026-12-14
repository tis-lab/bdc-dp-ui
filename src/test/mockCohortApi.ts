import type { CohortSummaryResult } from "../api/graphql/queries/cohortSummary";
import type { SearchFilterInput } from "../api/graphql/schema";
import { getQueryEndpoint } from "../api/queryEndpoint";

/**
 * A fake cohort API for page tests. The open endpoint answers the page-load
 * total; the auth endpoint answers the cohort summary for the sent filter.
 */

export const OPEN_ENDPOINT = getQueryEndpoint("open");
export const AUTH_ENDPOINT = getQueryEndpoint("auth");

/** Participants available on page load. */
export const AVAILABLE_COUNT = 2000;

/** A response shaped exactly like COHORT_SUMMARY_QUERY's result. */
export const summaryOf = (
  participant_count: number,
  studyCount = 2,
): CohortSummaryResult => ({
  release: "example-release",
  min_count: 10,
  suppressed_study_count: 0,
  participant_count,
  count_mode: "EXACT",
  count_status: "REPORTED",
  studies: Array.from({ length: studyCount }, (_, i) => ({
    research_study: `palette:study_${i}`,
  })),
  summary: { demographics: [] },
});

/** A fixed cohort per filter shape: AND 450, OR 1,200, anything else 940. */
export const defaultSummaryFor = (
  filter: SearchFilterInput,
): CohortSummaryResult =>
  "and" in filter
    ? summaryOf(450)
    : "or" in filter
      ? summaryOf(1200)
      : summaryOf(940);

export const mockCohortApi = (
  summaryFor: (filter: SearchFilterInput) => CohortSummaryResult | null = defaultSummaryFor,
) =>
  jest.spyOn(globalThis, "fetch").mockImplementation(async (url, init) => {
    const { variables } = JSON.parse(init?.body as string);
    const search =
      url === OPEN_ENDPOINT
        ? {
            count_mode: "EXACT",
            count_status: "REPORTED",
            participant_count: AVAILABLE_COUNT,
          }
        : summaryFor(variables.filter);
    return new Response(JSON.stringify({ data: { search } }), { status: 200 });
  });

export interface SentRequest {
  url: string;
  query: string;
  variables: { filter: SearchFilterInput | null; focus?: string[] };
}

/** Every request sent so far, oldest first. */
export const sentRequests = (): SentRequest[] =>
  jest.mocked(globalThis.fetch).mock.calls.map(([url, init]) => ({
    url: String(url),
    ...JSON.parse(init?.body as string),
  }));

/** Summary requests only (the auth endpoint), oldest first. */
export const summaryRequests = () =>
  sentRequests().filter((r) => r.url === AUTH_ENDPOINT);

/** Makes every request fail with an HTTP 500. */
export const failCohortApi = () =>
  jest
    .mocked(globalThis.fetch)
    .mockImplementation(async () => new Response("", { status: 500 }));
