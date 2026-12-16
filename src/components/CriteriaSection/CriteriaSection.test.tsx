import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CriteriaSection from "./CriteriaSection";
import {
  getSearchItemKey,
  type SearchItem,
} from "../../api/graphql/queries/resolveTerms";
import {
  DEFAULT_VALUE_REFINEMENT,
  type ValueRefinementValue,
} from "../Refinement/ValueRefinement";

const hypertension: SearchItem = {
  __typename: "Term",
  id: "HP:0000822",
  label: "Hypertension",
  category: "biolink:PhenotypicFeature",
  description: null,
  synonyms: null,
  bdc: { studyCount: 0, studies: [], variableNames: [] },
};

const systolicBp: SearchItem = {
  __typename: "BdcConcept",
  conceptType: "HP:0000822",
  displayLabel: "Systolic blood pressure",
  bdchmType: null,
  studyCount: 12,
  studies: [],
};

describe("CriteriaSection", () => {
  it("shows the empty text and a zero count when there are no items", () => {
    render(
      <CriteriaSection
        title="Include"
        emptyText="No inclusion criteria added"
        items={[]}
        onRemove={jest.fn()}
      />,
    );

    const section = screen.getByRole("region", { name: "Include" });
    expect(
      within(section).getByText("No inclusion criteria added"),
    ).toBeInTheDocument();
    expect(within(section).getByText("0")).toBeInTheDocument();
  });

  it("renders the title and one card per item, in order", () => {
    render(
      <CriteriaSection
        emptyText="No criteria added"
        title="Include"
        items={[hypertension, systolicBp]}
        onRemove={jest.fn()}
      />,
    );

    const section = screen.getByRole("region", { name: "Include" });
    const titles = within(section)
      .getAllByRole("heading", { level: 2 })
      .map((h) => h.textContent)
      .filter((t) => t !== "Include");
    expect(titles).toEqual(["Hypertension", "Systolic blood pressure"]);
  });

  it("offers Remove, not Include/Exclude or Details", () => {
    render(
      <CriteriaSection
        title="Include"
        emptyText="No criteria added"
        items={[hypertension]}
        onRemove={jest.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Remove" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "+ Include" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Details" })).toBeNull();
  });

  it("calls onRemove with the clicked item", async () => {
    const user = userEvent.setup();
    const onRemove = jest.fn();
    render(
      <CriteriaSection
        emptyText="No criteria added"
        title="Exclude"
        items={[hypertension, systolicBp]}
        onRemove={onRemove}
      />,
    );

    await user.click(screen.getAllByRole("button", { name: "Remove" })[1]);

    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(onRemove).toHaveBeenCalledWith(systolicBp);
  });

  it("renders its children inside the section", () => {
    render(
      <CriteriaSection
        title="Include"
        emptyText="No criteria added"
        items={[hypertension]}
        onRemove={jest.fn()}
      >
        <button type="button">Match all</button>
      </CriteriaSection>,
    );

    expect(
      within(screen.getByRole("region", { name: "Include" })).getByRole(
        "button",
        { name: "Match all" },
      ),
    ).toBeInTheDocument();
  });

  describe("refinement", () => {
    const valueInputs = () =>
      screen.queryAllByRole("spinbutton", { name: "Value" });

    const renderSection = (
      props: Partial<React.ComponentProps<typeof CriteriaSection>> = {},
    ) =>
      render(
        <CriteriaSection
          title="Include"
          emptyText="No criteria added"
          items={[hypertension, systolicBp]}
          onRemove={jest.fn()}
          {...props}
        />,
      );

    it("is hidden by default, even with a handler", () => {
      renderSection({ onRefinementChange: jest.fn() });
      expect(valueInputs()).toHaveLength(0);
    });

    it("is hidden without a handler, even when requested", () => {
      renderSection({ showRefinement: true });
      expect(valueInputs()).toHaveLength(0);
    });

    it("shows one input per item", () => {
      renderSection({ showRefinement: true, onRefinementChange: jest.fn() });
      expect(valueInputs()).toHaveLength(2);
    });

    it("renders the items as a table instead of cards", () => {
      renderSection({ showRefinement: true, onRefinementChange: jest.fn() });

      expect(screen.getByRole("table")).toBeInTheDocument();
      expect(screen.getAllByRole("row")).toHaveLength(3);
    });

    it("keeps the title, count and children in the header", () => {
      renderSection({
        showRefinement: true,
        onRefinementChange: jest.fn(),
        children: <p>Match controls</p>,
      });

      const region = screen.getByRole("region", { name: "Include" });
      expect(within(region).getByText("2")).toBeInTheDocument();
      expect(within(region).getByText("Match controls")).toBeInTheDocument();
    });

    it("shows the empty text and no inputs when there are no items", () => {
      renderSection({
        items: [],
        showRefinement: true,
        onRefinementChange: jest.fn(),
      });

      expect(screen.getByText("No criteria added")).toBeInTheDocument();
      expect(valueInputs()).toHaveLength(0);
    });

    it("looks up each card's value by item key, not by code", () => {
      // hypertension and systolicBp share the code HP:0000822
      const saved: ValueRefinementValue = {
        ...DEFAULT_VALUE_REFINEMENT,
        value: 120,
      };
      renderSection({
        showRefinement: true,
        onRefinementChange: jest.fn(),
        refinements: { [getSearchItemKey(systolicBp)]: saved },
      });

      const [hypertensionInput, systolicInput] = valueInputs();
      expect(hypertensionInput).toHaveValue(null);
      expect(systolicInput).toHaveValue(120);
    });

    it("reports a change with the item that was edited", async () => {
      const user = userEvent.setup();
      const onRefinementChange = jest.fn();
      renderSection({ showRefinement: true, onRefinementChange });

      await user.type(valueInputs()[1], "9");

      expect(onRefinementChange).toHaveBeenCalledTimes(1);
      expect(onRefinementChange).toHaveBeenCalledWith(systolicBp, {
        ...DEFAULT_VALUE_REFINEMENT,
        value: 9,
      });
    });
  });
});
