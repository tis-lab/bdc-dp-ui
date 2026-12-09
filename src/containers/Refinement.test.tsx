import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import Refinement from "./Refinement";
import { CriteriaProvider } from "../contexts/CriteriaContext";
import type { SearchItem } from "../api/graphql/queries/resolveTerms";
import type { SummaryResponse } from "../api/graphql/queries/cohortSummary";
import type { Criteria } from "../hooks/useCohortSummary";
import { t2dSummary } from "../mocks/SYNTHETIC.cohortSummary";
import { OPEN_ENDPOINT as ENDPOINT } from "../test/createWrapper";

// ----------------------------------------------------------------------

const AVAILABLE = "2,000";

const studiesOf = (...counts: number[]): SummaryResponse => ({
  release: "example-release",
  min_count: 10,
  filter: [],
  focus: [],
  terms: {},
  studies: counts.map((participant_count, i) => ({
    research_study: `study_${i}`,
    name: null,
    participant_count,
  })),
  summary: { demographics: [] },
});

/** No filter is everyone available; a single condition is t2dSummary (940). */
const summaryFor = (filter: Record<string, unknown> | null) =>
  filter === null
    ? studiesOf(1200, 800)
    : "and" in filter
      ? studiesOf(250, 200)
      : t2dSummary;

const term = (id: string, label: string): SearchItem => ({
  __typename: "Term",
  id,
  label,
  category: "biolink:PhenotypicFeature",
  description: null,
  synonyms: null,
  bdc: { studyCount: 0, studies: [], variableNames: [] },
});

const hypertension = term("HP:0000822", "Hypertension");
const diabetes = term("MONDO:0005148", "Diabetes");
const smoking = term("HP:0034430", "Smoking");

const criteriaOf = (overrides: Partial<Criteria> = {}): Criteria => ({
  include: [],
  exclude: [],
  match: "all",
  ...overrides,
});

beforeEach(() => {
  jest.spyOn(globalThis, "fetch").mockImplementation(async (_, init) => {
    const { variables } = JSON.parse(init?.body as string);
    const data = { summary: summaryFor(variables.filter) };
    return new Response(JSON.stringify({ data }), { status: 200 });
  });
});

afterEach(() => {
  jest.restoreAllMocks();
});

const sentBodies = () =>
  jest
    .mocked(globalThis.fetch)
    .mock.calls.map(([, init]) => JSON.parse(init?.body as string));

const CurrentPath = () => (
  <p data-testid="current-path">{useLocation().pathname}</p>
);

const renderRefinement = (initial: Criteria) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <CriteriaProvider initial={initial}>
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={["/refine"]}>
          <Routes>
            <Route path="/refine" element={<Refinement />} />
            <Route path="/build" element={<CurrentPath />} />
            <Route path="/visualize" element={<CurrentPath />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    </CriteriaProvider>,
  );
};

const section = (name: "Include" | "Exclude") =>
  screen.getByRole("region", { name });

const valueIn = (region: HTMLElement) =>
  within(region).getAllByRole("spinbutton", { name: "Value" });

// ----------------------------------------------------------------------

