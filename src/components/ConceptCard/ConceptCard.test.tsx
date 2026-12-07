import {
  render,
  screen,
  waitForElementToBeRemoved,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ConceptCard from "./ConceptCard";
import type { SearchItem } from "../../api/graphql/queries/resolveTerms";
import {
  DEFAULT_VALUE_REFINEMENT,
  type ValueRefinementValue,
} from "../Refinement/ValueRefinement";

// ----------------------------------------------------------------------

/* Mocks */

// Stub so these tests don't depend on ConceptCardDetails' internals;
// it has its own tests. Props are exposed so we can check what's passed.
jest.mock("./ConceptCardDetails", () => ({
  __esModule: true,
  default: ({
    category,
    description,
    variableNames,
  }: {
    category?: string;
    description?: string | null;
    variableNames?: string[];
  }) => (
    <div
      data-testid="concept-details"
      data-category={category ?? ""}
      data-variable-names={(variableNames ?? []).join(",")}
    >
      {description}
    </div>
  ),
}));

// ----------------------------------------------------------------------

/* Fixtures & helpers */

type TermItem = Extract<SearchItem, { __typename: "Term" }>;
type BdcConceptItem = Extract<SearchItem, { __typename: "BdcConcept" }>;

const asthma: TermItem = {
  __typename: "Term",
  id: "C0004096",
  label: "Asthma",
  category: "biolink:Disease",
  description: "A chronic inflammatory disease of the airways.",
  synonyms: null,
  bdc: { studyCount: 0, studies: [], variableNames: [] },
};

const harmonizedAsthma: TermItem = {
  ...asthma,
  bdc: {
    studyCount: 3,
    studies: ["ARIC", "CHS", "MESA"],
    variableNames: ["asthma_dx", "asthma_ever"],
  },
};

const systolicBp: BdcConceptItem = {
  __typename: "BdcConcept",
  conceptType: "HP:0000822",
  displayLabel: "Systolic blood pressure",
  bdchmType: "observation",
  studyCount: 12,
  studies: ["ARIC", "CHS"],
};

type CardProps = Partial<Parameters<typeof ConceptCard>[0]>;

function renderCard(props: CardProps = {}) {
  return render(<ConceptCard concept={asthma} isFirst isLast {...props} />);
}

const withActions = ({
  onInclude = jest.fn(),
  onExclude = jest.fn(),
} = {}) => ({
  actions: [
    { label: "+ Include", onClick: onInclude },
    { label: "+ Exclude", onClick: onExclude },
  ],
});

const getDetailsButton = () => screen.getByRole("button", { name: "Details" });
const getIncludeButton = () =>
  screen.getByRole("button", { name: "+ Include" });
const getExcludeButton = () =>
  screen.getByRole("button", { name: "+ Exclude" });
const queryDetails = () => screen.queryByTestId("concept-details");
const queryHarmonizedBadge = () => screen.queryByText("Harmonized Variable");

async function openDetails() {
  const user = userEvent.setup();
  await user.click(getDetailsButton());
  return queryDetails();
}

afterEach(() => {
  jest.restoreAllMocks();
});

// ----------------------------------------------------------------------

describe("ConceptCard", () => {
  describe("content", () => {
    it("shows the label as a level-2 heading", () => {
      renderCard();
      expect(
        screen.getByRole("heading", { level: 2, name: "Asthma" }),
      ).toBeInTheDocument();
    });

    it("shows the concept id", () => {
      renderCard();
      expect(screen.getByText(/^C0004096\b/)).toBeInTheDocument();
    });

    it("does not show the Harmonized Variable badge for a term", () => {
      renderCard();
      expect(queryHarmonizedBadge()).not.toBeInTheDocument();
    });
  });

  // The meta line shows a placeholder ("x studies") until the count is wired up.
  // Fill these in then; remember 0 can mean the index is off, not "no studies".
  describe("study count", () => {
    it.todo("shows how many studies the concept is harmonized in");
    it.todo("uses the singular for one study");
    it.todo("does not present 0 as BDC having nothing");
  });

  describe("details", () => {
    it("is collapsed by default", () => {
      renderCard();
      expect(getDetailsButton()).toHaveAttribute("aria-expanded", "false");
      expect(queryDetails()).not.toBeInTheDocument();
    });

    it("expands when Details is clicked", async () => {
      renderCard();

      await openDetails();

      expect(getDetailsButton()).toHaveAttribute("aria-expanded", "true");
      expect(queryDetails()).toBeInTheDocument();
    });

    it("points aria-controls at the panel containing the details", async () => {
      renderCard();

      await openDetails();

      const panelId = getDetailsButton().getAttribute("aria-controls");
      expect(panelId).toBeTruthy();
      const panel = document.getElementById(panelId!);
      expect(panel).toContainElement(queryDetails());
    });

    it("passes the concept's category and description", async () => {
      renderCard();

      const details = await openDetails();

      expect(details).toHaveAttribute("data-category", "biolink:Disease");
      expect(details).toHaveTextContent(
        "A chronic inflammatory disease of the airways.",
      );
    });

    it("passes the names of the variables mapped to the concept", async () => {
      renderCard({ concept: harmonizedAsthma });

      const details = await openDetails();

      expect(details).toHaveAttribute(
        "data-variable-names",
        "asthma_dx,asthma_ever",
      );
    });

    it("passes no variable names when none are mapped", async () => {
      renderCard();

      const details = await openDetails();

      expect(details).toHaveAttribute("data-variable-names", "");
    });

    it("collapses and unmounts when Details is clicked again", async () => {
      const user = userEvent.setup();
      renderCard();
      await user.click(getDetailsButton());
      const details = queryDetails();

      await user.click(getDetailsButton());

      expect(getDetailsButton()).toHaveAttribute("aria-expanded", "false");
      // unmountOnExit removes it once the collapse transition finishes
      await waitForElementToBeRemoved(details);
    });

    it("gives each card its own details panel id", () => {
      render(
        <>
          <ConceptCard concept={asthma} isFirst isLast={false} />
          <ConceptCard
            concept={{ ...asthma, id: "C0264408", label: "Childhood asthma" }}
            isFirst={false}
            isLast
          />
        </>,
      );

      const ids = screen
        .getAllByRole("button", { name: "Details" })
        .map((b) => b.getAttribute("aria-controls"));
      expect(new Set(ids).size).toBe(2);
    });

    it("toggles each card independently", async () => {
      const user = userEvent.setup();
      render(
        <>
          <ConceptCard concept={asthma} isFirst isLast={false} />
          <ConceptCard
            concept={{ ...asthma, id: "C0264408", label: "Childhood asthma" }}
            isFirst={false}
            isLast
          />
        </>,
      );
      const [first, second] = screen.getAllByRole("button", {
        name: "Details",
      });

      await user.click(second);

      expect(first).toHaveAttribute("aria-expanded", "false");
      expect(second).toHaveAttribute("aria-expanded", "true");
      expect(screen.getAllByTestId("concept-details")).toHaveLength(1);
    });
  });

  describe("harmonized variable", () => {
    it("shows the label as a level-2 heading", () => {
      renderCard({ concept: systolicBp });
      expect(
        screen.getByRole("heading", {
          level: 2,
          name: "Systolic blood pressure",
        }),
      ).toBeInTheDocument();
    });

    it("shows the Harmonized Variable badge", () => {
      renderCard({ concept: systolicBp });
      expect(queryHarmonizedBadge()).toBeInTheDocument();
    });

    it("shows the concept code as its identifier", () => {
      renderCard({ concept: systolicBp });
      expect(screen.getByText(/^HP:0000822\b/)).toBeInTheDocument();
    });

    it.each([
      ["condition", "Condition"],
      ["drugexposure", "Drug Exposure"],
    ])("passes the type %j as the category %j", async (bdchmType, expected) => {
      renderCard({ concept: { ...systolicBp, bdchmType } });

      const details = await openDetails();

      expect(details).toHaveAttribute("data-category", expected);
    });

    it("passes no category when the type is null", async () => {
      renderCard({ concept: { ...systolicBp, bdchmType: null } });

      const details = await openDetails();

      expect(details).toHaveAttribute("data-category", "");
    });

    it("passes no description or variable names", async () => {
      renderCard({ concept: systolicBp });

      const details = await openDetails();

      expect(details).toBeEmptyDOMElement();
      expect(details).toHaveAttribute("data-variable-names", "");
    });

    it("calls an action with the variable", async () => {
      const user = userEvent.setup();
      const onInclude = jest.fn();
      renderCard({ concept: systolicBp, ...withActions({ onInclude }) });

      await user.click(getIncludeButton());

      expect(onInclude).toHaveBeenCalledWith(systolicBp);
    });
  });

  describe("actions", () => {
    it("renders one button per action, in order", () => {
      renderCard(withActions());

      const buttons = screen
        .getAllByRole("button")
        .filter((b) => b.textContent !== "Details");
      expect(buttons.map((b) => b.textContent)).toEqual([
        "+ Include",
        "+ Exclude",
      ]);
    });

    it("renders no action buttons when none are given", () => {
      renderCard();

      expect(screen.queryByRole("button", { name: "+ Include" })).toBeNull();
      expect(screen.queryByRole("button", { name: "+ Exclude" })).toBeNull();
    });

    it("calls only the clicked action, with the concept", async () => {
      const user = userEvent.setup();
      const onInclude = jest.fn();
      const onExclude = jest.fn();
      renderCard(withActions({ onInclude, onExclude }));

      await user.click(getExcludeButton());

      expect(onExclude).toHaveBeenCalledTimes(1);
      expect(onExclude).toHaveBeenCalledWith(asthma);
      expect(onInclude).not.toHaveBeenCalled();
    });

    it("does not toggle details when an action is clicked", async () => {
      const user = userEvent.setup();
      renderCard(withActions());

      await user.click(getIncludeButton());

      expect(getDetailsButton()).toHaveAttribute("aria-expanded", "false");
    });
    it("renders an icon action as a button named by its label", async () => {
      const user = userEvent.setup();
      const onRemove = jest.fn();
      renderCard({
        actions: [
          {
            label: "Remove",
            icon: <span data-testid="remove-icon" />,
            onClick: onRemove,
          },
        ],
      });

      const button = screen.getByRole("button", { name: "Remove" });
      expect(button).toContainElement(screen.getByTestId("remove-icon"));
      expect(button).not.toHaveTextContent("Remove");

      await user.click(button);
      expect(onRemove).toHaveBeenCalledWith(asthma);
    });

    it("marks a selected action as pressed", () => {
      renderCard({
        actions: [
          { label: "+ Include", onClick: jest.fn(), selected: true },
          { label: "+ Exclude", onClick: jest.fn() },
        ],
      });

      expect(getIncludeButton()).toHaveAttribute("aria-pressed", "true");
      expect(getExcludeButton()).not.toHaveAttribute("aria-pressed", "true");
    });
  });

  describe("refinement", () => {
    const queryValue = () =>
      screen.queryByRole("spinbutton", { name: "Value" });
    const getComparison = () =>
      screen.getByRole("combobox", { name: "Comparison" });

    it("is hidden by default", () => {
      renderCard({ onRefinementChange: jest.fn() });
      expect(queryValue()).toBeNull();
    });

    it("is hidden without a change handler, even when requested", () => {
      renderCard({ showRefinement: true });
      expect(queryValue()).toBeNull();
    });

    it("starts from the default when no value is given", () => {
      renderCard({ showRefinement: true, onRefinementChange: jest.fn() });

      expect(queryValue()).toHaveValue(null);
      expect(getComparison()).toHaveTextContent("≥");
    });

    it("shows the value it is given", () => {
      const value: ValueRefinementValue = {
        kind: "value",
        op: "lte",
        value: 140,
        unit: "g",
      };
      renderCard({
        showRefinement: true,
        refinementValue: value,
        onRefinementChange: jest.fn(),
      });

      expect(queryValue()).toHaveValue(140);
      expect(getComparison()).toHaveTextContent("≤");
    });

    it("reports the full next value when the number changes", async () => {
      const user = userEvent.setup();
      const onRefinementChange = jest.fn();
      renderCard({ showRefinement: true, onRefinementChange });

      await user.type(queryValue()!, "7");

      expect(onRefinementChange).toHaveBeenCalledTimes(1);
      expect(onRefinementChange).toHaveBeenCalledWith({
        ...DEFAULT_VALUE_REFINEMENT,
        value: 7,
      });
    });

    it("works on a compact card, as in the criteria list", () => {
      renderCard({
        compact: true,
        showRefinement: true,
        onRefinementChange: jest.fn(),
      });
      expect(queryValue()).toBeInTheDocument();
    });
  });

  describe("compact", () => {
    it("shows only the name and code", () => {
      renderCard({ concept: systolicBp, compact: true });

      expect(screen.getByText("Systolic blood pressure")).toBeInTheDocument();
      expect(screen.getByText("HP:0000822")).toBeInTheDocument();
      expect(queryHarmonizedBadge()).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Details" })).toBeNull();
    });
  });

  describe("position props", () => {
    it.each([
      { isFirst: true, isLast: true },
      { isFirst: true, isLast: false },
      { isFirst: false, isLast: false },
      { isFirst: false, isLast: true },
    ])(
      "does not forward isFirst/isLast to the DOM ($isFirst, $isLast)",
      ({ isFirst, isLast }) => {
        // React logs an "unknown prop" error if these leak through styled()
        const errorSpy = jest
          .spyOn(console, "error")
          .mockImplementation(() => {});

        renderCard({ isFirst, isLast });

        expect(errorSpy).not.toHaveBeenCalled();
      },
    );
  });
});
