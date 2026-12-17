import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import Visualizations from "./Visualizations";
import { CriteriaProvider } from "../contexts/CriteriaContext";
import type { SearchItem } from "../api/graphql/queries/resolveTerms";
import type { Criteria } from "../utils/criteria";
import type { CohortVisualizationResult } from "../api/graphql/queries/cohortSummary";
import { VISUALIZATION_FOCUS } from "../hooks/useVisualizationSummary";
import { AUTH_ENDPOINT } from "../test/createWrapper";
import {
  conditionFacet,
  measurementFacet,
  procedureFacet,
  visualizationOf,
} from "../test/fixtures";
import { failCohortApi, sentRequests } from "../test/mockCohortApi";

// jest.config.js maps echarts-for-react to src/test/EchartsStub.tsx,
// which lists each slice or bar as "name: value"

const diabetes: SearchItem = {
  __typename: "Term",
  id: "MONDO:0005148",
  label: "Type 2 diabetes mellitus",
  category: "biolink:Disease",
  description: null,
  synonyms: null,
  bdc: { studyCount: 0, studies: [], variableNames: [] },
};

const CurrentPath = () => (
  <p data-testid="current-path">{useLocation().pathname}</p>
);

const renderVisualizations = (initial: Criteria) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <CriteriaProvider initial={initial}>
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={["/visualize"]}>
          <Routes>
            <Route path="/visualize" element={<Visualizations />} />
            <Route path="/build" element={<CurrentPath />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    </CriteriaProvider>,
  );
};

const withDiabetes: Criteria = {
  include: [diabetes],
  exclude: [],
  match: "all",
};

/** Twenty conditions, "Condition 1" the largest; their counts fall by 20. */
const CONDITIONS = Array.from({ length: 20 }, (_, i) => `MONDO:${i + 1}`);

const cohort = visualizationOf({
  participant_count: 1223,
  terms: Object.fromEntries(
    CONDITIONS.map((id, i) => [id, { label: `Condition ${i + 1}` }]),
  ),
  summary: {
    conditions: CONDITIONS.map((id, i) => conditionFacet(id, 600 - i * 20)),
    procedures: [procedureFacet("OMOP:1", 341), procedureFacet("OMOP:2", 340)],
    measurements: [
      measurementFacet("BP_SYSTOLIC", "mm[Hg]", 1131, [
        [null, 124, 621],
        [124, 134, 794],
        [134, 146, 819],
        [146, null, 444],
      ]),
    ],
  },
});

const respondWith = (search: CohortVisualizationResult | null) =>
  jest
    .spyOn(globalThis, "fetch")
    .mockImplementation(
      async () =>
        new Response(JSON.stringify({ data: { search } }), { status: 200 }),
    );

beforeEach(() => {
  jest.restoreAllMocks();
  respondWith(cohort);
});

// ----------------------------------------------------------------------

