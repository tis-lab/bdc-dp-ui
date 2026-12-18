import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient } from "@tanstack/react-query";
import {
  useVisualizationSummary,
  VISUALIZATION_FOCUS,
} from "./useVisualizationSummary";
import { COHORT_VISUALIZATION_QUERY } from "../api/graphql/queries/cohortSummary";
import type { SearchItem } from "../api/graphql/queries/resolveTerms";
import { AUTH_ENDPOINT, createWrapper } from "../test/createWrapper";
import type { Criteria } from "../utils/criteria";
import { getSearchItemKey } from "../utils/searchItem";
import {
  DEFAULT_VALUE_REFINEMENT,
  type ValueRefinementValue,
} from "../components/Refinement/ValueRefinement";
import { visualizationOf } from "../test/fixtures";

let client: QueryClient;
let wrapper: ReturnType<typeof createWrapper>["wrapper"];
beforeEach(() => {
  jest.restoreAllMocks();
  ({ client, wrapper } = createWrapper());
});
afterEach(() => client.clear());

// ---------- Fixtures ----------

const term = (id: string, category = "biolink:Disease"): SearchItem => ({
  __typename: "Term",
  id,
  label: id,
  category,
  description: null,
  synonyms: null,
  bdc: { studyCount: 0, studies: [], variableNames: [] },
});

const diabetes = term("MONDO:0005148");
const glucose = term("OMOP:4156660", "biolink:ClinicalMeasurement");

const none: Criteria = { include: [], exclude: [], match: "all" };
const t2d: Criteria = { include: [diabetes], exclude: [], match: "all" };

type Refinements = Record<string, ValueRefinementValue>;

const visualization = visualizationOf();

// ---------- Helpers ----------

const mockResponse = (body: unknown) =>
  jest
    .spyOn(globalThis, "fetch")
    .mockImplementation(
      async () => new Response(JSON.stringify(body), { status: 200 }),
    );

const sentBody = (fetchSpy: ReturnType<typeof mockResponse>, call = 0) =>
  JSON.parse(fetchSpy.mock.calls[call][1]?.body as string);

// ----------------------------------------------------------------------

describe("useVisualizationSummary", () => {
  it("does not run without criteria", () => {
    const fetchSpy = jest.spyOn(globalThis, "fetch");
    const { result } = renderHook(() => useVisualizationSummary(none, {}, {}), {
      wrapper,
    });

    expect(result.current.fetchStatus).toBe("idle");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("sends the cohort filter with the visualization focus", async () => {
    const fetchSpy = mockResponse({ data: { search: visualization } });
    const { result } = renderHook(
      () =>
        useVisualizationSummary(
          t2d,
          { sex: { mode: "include", values: ["Female"] } },
          {},
        ),
      { wrapper },
    );
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe(AUTH_ENDPOINT);
    expect(init?.method).toBe("POST");
    expect(sentBody(fetchSpy)).toEqual({
      query: COHORT_VISUALIZATION_QUERY,
      variables: {
        filter: {
          and: [
            { condition: { concept: "MONDO:0005148" } },
            { sex: ["FEMALE"] },
          ],
        },
        focus: VISUALIZATION_FOCUS,
      },
    });
  });

  it("returns the search result", async () => {
    mockResponse({ data: { search: visualization } });
    const { result } = renderHook(() => useVisualizationSummary(t2d, {}, {}), {
      wrapper,
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data).toEqual(visualization);
    expect(result.current.onHold).toBe(false);
  });

  it("resolves to null when the API has no result", async () => {
    mockResponse({ data: { search: null } });
    const { result } = renderHook(() => useVisualizationSummary(t2d, {}, {}), {
      wrapper,
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data).toBeNull();
  });

  it("holds the query while a range is invalid, then asks once it is fixed", async () => {
    const fetchSpy = mockResponse({ data: { search: visualization } });
    const withGlucose: Criteria = { ...none, include: [glucose] };
    const between = (value: number, upperValue: number): Refinements => ({
      [getSearchItemKey(glucose)]: {
        ...DEFAULT_VALUE_REFINEMENT,
        op: "between",
        value,
        upperValue,
      },
    });
    const { result, rerender } = renderHook(
      ({ refinements }: { refinements: Refinements }) =>
        useVisualizationSummary(withGlucose, {}, refinements),
      { wrapper, initialProps: { refinements: between(200, 100) } },
    );
    expect(result.current.onHold).toBe(true);
    expect(fetchSpy).not.toHaveBeenCalled();

    rerender({ refinements: between(100, 200) });

    await waitFor(() => expect(fetchSpy).toHaveBeenCalledTimes(1));
    expect(result.current.onHold).toBe(false);
  });
});
