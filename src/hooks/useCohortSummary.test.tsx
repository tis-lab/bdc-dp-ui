import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient } from "@tanstack/react-query";
import { useCohortSummary } from "./useCohortSummary";
import { COHORT_SUMMARY_QUERY } from "../api/graphql/queries/cohortSummary";
import type { SearchItem } from "../api/graphql/queries/resolveTerms";
import { AUTH_ENDPOINT, createWrapper } from "../test/createWrapper";
import type { Criteria } from "../utils/criteria";
import type { FilterValues } from "../utils/filters";
import { getSearchItemKey } from "../utils/searchItem";
import {
  DEFAULT_VALUE_REFINEMENT,
  ValueRefinementValue,
} from "../components/Refinement/ValueRefinement";
import { summaryOf } from "../test/fixtures";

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
const hypertension = term("HP:0000822");
const asthma = term("MONDO:0004979");
const glucose = term("OMOP:4156660", "biolink:ClinicalMeasurement");

const none: Criteria = { include: [], exclude: [], match: "all" };
const t2d: Criteria = { include: [diabetes], exclude: [], match: "all" };

const included = (concept: string) => ({
  condition: { concept },
});
const excluded = (concept: string) => ({
  not: { condition: { concept } },
});

type Refinements = Record<string, ValueRefinementValue>;

/** A response shaped exactly like COHORT_SUMMARY_QUERY's result. */
const summary = summaryOf();

// ---------- Helpers ----------

const mockResponse = (body: unknown) =>
  jest
    .spyOn(globalThis, "fetch")
    .mockImplementation(
      async () => new Response(JSON.stringify(body), { status: 200 }),
    );

const sentBody = (fetchSpy: ReturnType<typeof mockResponse>, call = 0) =>
  JSON.parse(fetchSpy.mock.calls[call][1]?.body as string);

const renderSummary = async (
  criteria: Criteria,
  filters?: FilterValues,
  refinements?: Parameters<typeof useCohortSummary>[2],
) => {
  const fetchSpy = mockResponse({ data: { search: summary } });
  const hook = renderHook(
    () => useCohortSummary(criteria, filters, refinements),
    { wrapper },
  );
  await waitFor(() => expect(hook.result.current.isSuccess).toBe(true));
  return { ...hook, fetchSpy };
};

// ----------------------------------------------------------------------