describe("Visualizations", () => {
  it("sends the user to build when there are no criteria", () => {
    renderVisualizations({ include: [], exclude: [], match: "all" });

    expect(screen.getByTestId("current-path")).toHaveTextContent("/build");
  });

  it("marks the visualize step as current", () => {
    renderVisualizations(withDiabetes);

    expect(
      screen.getByText("Visualize Cohort", { selector: "p" }),
    ).toHaveAttribute("aria-current", "page");
  });

  it("asks search for the visualization focus with the cohort filter", async () => {
    renderVisualizations(withDiabetes);
    await screen.findByRole("region", { name: "Top 20 conditions" });

    const [request] = sentRequests();
    expect(request.url).toBe(AUTH_ENDPOINT);
    expect(request.variables).toEqual({
      filter: { condition: { concept: "MONDO:0005148" } },
      focus: VISUALIZATION_FOCUS,
    });
  });

  it("shows chart-shaped placeholders while loading", async () => {
    renderVisualizations(withDiabetes);

    expect(
      screen.getByRole("progressbar", { name: "Loading visualizations" }),
    ).toBeInTheDocument();
    await screen.findByRole("region", { name: "Top 20 conditions" });
  });

  it("explains when the cohort is below the reporting threshold", async () => {
    jest.restoreAllMocks();
    respondWith(
      visualizationOf({
        count_status: "BELOW_MIN_COUNT",
        participant_count: null,
        summary: { conditions: null, procedures: null, measurements: null },
      }),
    );
    renderVisualizations(withDiabetes);

    expect(
      await screen.findByText(/below the reporting threshold/),
    ).toBeInTheDocument();
  });

  it("says so when the request fails", async () => {
    failCohortApi();
    renderVisualizations(withDiabetes);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn't load visualizations.",
    );
  });

  it("lists the top eight and Other in each legend, largest first", async () => {
    renderVisualizations(withDiabetes);

    const conditions = await screen.findByRole("region", {
      name: "Top 20 conditions",
    });
    const legend = within(conditions).getByRole("list", {
      name: "Top 20 conditions legend",
    });
    const items = within(legend)
      .getAllByRole("listitem")
      .map((li) => li.textContent);
    expect(items).toHaveLength(9);
    expect(items[0]).toBe("Condition 1");
    expect(items[8]).toBe("View 12 more conditions");
    expect(within(conditions).queryByText(/\d+%/)).toBeNull();

    const procedures = screen.getByRole("region", {
      name: "Top 2 procedures",
    });
    expect(
      within(procedures).getByRole("list", {
        name: "Top 2 procedures legend",
      }),
    ).toBeInTheDocument();
  });

  it("colours the top eight slices and groups the rest into Other", async () => {
    renderVisualizations(withDiabetes);

    const conditions = await screen.findByRole("region", {
      name: "Top 20 conditions",
    });
    const slices = within(within(conditions).getByTestId("echarts-stub"))
      .getAllByRole("listitem")
      .map((li) => li.textContent);
    expect(slices).toHaveLength(9);
    expect(slices[0]).toBe("Condition 1: 600");
    // Ranks 9-20 summed
    expect(slices[8]).toBe("Other (12): 3960");
  });

  it("drills into Other and back, one level at a time", async () => {
    const user = userEvent.setup();
    renderVisualizations(withDiabetes);

    const conditions = await screen.findByRole("region", {
      name: "Top 20 conditions",
    });
    const legendItems = () =>
      within(within(conditions).getByRole("list", { name: /legend/ }))
        .getAllByRole("listitem")
        .map((li) => li.textContent);

    await user.click(
      within(conditions).getByRole("button", {
        name: "View 12 more conditions",
      }),
    );
    expect(
      within(conditions).getByText("Showing ranks 9–20"),
    ).toBeInTheDocument();
    expect(legendItems()).toHaveLength(9);
    expect(legendItems()[0]).toBe("Condition 9");
    expect(legendItems()[8]).toBe("View 4 more conditions");

    await user.click(
      within(conditions).getByRole("button", {
        name: "View 4 more conditions",
      }),
    );
    expect(legendItems()).toHaveLength(4);
    expect(
      within(conditions).queryByRole("button", { name: /View \d+ more/ }),
    ).toBeNull();

    await user.click(within(conditions).getByRole("button", { name: "Back" }));
    expect(legendItems()[0]).toBe("Condition 9");

    await user.click(within(conditions).getByRole("button", { name: "Back" }));
    expect(legendItems()[0]).toBe("Condition 1");
    expect(
      within(conditions).queryByRole("button", { name: "Back" }),
    ).toBeNull();
  });

  it("shows each range as a share of those with the measurement", async () => {
    renderVisualizations(withDiabetes);

    const measurements = await screen.findByRole("region", {
      name: "Measurements",
    });
    const segments = within(measurements)
      .getAllByRole("listitem")
      .map((li) => li.textContent);
    // 621 of the 1,131 with a systolic reading, not of the bins' sum
    expect(segments).toContainEqual(
      expect.stringMatching(/^Systolic blood pressure <124: 54\.9/),
    );
    // Open-ended top range: 444 of 1,131
    expect(segments).toContainEqual(
      expect.stringMatching(/^Systolic blood pressure ≥146: 39\.2/),
    );
  });
});
