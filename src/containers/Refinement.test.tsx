import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import Refinement from "./Refinement";
import { CriteriaProvider } from "../contexts/CriteriaContext";
import type { SearchItem } from "../api/graphql/queries/resolveTerms";
import { COHORT_SUMMARY_QUERY } from "../api/graphql/queries/cohortSummary";
import type { Criteria } from "../utils/criteria";
import {
  AVAILABLE_COUNT,
  failCohortApi,
  mockCohortApi,
  summaryRequests,
} from "../test/mockCohortApi";
import { AUTH_ENDPOINT } from "../test/createWrapper";

// ----------------------------------------------------------------------

/** Formats a number the way the page does, whatever the test locale. */
const n = (value: number) => value.toLocaleString();

const term = (
  id: string,
  label: string,
  category = "biolink:Disease",
): SearchItem => ({
  __typename: "Term",
  id,
  label,
  category,
  description: null,
  synonyms: null,
  bdc: { studyCount: 0, studies: [], variableNames: [] },
});

const hypertension = term("HP:0000822", "Hypertension");
const diabetes = term("MONDO:0005148", "Diabetes");
const smoking = term("HP:0034430", "Smoking");

// Measurements with one known unit each (see constants/measurementUnits).
const bmi: SearchItem = {
  __typename: "BdcConcept",
  conceptType: "OBA:2045455",
  displayLabel: "Body mass index",
  bdchmType: "observation",
  studyCount: 4,
  studies: [],
};
const glucose = term("OMOP:4156660", "Glucose", "biolink:ClinicalMeasurement");

// A measurement with two units, so the user has to pick one.
const ratio = term(
  "OMOP:4154347",
  "Albumin to creatinine ratio",
  "biolink:ClinicalMeasurement",
);

const criteriaOf = (overrides: Partial<Criteria> = {}): Criteria => ({
  include: [],
  exclude: [],
  match: "all",
  ...overrides,
});

beforeEach(() => {
  mockCohortApi();
});

afterEach(() => {
  jest.restoreAllMocks();
});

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
  within(region).queryAllByRole("spinbutton", { name: "Value" });

/** In the refinement table each Remove button names its criterion. */
const removeButton = (label: string) =>
  screen.getByRole("button", { name: `Remove ${label}` });

/** The filter in the latest summary request. */
const lastFilter = () => summaryRequests().at(-1)?.variables.filter;