describe("useCohortSummary", () => {
  describe("when it runs", () => {
    it("does not run without criteria", () => {
      const fetchSpy = jest.spyOn(globalThis, "fetch");
      const { result } = renderHook(() => useCohortSummary(none), {
        wrapper,
      });

      expect(result.current.fetchStatus).toBe("idle");
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it("does not run on demographic filters alone", () => {
      const fetchSpy = jest.spyOn(globalThis, "fetch");
      const { result } = renderHook(
        () =>
          useCohortSummary(none, {
            sex: { mode: "include", values: ["Female"] },
          }),
        { wrapper },
      );

      expect(result.current.fetchStatus).toBe("idle");
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it("does not run when every criterion is left out", () => {
      const fetchSpy = jest.spyOn(globalThis, "fetch");
      const unknown: SearchItem = {
        __typename: "BdcConcept",
        conceptType: "bdc:specimen",
        displayLabel: "Specimen",
        bdchmType: "specimen",
        studyCount: 0,
        studies: [],
      };
      const { result } = renderHook(
        () => useCohortSummary({ ...none, include: [unknown] }),
        { wrapper },
      );

      expect(result.current.fetchStatus).toBe("idle");
      expect(fetchSpy).not.toHaveBeenCalled();
    });
  });

  describe("request", () => {
    it("sends the summary query to the authenticated endpoint", async () => {
      const { fetchSpy } = await renderSummary(t2d);

      const [url, init] = fetchSpy.mock.calls[0];
      expect(url).toBe(AUTH_ENDPOINT);
      expect(init?.method).toBe("POST");
      expect(sentBody(fetchSpy)).toEqual({
        query: COHORT_SUMMARY_QUERY,
        variables: {
          filter: included("MONDO:0005148"),
          focus: ["MONDO:0005148"],
        },
      });
    });

    it("sends a BDC concept's code", async () => {
      const { fetchSpy } = await renderSummary({
        ...none,
        include: [
          {
            __typename: "BdcConcept",
            conceptType: "MONDO:0005044",
            displayLabel: "Hypertension",
            bdchmType: "condition",
            studyCount: 10,
            studies: [],
          },
        ],
      });

      expect(sentBody(fetchSpy).variables.filter).toEqual(
        included("MONDO:0005044"),
      );
    });

    it("sends includes and excludes together", async () => {
      const { fetchSpy } = await renderSummary({
        include: [diabetes, hypertension],
        exclude: [asthma],
        match: "all",
      });

      expect(sentBody(fetchSpy).variables.filter).toEqual({
        and: [
          { and: [included("HP:0000822"), included("MONDO:0005148")] },
          excluded("MONDO:0004979"),
        ],
      });
    });

    it("ands demographic filters onto the concept criteria", async () => {
      const { fetchSpy } = await renderSummary(t2d, {
        sex: { mode: "include", values: ["Female"] },
        age: { op: "gte", min: 65, max: null },
      });

      expect(sentBody(fetchSpy).variables.filter).toEqual({
        and: [
          included("MONDO:0005148"),
          { age: { gteDays: 65 * 365 } },
          { sex: ["FEMALE"] },
        ],
      });
    });

    it("sends a measurement's refinement as a value filter", async () => {
      const { fetchSpy } = await renderSummary(
        { ...none, include: [glucose] },
        {},
        {
          [getSearchItemKey(glucose)]: {
            ...DEFAULT_VALUE_REFINEMENT,
            op: "lt",
            value: 100,
          },
        },
      );

      expect(sentBody(fetchSpy).variables.filter).toEqual({
        measurement: {
          concept: "OMOP:4156660",
          operator: "LT",
          value: 100,
          unit: "mg/dL",
        },
      });
    });
  });

  describe("focus", () => {
    it("summarizes only included concepts, sorted", async () => {
      const { fetchSpy } = await renderSummary({
        include: [diabetes, hypertension],
        exclude: [asthma],
        match: "any",
      });

      expect(sentBody(fetchSpy).variables.focus).toEqual([
        "HP:0000822",
        "MONDO:0005148",
      ]);
    });

    it("lists a concept once even if selected as a term and a BDC concept", async () => {
      const { fetchSpy } = await renderSummary({
        ...none,
        include: [
          diabetes,
          {
            __typename: "BdcConcept",
            conceptType: "MONDO:0005148",
            displayLabel: "Type 2 diabetes",
            bdchmType: "condition",
            studyCount: 0,
            studies: [],
          },
        ],
      });

      expect(sentBody(fetchSpy).variables.focus).toEqual(["MONDO:0005148"]);
    });

    it("caps focus at 20 concepts", async () => {
      const many = Array.from({ length: 25 }, (_, i) =>
        term(`MONDO:${String(i).padStart(7, "0")}`),
      );
      const { fetchSpy } = await renderSummary({ ...none, include: many });

      const focus = sentBody(fetchSpy).variables.focus;
      expect(focus).toHaveLength(20);
      expect(focus[0]).toBe("MONDO:0000000");
      expect(focus[19]).toBe("MONDO:0000019");
    });
  });

  describe("response", () => {
    it("returns the search result", async () => {
      const { result } = await renderSummary(t2d);
      expect(result.current.data).toEqual(summary);
    });

    it("resolves to null, not an error, when the API has no summary", async () => {
      mockResponse({ data: { search: null } });

      const { result } = renderHook(() => useCohortSummary(t2d), { wrapper });
      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      expect(result.current.data).toBeNull();
      expect(result.current.error).toBeNull();
    });

    it("surfaces GraphQL errors, such as a concept the API can't filter on", async () => {
      mockResponse({
        data: { search: null },
        errors: [{ message: "Invalid concept CURIE: ATC:C02" }],
      });

      const { result } = renderHook(() => useCohortSummary(t2d), { wrapper });
      await waitFor(() => expect(result.current.isError).toBe(true));

      expect(result.current.error?.message).toBe(
        "Invalid concept CURIE: ATC:C02",
      );
    });
  });

  describe("changes", () => {
    it("is loading again, without the previous summary, for a new selection", async () => {
      mockResponse({ data: { search: summary } });
      const { result, rerender } = renderHook(
        ({ criteria }) => useCohortSummary(criteria),
        { wrapper, initialProps: { criteria: t2d } },
      );
      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      rerender({ criteria: { ...t2d, exclude: [asthma] } });

      expect(result.current.isLoading).toBe(true);
      expect(result.current.data).toBeUndefined();
    });

    it("asks again with or when all/any changes", async () => {
      const fetchSpy = mockResponse({ data: { search: summary } });
      const two: Criteria = {
        include: [diabetes, hypertension],
        exclude: [],
        match: "all",
      };
      const { result, rerender } = renderHook(
        ({ criteria }) => useCohortSummary(criteria),
        { wrapper, initialProps: { criteria: two } },
      );
      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      rerender({ criteria: { ...two, match: "any" } });

      await waitFor(() => expect(fetchSpy).toHaveBeenCalledTimes(2));
      expect(sentBody(fetchSpy, 1).variables.filter).toEqual({
        or: [included("HP:0000822"), included("MONDO:0005148")],
      });
    });

    it("does not ask again when the same items are reordered", async () => {
      const fetchSpy = mockResponse({ data: { search: summary } });
      const { result, rerender } = renderHook(
        ({ criteria }) => useCohortSummary(criteria),
        {
          wrapper,
          initialProps: {
            criteria: { ...none, include: [diabetes, hypertension] },
          },
        },
      );
      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      rerender({ criteria: { ...none, include: [hypertension, diabetes] } });

      expect(result.current.isSuccess).toBe(true);
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });

    it("holds the query and keeps the last result while a range is invalid", async () => {
      const fetchSpy = mockResponse({ data: { search: summary } });
      const withGlucose: Criteria = { ...none, include: [glucose] };
      const valid: Refinements = {
        [getSearchItemKey(glucose)]: {
          ...DEFAULT_VALUE_REFINEMENT,
          op: "lt",
          value: 100,
        },
      };
      const invalid: Refinements = {
        [getSearchItemKey(glucose)]: {
          ...DEFAULT_VALUE_REFINEMENT,
          op: "between",
          value: 200,
          upperValue: 100,
        },
      };
      const { result, rerender } = renderHook(
        ({ refinements }: { refinements: Refinements }) =>
          useCohortSummary(withGlucose, {}, refinements),
        { wrapper, initialProps: { refinements: valid } },
      );
      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      rerender({ refinements: invalid });

      expect(result.current.onHold).toBe(true);
      expect(result.current.data).toEqual(summary);
      expect(result.current.isLoading).toBe(false);
      // Give a stray request time to show up before asserting there was none.
      await new Promise((r) => setTimeout(r, 50));
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });

    it("doesn't show a cached 'has any record' result while on hold", async () => {
      const fetchSpy = mockResponse({ data: { search: summary } });
      const withGlucose: Criteria = { ...none, include: [glucose] };
      const { result, rerender } = renderHook(
        ({ refinements }: { refinements: Refinements }) =>
          useCohortSummary(withGlucose, {}, refinements),
        { wrapper, initialProps: { refinements: {} as Refinements } },
      );
      // The empty row runs "has any record" and caches it.
      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      // An operator with no value would fall back to that same cached filter.
      rerender({
        refinements: {
          [getSearchItemKey(glucose)]: {
            ...DEFAULT_VALUE_REFINEMENT,
            op: "gt",
          },
        },
      });

      // Still the previous result, flagged as held, not re-read as current.
      expect(result.current.onHold).toBe(true);
      expect(result.current.isPlaceholderData).toBe(true);
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });

    it("asks again once the range is fixed", async () => {
      const fetchSpy = mockResponse({ data: { search: summary } });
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
          useCohortSummary(withGlucose, {}, refinements),
        { wrapper, initialProps: { refinements: between(200, 100) } },
      );
      expect(result.current.onHold).toBe(true);
      expect(fetchSpy).not.toHaveBeenCalled();

      rerender({ refinements: between(100, 200) });

      await waitFor(() => expect(fetchSpy).toHaveBeenCalledTimes(1));
      expect(result.current.onHold).toBe(false);
      expect(sentBody(fetchSpy).variables.filter).toEqual({
        measurement: {
          concept: "OMOP:4156660",
          operator: "BETWEEN",
          value: 100,
          upperValue: 200,
          unit: "mg/dL",
        },
      });
    });

    it("keeps nothing once every criterion is removed", async () => {
      mockResponse({ data: { search: summary } });
      const { result, rerender } = renderHook(
        ({ criteria }) => useCohortSummary(criteria),
        { wrapper, initialProps: { criteria: t2d } },
      );
      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      rerender({ criteria: none });

      expect(result.current.data).toBeUndefined();
    });
  });
});
