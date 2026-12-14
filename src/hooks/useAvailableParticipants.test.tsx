import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient } from "@tanstack/react-query";
import { useAvailableParticipants } from "./useAvailableParticipants";
import { AVAILABLE_PARTICIPANTS_QUERY } from "../api/graphql/queries/cohortSummary";
import type { CountMode, CountStatus } from "../api/graphql/schema";
import { getQueryEndpoint } from "../api/queryEndpoint";
import { createWrapper } from "../test/createWrapper";

let client: QueryClient;
let wrapper: ReturnType<typeof createWrapper>["wrapper"];
beforeEach(() => {
  jest.restoreAllMocks();
  ({ client, wrapper } = createWrapper());
});
afterEach(() => client.clear());

// ----------------------------------------------------------------------

const mockResponse = (body: unknown) =>
  jest
    .spyOn(globalThis, "fetch")
    .mockImplementation(
      async () => new Response(JSON.stringify(body), { status: 200 }),
    );

/** A response shaped exactly like AVAILABLE_PARTICIPANTS_QUERY's result. */
const totalOf = (
  participant_count: number | null,
  count_status: CountStatus | null = "REPORTED",
  count_mode: CountMode | null = "EXACT",
) => ({ data: { search: { participant_count, count_status, count_mode } } });

const renderTotal = async () => {
  const hook = renderHook(() => useAvailableParticipants(), { wrapper });
  await waitFor(() => expect(hook.result.current.isFetched).toBe(true));
  return hook;
};

// ----------------------------------------------------------------------

describe("useAvailableParticipants", () => {
  describe("request", () => {
    it("asks the open endpoint for the unfiltered total", async () => {
      const fetchSpy = mockResponse(totalOf(2902));

      await renderTotal();

      const [url, init] = fetchSpy.mock.calls[0];
      expect(url).toBe(getQueryEndpoint("open"));
      expect(JSON.parse(init?.body as string)).toEqual({
        query: AVAILABLE_PARTICIPANTS_QUERY,
        variables: { filter: null },
      });
    });

    it("asks only once, since the total doesn't change during a visit", async () => {
      const fetchSpy = mockResponse(totalOf(2902));

      await renderTotal();
      await renderTotal();

      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });
  });

  describe("reported total", () => {
    it("returns the count and its mode", async () => {
      mockResponse(totalOf(2902));

      const { result } = await renderTotal();

      expect(result.current.data).toEqual({ count: 2902, mode: "EXACT" });
    });

    it("passes an obfuscated mode through", async () => {
      mockResponse(totalOf(2900, "REPORTED", "OBFUSCATED"));

      const { result } = await renderTotal();

      expect(result.current.data).toEqual({
        count: 2900,
        mode: "OBFUSCATED",
      });
    });

    it("returns a reported 0 as 0", async () => {
      mockResponse(totalOf(0));

      const { result } = await renderTotal();

      expect(result.current.data).toEqual({ count: 0, mode: "EXACT" });
    });
  });

  describe("no total", () => {
    it.each<CountStatus | null>(["WITHHELD", "BELOW_MIN_COUNT", "LISTED", null])(
      "returns null, not a number, for status %s",
      async (status) => {
        // A count sent with a status other than REPORTED stays hidden.
        mockResponse(totalOf(2902, status));

        const { result } = await renderTotal();

        expect(result.current.isSuccess).toBe(true);
        expect(result.current.data).toBeNull();
      },
    );

    it("returns null when a REPORTED total has no count", async () => {
      mockResponse(totalOf(null));

      const { result } = await renderTotal();

      expect(result.current.data).toBeNull();
    });

    it("returns null when there is no search result", async () => {
      mockResponse({ data: { search: null } });

      const { result } = await renderTotal();

      expect(result.current.isSuccess).toBe(true);
      expect(result.current.data).toBeNull();
    });
  });

  describe("errors", () => {
    it("fails when the request fails", async () => {
      jest
        .spyOn(globalThis, "fetch")
        .mockResolvedValue(new Response("", { status: 500 }));

      const { result } = await renderTotal();

      expect(result.current.isError).toBe(true);
    });

    it("fails with the API's message, such as an unpublished release", async () => {
      mockResponse({
        data: { search: null },
        errors: [
          {
            message:
              "No published summary exists for this release/filter; no live fallback is permitted",
          },
        ],
      });

      const { result } = await renderTotal();

      expect(result.current.isError).toBe(true);
      expect(result.current.error?.message).toBe(
        "No published summary exists for this release/filter; no live fallback is permitted",
      );
    });
  });
});
