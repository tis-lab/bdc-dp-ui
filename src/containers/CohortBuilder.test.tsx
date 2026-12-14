import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CohortBuilder from "./CohortBuilder";
import type { SearchItem } from "../api/graphql/queries/resolveTerms";
import {
  AVAILABLE_PARTICIPANTS_QUERY,
  COHORT_SUMMARY_QUERY,
} from "../api/graphql/queries/cohortSummary";
import type { Criteria, CriteriaKind } from "../utils/criteria";
import {
  AUTH_ENDPOINT,
  createWrapper,
  OPEN_ENDPOINT,
} from "../test/createWrapper";
import {
  AVAILABLE_COUNT,
  failCohortApi,
  mockCohortApi,
  sentRequests,
  summaryRequests,
} from "../test/mockCohortApi";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";

/** Formats a number the way the page does, whatever the test locale. */
const n = (value: number) => value.toLocaleString();
const AVAILABLE = n(AVAILABLE_COUNT);

const mockHypertension: SearchItem = {
  __typename: "Term",
  id: "HP:0000822",
  label: "Hypertension",
  category: "biolink:PhenotypicFeature",
  description: null,
  synonyms: null,
  bdc: { studyCount: 0, studies: [], variableNames: [] },
};

const mockDiabetes: SearchItem = {
  ...mockHypertension,
  id: "MONDO:0005148",
  label: "Diabetes",
};

const mockLabels = (items: SearchItem[]) =>
  items
    .map((i) => (i.__typename === "Term" ? i.label : i.displayLabel))
    .join(", ");

// ConceptSearch has its own tests; this stub reports clicks and shows the
// criteria it was given, the way its results mark what's already added.
// jest.mock factories may only use outside variables named mock*.
jest.mock("../components/ConceptSearch", () => ({
  __esModule: true,
  default: ({
    onInclude,
    onExclude,
    criteria,
    onRemove,
  }: {
    onInclude: (item: SearchItem) => void;
    onExclude: (item: SearchItem) => void;
    criteria: Criteria;
    onRemove: (kind: CriteriaKind) => (item: SearchItem) => void;
  }) => (
    <div>
      <button onClick={() => onInclude(mockHypertension)}>
        include result
      </button>
      <button onClick={() => onExclude(mockHypertension)}>
        exclude result
      </button>
      <button onClick={() => onInclude(mockDiabetes)}>
        include other result
      </button>
      <button onClick={() => onRemove("include")(mockHypertension)}>
        unmark included result
      </button>
      <p data-testid="search-included">{mockLabels(criteria.include)}</p>
      <p data-testid="search-excluded">{mockLabels(criteria.exclude)}</p>
    </div>
  ),
}));

beforeEach(() => {
  mockCohortApi();
});

afterEach(() => {
  jest.restoreAllMocks();
});

const CurrentPath = () => (
  <p data-testid="current-path">{useLocation().pathname}</p>
);

const renderBuilder = () => {
  const { wrapper: QueryWrapper } = createWrapper();
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryWrapper>
      <MemoryRouter initialEntries={["/build"]}>
        <Routes>
          <Route path="/build" element={children} />
          <Route path="/refine" element={<CurrentPath />} />
        </Routes>
      </MemoryRouter>
    </QueryWrapper>
  );
  return render(<CohortBuilder />, { wrapper });
};

const querySection = (name: "Include" | "Exclude") =>
  screen.queryByRole("region", { name });