/** Opens a MUI select and picks an option from its listbox. */
const pick = async (
  user: ReturnType<typeof userEvent.setup>,
  select: HTMLElement,
  option: string,
) => {
  await user.click(select);
  await user.click(
    within(screen.getByRole("listbox")).getByRole("option", { name: option }),
  );
};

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

      await user.click(removeButton("Hypertension"));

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

      await user.click(removeButton("Smoking"));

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
    it("shows a value input only for measurements", () => {
      renderRefinement(
        criteriaOf({ include: [bmi, hypertension], exclude: [glucose] }),
      );

      expect(valueIn(section("Include"))).toHaveLength(1);
      expect(valueIn(section("Exclude"))).toHaveLength(1);
      expect(
        within(section("Include")).getByText("Present"),
      ).toBeInTheDocument();
    });

    it("keeps a typed value", async () => {
      const user = userEvent.setup();
      renderRefinement(criteriaOf({ include: [bmi] }));

      await user.type(valueIn(section("Include"))[0], "30");

      expect(valueIn(section("Include"))[0]).toHaveValue(30);
    });

    it("keeps each measurement's value separate", async () => {
      const user = userEvent.setup();
      renderRefinement(
        criteriaOf({ include: [bmi, glucose], exclude: [smoking] }),
      );

      await user.type(valueIn(section("Include"))[1], "7");

      const [bmiInput, glucoseInput] = valueIn(section("Include"));
      expect(bmiInput).toHaveValue(null);
      expect(glucoseInput).toHaveValue(7);
    });

    it("keeps a value on the right measurement after another is removed", async () => {
      const user = userEvent.setup();
      renderRefinement(criteriaOf({ include: [bmi, glucose] }));

      await user.type(valueIn(section("Include"))[1], "7");
      await user.click(removeButton("Body mass index"));

      expect(
        within(section("Include")).getByText("Glucose"),
      ).toBeInTheDocument();
      expect(valueIn(section("Include"))).toHaveLength(1);
      expect(valueIn(section("Include"))[0]).toHaveValue(7);
    });

    it("sends a complete refinement in the summary filter", async () => {
      const user = userEvent.setup();
      renderRefinement(criteriaOf({ include: [bmi] }));

      await pick(
        user,
        within(section("Include")).getByRole("combobox", {
          name: "Comparison",
        }),
        "≥",
      );
      await user.type(valueIn(section("Include"))[0], "30");

      // Refinements are debounced before they reach the query.
      await waitFor(
        () =>
          expect(lastFilter()).toEqual({
            measurement: {
              concept: "OBA:2045455",
              operator: "GTE",
              value: 30,
              unit: "kg/m2",
            },
          }),
        { timeout: 2000 },
      );
    });

    it("waits for a unit when a measurement has several", async () => {
      const user = userEvent.setup();
      renderRefinement(criteriaOf({ include: [ratio] }));
      const include = section("Include");

      await pick(
        user,
        within(include).getByRole("combobox", { name: "Comparison" }),
        "<",
      );
      await user.type(valueIn(include)[0], "30");

      // Without a unit the criterion is still sent as "has any record".
      await waitFor(
        () =>
          expect(lastFilter()).toEqual({
            event: {
              sourceClass: "MeasurementObservation",
              concept: "OMOP:4154347",
              selection: "INCLUDE",
            },
          }),
        { timeout: 2000 },
      );

      await pick(
        user,
        within(include).getByRole("combobox", { name: "Unit" }),
        "mg/g",
      );

      await waitFor(
        () =>
          expect(lastFilter()).toEqual({
            measurement: {
              concept: "OMOP:4154347",
              operator: "LT",
              value: 30,
              unit: "mg/g",
            },
          }),
        { timeout: 2000 },
      );
    });

    it("sends a measurement without a value as 'has any record'", async () => {
      renderRefinement(criteriaOf({ include: [bmi] }));

      await waitFor(() => expect(summaryRequests()).toHaveLength(1));
      expect(lastFilter()).toEqual({
        event: {
          sourceClass: "MeasurementObservation",
          concept: "OBA:2045455",
          selection: "INCLUDE",
        },
      });
    });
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

    it("sends applied filters in the summary query", async () => {
      const user = userEvent.setup();
      renderRefinement(criteriaOf({ include: [hypertension] }));

      await user.click(chip("+ Sex"));
      await user.click(screen.getByRole("checkbox", { name: "Female" }));
      await user.click(screen.getByRole("button", { name: "Apply" }));

      await waitFor(() =>
        expect(lastFilter()).toEqual({
          and: [
            { condition: { concept: "HP:0000822", selection: "INCLUDE" } },
            { sex: ["FEMALE"] },
          ],
        }),
      );
    });

    it("keeps applied filters when a criterion is removed", async () => {
      const user = userEvent.setup();
      renderRefinement(criteriaOf({ include: [hypertension, diabetes] }));

      await user.click(chip("+ Sex"));
      await user.click(screen.getByRole("checkbox", { name: "Female" }));
      await user.click(screen.getByRole("button", { name: "Apply" }));
      await screen.findByRole("button", { name: "Sex Female" });

      await user.click(removeButton("Hypertension"));

      expect(
        screen.getByRole("button", { name: "Sex Female" }),
      ).toBeInTheDocument();
    });
  });

  describe("cohort overview", () => {
    it("shows the summary for the current criteria", async () => {
      renderRefinement(criteriaOf({ include: [hypertension] }));

      expect(await screen.findByText(n(940))).toBeInTheDocument();
      expect(
        await screen.findByText(`of ${n(AVAILABLE_COUNT)} available`),
      ).toBeInTheDocument();
      expect(summaryRequests().at(-1)).toEqual({
        url: AUTH_ENDPOINT,
        query: COHORT_SUMMARY_QUERY,
        variables: {
          filter: {
            condition: { concept: "HP:0000822", selection: "INCLUDE" },
          },
          focus: ["HP:0000822"],
        },
      });
    });

    it("updates the summary when a criterion is removed", async () => {
      const user = userEvent.setup();
      renderRefinement(criteriaOf({ include: [hypertension, diabetes] }));

      expect(await screen.findByText(n(450))).toBeInTheDocument();

      await user.click(removeButton("Hypertension"));

      expect(await screen.findByText(n(940))).toBeInTheDocument();
    });

    it("shows an error instead of the counts when the request fails", async () => {
      failCohortApi();
      renderRefinement(criteriaOf({ include: [hypertension] }));

      expect(
        await screen.findByText("Couldn't load the cohort snapshot."),
      ).toBeInTheDocument();
    });
  });
});
