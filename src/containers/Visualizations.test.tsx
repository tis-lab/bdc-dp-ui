import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import Visualizations from "./Visualizations";
import { CriteriaProvider } from "../contexts/CriteriaContext";
import type { SearchItem } from "../api/graphql/queries/resolveTerms";
import type { Criteria } from "../hooks/useCohortSummary";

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

  it("says the charts show sample data", () => {
    renderVisualizations(withDiabetes);

    expect(screen.getByRole("alert")).toHaveTextContent(/sample data/i);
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
    expect(items[0]).toBe("Hypertension");
    expect(items[8]).toBe("View 12 more conditions");
    expect(within(conditions).queryByText(/\d+%/)).toBeNull();

    const procedures = screen.getByRole("region", {
      name: "Top 20 procedures",
    });
    expect(
      within(procedures).getByRole("list", {
        name: "Top 20 procedures legend",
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
    expect(slices[0]).toBe("Hypertension: 588");
    // Ranks 9-20 summed
    expect(slices[8]).toBe("Other (12): 751");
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
    expect(legendItems()[0]).toBe("Heart failure");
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
    expect(legendItems()[0]).toBe("Heart failure");

    await user.click(within(conditions).getByRole("button", { name: "Back" }));
    expect(legendItems()[0]).toBe("Hypertension");
    expect(
      within(conditions).queryByRole("button", { name: "Back" }),
    ).toBeNull();
  });

  it("splits each measurement into its ranges, as shares of those measured", async () => {
    renderVisualizations(withDiabetes);

    const measurements = await screen.findByRole("region", {
      name: "Measurements",
    });
    const segments = within(measurements)
      .getAllByRole("listitem")
      .map((li) => li.textContent);
    // 69 of 709 participants with a systolic reading
    expect(segments).toContainEqual(
      expect.stringMatching(/^Systolic blood pressure <100: 9\.73/),
    );
    // Open-ended top range: 30 of 704 with an A1c
    expect(segments).toContainEqual(
      expect.stringMatching(/^Hemoglobin A1c ≥9: 4\.26/),
    );
  });
});