describe("CohortBuilder", () => {
  it("renders the search and the cohort snapshot", () => {
    renderBuilder();

    expect(
      screen.getByRole("button", { name: "include result" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Cohort Snapshot" }),
    ).toBeInTheDocument();
  });

  it("shows one empty state, without Include and Exclude, before anything is added", () => {
    renderBuilder();

    const criteria = screen.getByRole("region", { name: "Cohort Criteria" });
    expect(criteria).toHaveTextContent("0 criteria");
    expect(
      within(criteria).getByText("No criteria added yet"),
    ).toBeInTheDocument();
    expect(querySection("Include")).toBeNull();
    expect(querySection("Exclude")).toBeNull();
  });

  it("adds an included concept to the Include section only", async () => {
    const user = userEvent.setup();
    renderBuilder();

    await user.click(screen.getByRole("button", { name: "include result" }));

    expect(
      within(querySection("Include")!).getByText("Hypertension"),
    ).toBeInTheDocument();
    expect(
      within(querySection("Exclude")!).getByText("No exclusion criteria added"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Cohort Criteria" }),
    ).toHaveTextContent("1 criterion");
  });

  it("does not add the same concept twice", async () => {
    const user = userEvent.setup();
    renderBuilder();

    await user.click(screen.getByRole("button", { name: "include result" }));
    await user.click(screen.getByRole("button", { name: "include result" }));

    expect(
      within(querySection("Include")!).getAllByText("Hypertension"),
    ).toHaveLength(1);
  });

  it("moves a concept when it is excluded after being included", async () => {
    const user = userEvent.setup();
    renderBuilder();

    await user.click(screen.getByRole("button", { name: "include result" }));
    await user.click(screen.getByRole("button", { name: "exclude result" }));

    expect(
      within(querySection("Include")!).getByText("No inclusion criteria added"),
    ).toBeInTheDocument();
    expect(
      within(querySection("Exclude")!).getByText("Hypertension"),
    ).toBeInTheDocument();
  });

  it("removes a concept, showing the empty state again", async () => {
    const user = userEvent.setup();
    renderBuilder();

    await user.click(screen.getByRole("button", { name: "include result" }));
    await user.click(screen.getByRole("button", { name: "Remove" }));

    expect(screen.getByText("No criteria added yet")).toBeInTheDocument();
    expect(querySection("Include")).toBeNull();
  });

  it("shows Review & Refine only after a concept is added", async () => {
    const user = userEvent.setup();
    renderBuilder();

    expect(
      screen.queryByRole("button", { name: /Review & Refine Cohort/i }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "include result" }));

    expect(
      screen.getByRole("button", { name: /Review & Refine Cohort/i }),
    ).toBeInTheDocument();
  });

  it("shows Review & Refine for an exclude-only cohort", async () => {
    const user = userEvent.setup();
    renderBuilder();
    await user.click(screen.getByRole("button", { name: "exclude result" }));
    expect(
      screen.getByRole("button", { name: /Review & Refine Cohort/i }),
    ).toBeInTheDocument();
  });

  it("hides Review & Refine again once every criterion is removed", async () => {
    const user = userEvent.setup();
    renderBuilder();
    await user.click(screen.getByRole("button", { name: "include result" }));
    await user.click(screen.getByRole("button", { name: "Remove" }));
    expect(
      screen.queryByRole("button", { name: /Review & Refine Cohort/i }),
    ).not.toBeInTheDocument();
  });

  it("goes to the refine page from Review & Refine", async () => {
    const user = userEvent.setup();
    renderBuilder();

    await user.click(screen.getByRole("button", { name: "include result" }));
    await user.click(
      screen.getByRole("button", { name: /Review & Refine Cohort/i }),
    );

    expect(screen.getByTestId("current-path")).toHaveTextContent("/refine");
  });

  it("does not show refinement inputs on the builder page", async () => {
    const user = userEvent.setup();
    renderBuilder();

    await user.click(screen.getByRole("button", { name: "include result" }));
    await user.click(screen.getByRole("button", { name: "exclude result" }));
    await user.click(
      screen.getByRole("button", { name: "include other result" }),
    );

    expect(screen.queryByRole("spinbutton", { name: "Value" })).toBeNull();
    expect(screen.queryByRole("combobox", { name: "Comparison" })).toBeNull();
  });

  describe("wiring to ConceptSearch", () => {
    it("tells the search what is included and excluded", async () => {
      const user = userEvent.setup();
      renderBuilder();
      expect(screen.getByTestId("search-included")).toBeEmptyDOMElement();

      await user.click(screen.getByRole("button", { name: "include result" }));
      expect(screen.getByTestId("search-included")).toHaveTextContent(
        "Hypertension",
      );

      await user.click(screen.getByRole("button", { name: "exclude result" }));
      expect(screen.getByTestId("search-included")).toBeEmptyDOMElement();
      expect(screen.getByTestId("search-excluded")).toHaveTextContent(
        "Hypertension",
      );
    });

    it("removes a concept when it is unmarked in the search", async () => {
      const user = userEvent.setup();
      renderBuilder();

      await user.click(screen.getByRole("button", { name: "include result" }));
      await user.click(
        screen.getByRole("button", { name: "unmark included result" }),
      );

      expect(screen.getByText("No criteria added yet")).toBeInTheDocument();
      expect(screen.getByTestId("search-included")).toBeEmptyDOMElement();
    });
  });

  describe("cohort overview", () => {
    it("asks only for the available total on page load, and shows it", async () => {
      renderBuilder();

      expect(await screen.findByText(AVAILABLE)).toBeInTheDocument();
      expect(
        screen.getByText("Include a concept to see its demographic breakdown."),
      ).toBeInTheDocument();
      expect(sentRequests()).toEqual([
        {
          url: OPEN_ENDPOINT,
          query: AVAILABLE_PARTICIPANTS_QUERY,
          variables: { filter: null },
        },
      ]);
    });

    it("shows an error instead of the counts when the page load request fails", async () => {
      failCohortApi();
      renderBuilder();

      expect(
        await screen.findByText("Couldn't load the cohort snapshot."),
      ).toBeInTheDocument();
    });

    it("shows the cohort's summary once a concept is included", async () => {
      const user = userEvent.setup();
      renderBuilder();

      await user.click(screen.getByRole("button", { name: "include result" }));

      expect(await screen.findByText(n(940))).toBeInTheDocument();
      expect(screen.getByText(`of ${AVAILABLE} available`)).toBeInTheDocument();
      expect(
        screen.getByText(`${n(940)} participants · 2 studies`),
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

    it("sends an exclude as an EXCLUDE condition, with nothing to focus on", async () => {
      const user = userEvent.setup();
      renderBuilder();

      await user.click(screen.getByRole("button", { name: "exclude result" }));

      expect(await screen.findByText(n(940))).toBeInTheDocument();
      expect(summaryRequests().at(-1)?.variables).toEqual({
        filter: { condition: { concept: "HP:0000822", selection: "EXCLUDE" } },
        focus: [],
      });
    });

    it("offers all/any once two concepts are included, and the count follows it", async () => {
      const user = userEvent.setup();
      renderBuilder();

      await user.click(screen.getByRole("button", { name: "include result" }));
      await screen.findByText(n(940));
      expect(
        screen.queryByRole("group", { name: "Inclusion logic" }),
      ).toBeNull();

      await user.click(
        screen.getByRole("button", { name: "include other result" }),
      );
      const match = screen.getByRole("group", { name: "Inclusion logic" });
      expect(
        within(match).getByRole("button", { name: "All" }),
      ).toHaveAttribute("aria-pressed", "true");
      expect(await screen.findByText(n(450))).toBeInTheDocument();
      expect(summaryRequests().at(-1)?.variables.filter).toHaveProperty("and");

      await user.click(within(match).getByRole("button", { name: "Any" }));
      expect(await screen.findByText(n(1200))).toBeInTheDocument();
      expect(summaryRequests().at(-1)?.variables.filter).toHaveProperty("or");
    });

    it("goes back to everyone available once every criterion is removed", async () => {
      const user = userEvent.setup();
      renderBuilder();

      await user.click(screen.getByRole("button", { name: "include result" }));
      await screen.findByText(n(940));
      await user.click(screen.getByRole("button", { name: "Remove" }));

      expect(await screen.findByText(AVAILABLE)).toBeInTheDocument();
    });
  });
});
