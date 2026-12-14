import type {
  AvailableParticipantsData,
  CohortSummaryResult,
} from "../api/graphql/queries/cohortSummary";
import type { SearchFilterInput } from "../api/graphql/schema";
import { AUTH_ENDPOINT, OPEN_ENDPOINT } from "./createWrapper";
import { summaryOf } from "./fixtures";

/**
 * A fake cohort API for page tests. The open endpoint answers the page-load
 * total; the auth endpoint answers the cohort summary for the sent filter.
 */

/** Participants available on page load. */
export const AVAILABLE_COUNT = 2000;

const availableTotal: AvailableParticipantsData["search"] = {
  count_mode: "EXACT",
  count_status: "REPORTED",
  participant_count: AVAILABLE_COUNT,
};

type SummaryFor = (filter: SearchFilterInput) => CohortSummaryResult | null;

/** A fixed cohort per filter shape: AND 450, OR 1,200, anything else 940. */
const defaultSummaryFor: SummaryFor = (filter) =>
  summaryOf({
    participant_count: "and" in filter ? 450 : "or" in filter ? 1200 : 940,
  });

export const mockCohortApi = (summaryFor: SummaryFor = defaultSummaryFor) =>
  jest.spyOn(globalThis, "fetch").mockImplementation(async (url, init) => {
    const { variables } = JSON.parse(init?.body as string);
    const search =
      url === OPEN_ENDPOINT ? availableTotal : summaryFor(variables.filter);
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
