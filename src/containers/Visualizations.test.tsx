import { render, screen, within } from "@testing-library/react";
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

  it("shows the top ten conditions and procedures, largest first", async () => {
    renderVisualizations(withDiabetes);

    const conditions = await screen.findByRole("region", {
      name: "Top 10 conditions",
    });
    const slices = within(conditions).getAllByRole("listitem");
    expect(slices).toHaveLength(10);
    expect(slices[0]).toHaveTextContent("Hypertension: 588");
    expect(within(conditions).queryByText(/Asthma/)).toBeNull();

    const procedures = screen.getByRole("region", {
      name: "Top 10 procedures",
    });
    expect(within(procedures).getAllByRole("listitem")).toHaveLength(10);
  });

  it("shows a histogram per measurement with its unit", async () => {
    renderVisualizations(withDiabetes);

    const measurements = await screen.findByRole("region", {
      name: "Measurements",
    });
    expect(
      within(measurements).getByRole("region", { name: "Hemoglobin A1c (%)" }),
    ).toBeInTheDocument();
    expect(
      within(measurements).getByRole("region", {
        name: "Systolic blood pressure (mmHg)",
      }),
    ).toHaveTextContent("<100: 69");
  });
});