describe("Refinement", () => {
  describe("without criteria", () => {
    it("sends the user back to the builder", () => {
      renderRefinement(criteriaOf());

      expect(screen.getByTestId("current-path")).toHaveTextContent("/build");
      expect(
        screen.queryByRole("heading", { name: "Refine Cohort" }),
      ).toBeNull();
    });

    it("sends the user back once the last criterion is removed", async () => {
      const user = userEvent.setup();
      renderRefinement(criteriaOf({ include: [hypertension] }));

      await user.click(screen.getByRole("button", { name: "Remove" }));

      expect(screen.getByTestId("current-path")).toHaveTextContent("/build");
    });
  });

  describe("page", () => {
    it("shows the title, the criteria and the additional filters", () => {
      renderRefinement(
        criteriaOf({ include: [hypertension], exclude: [smoking] }),
      );

      expect(
        screen.getByRole("heading", { name: "Refine Cohort" }),
      ).toBeInTheDocument();
      expect(
        screen.getByText("Set operators and values for each criterion"),
      ).toBeInTheDocument();
      expect(
        within(section("Include")).getByText("Hypertension"),
      ).toBeInTheDocument();
      expect(
        within(section("Exclude")).getByText("Smoking"),
      ).toBeInTheDocument();
      expect(screen.getByText("Additional Filters")).toBeInTheDocument();
    });

    it("removes a criterion but stays on the page while others remain", async () => {
      const user = userEvent.setup();
      renderRefinement(
        criteriaOf({ include: [hypertension], exclude: [smoking] }),
      );

      await user.click(
        within(section("Exclude")).getByRole("button", { name: "Remove" }),
      );

      expect(
        within(section("Exclude")).getByText("No exclusion criteria added"),
      ).toBeInTheDocument();
      expect(screen.queryByTestId("current-path")).toBeNull();
    });

    it("goes to the visualizations from Continue", async () => {
      const user = userEvent.setup();
      renderRefinement(criteriaOf({ include: [hypertension] }));

      await user.click(
        screen.getByRole("button", { name: /Continue to Visualizations/i }),
      );

      expect(screen.getByTestId("current-path")).toHaveTextContent(
        "/visualize",
      );
    });
  });

  describe("refinement", () => {
    it("shows a value input for every criterion", () => {
      renderRefinement(
        criteriaOf({ include: [hypertension, diabetes], exclude: [smoking] }),
      );

      expect(valueIn(section("Include"))).toHaveLength(2);
      expect(valueIn(section("Exclude"))).toHaveLength(1);
    });

    it("keeps a typed value", async () => {
      const user = userEvent.setup();
      renderRefinement(criteriaOf({ include: [hypertension] }));

      await user.type(valueIn(section("Include"))[0], "140");

      expect(valueIn(section("Include"))[0]).toHaveValue(140);
    });

    it("keeps each criterion's value separate", async () => {
      const user = userEvent.setup();
      renderRefinement(
        criteriaOf({ include: [hypertension, diabetes], exclude: [smoking] }),
      );

      await user.type(valueIn(section("Include"))[1], "7");

      const [hypertensionInput, diabetesInput] = valueIn(section("Include"));
      expect(hypertensionInput).toHaveValue(null);
      expect(diabetesInput).toHaveValue(7);
      expect(valueIn(section("Exclude"))[0]).toHaveValue(null);
    });

    it("keeps a value on the right criterion after another is removed", async () => {
      const user = userEvent.setup();
      renderRefinement(criteriaOf({ include: [hypertension, diabetes] }));

      await user.type(valueIn(section("Include"))[1], "7");
      await user.click(
        within(section("Include")).getAllByRole("button", {
          name: "Remove",
        })[0],
      );

      expect(
        within(section("Include")).getByText("Diabetes"),
      ).toBeInTheDocument();
      expect(valueIn(section("Include"))).toHaveLength(1);
      expect(valueIn(section("Include"))[0]).toHaveValue(7);
    });

    it.todo("sends each criterion's refinement in the summary filter");
  });

  describe("additional filters", () => {
    // The open popover hides the rest of the page from the accessibility tree.
    const chip = (name: string) =>
      screen.getByRole("button", { name, hidden: true });

    it("applies an age filter and shows it on the chip", async () => {
      const user = userEvent.setup();
      renderRefinement(criteriaOf({ include: [hypertension] }));

      await user.click(chip("+ Age"));
      await user.type(screen.getByRole("spinbutton", { name: "Min" }), "40");
      await user.type(screen.getByRole("spinbutton", { name: "Max" }), "75");
      await user.click(screen.getByRole("button", { name: "Apply" }));

      expect(
        await screen.findByRole("button", { name: "Age 40–75 years" }),
      ).toBeInTheDocument();
    });

    it("keeps applied filters when a criterion is removed", async () => {
      const user = userEvent.setup();
      renderRefinement(criteriaOf({ include: [hypertension, diabetes] }));

      await user.click(chip("+ Sex"));
      await user.click(screen.getByRole("checkbox", { name: "Female" }));
      await user.click(screen.getByRole("button", { name: "Apply" }));
      await screen.findByRole("button", { name: "Sex Female" });

      await user.click(
        within(section("Include")).getAllByRole("button", {
          name: "Remove",
        })[0],
      );

      expect(
        screen.getByRole("button", { name: "Sex Female" }),
      ).toBeInTheDocument();
    });

    // useCohortSummary(criteria) does not receive the filters yet.
    it.todo("sends additional filters in the summary query");
  });

  describe("cohort overview", () => {
    it("shows the summary for the current criteria", async () => {
      renderRefinement(criteriaOf({ include: [hypertension] }));

      // Sum of study counts in t2dSummary: 480 + 460
      expect(await screen.findByText("940")).toBeInTheDocument();
      expect(
        await screen.findByText(`of ${AVAILABLE} available`),
      ).toBeInTheDocument();
      expect(sentBodies().at(-1).variables).toEqual({
        filter: { condition: { concept: "HP:0000822", selection: "INCLUDE" } },
      });
      expect(
        new Set(jest.mocked(globalThis.fetch).mock.calls.map(([u]) => u)),
      ).toEqual(new Set([ENDPOINT]));
    });

    it("updates the summary when a criterion is removed", async () => {
      const user = userEvent.setup();
      renderRefinement(criteriaOf({ include: [hypertension, diabetes] }));

      expect(await screen.findByText("450")).toBeInTheDocument();

      await user.click(
        within(section("Include")).getAllByRole("button", {
          name: "Remove",
        })[0],
      );

      expect(await screen.findByText("940")).toBeInTheDocument();
    });

    it("shows an error instead of the counts when the request fails", async () => {
      jest
        .mocked(globalThis.fetch)
        .mockImplementation(async () => new Response("", { status: 500 }));
      renderRefinement(criteriaOf({ include: [hypertension] }));

      expect(
        await screen.findByText("Couldn't load the cohort snapshot."),
      ).toBeInTheDocument();
    });
  });
});
