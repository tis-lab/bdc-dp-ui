import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CriteriaSection from "./CriteriaSection";
import { type SearchItem } from "../../api/graphql/queries/resolveTerms";
import {
  DEFAULT_VALUE_REFINEMENT,
  type ValueRefinementValue,
} from "../Refinement/ValueRefinement";
import { getSearchItemKey } from "../../utils/searchItem";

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
        selection="include"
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
        selection="include"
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
        selection="include"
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
        selection="exclude"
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
        selection="include"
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
    // Only measurements with known units get value inputs; see unitsFor.
    const glucose: SearchItem = {
      __typename: "Term",
      id: "OMOP:4156660",
      label: "Glucose",
      category: "biolink:ClinicalMeasurement",
      description: null,
      synonyms: null,
      bdc: { studyCount: 0, studies: [], variableNames: [] },
    };
    // The same code as glucose, as a BDC concept.
    const glucoseBdc: SearchItem = {
      __typename: "BdcConcept",
      conceptType: "OMOP:4156660",
      displayLabel: "Fasting glucose",
      bdchmType: "observation",
      studyCount: 12,
      studies: [],
    };

    const valueInputs = () =>
      screen.queryAllByRole("spinbutton", { name: "Value" });

    const renderSection = (
      props: Partial<React.ComponentProps<typeof CriteriaSection>> = {},
    ) =>
      render(
        <CriteriaSection
          title="Include"
          emptyText="No criteria added"
          items={[glucose, glucoseBdc]}
          onRemove={jest.fn()}
          selection="include"
          {...props}
        />,
      );

    it("is hidden by default, even with a handler", () => {
      renderSection({ onRefinementChange: jest.fn() });

      expect(valueInputs()).toHaveLength(0);
      expect(screen.queryByRole("table")).toBeNull();
    });

    it("is hidden without a handler, even when requested", () => {
      renderSection({ showRefinement: true });

      expect(valueInputs()).toHaveLength(0);
      expect(screen.queryByRole("table")).toBeNull();
    });

    it("renders the items as a table instead of cards", () => {
      renderSection({ showRefinement: true, onRefinementChange: jest.fn() });

      expect(screen.getByRole("table")).toBeInTheDocument();
      // A header row plus one row per item.
      expect(screen.getAllByRole("row")).toHaveLength(3);
      expect(screen.queryByRole("heading", { level: 2 })).toBeNull();
    });

    it("shows a value input for each measurement", () => {
      renderSection({ showRefinement: true, onRefinementChange: jest.fn() });
      expect(valueInputs()).toHaveLength(2);
    });

    it("shows a condition as present, with no value input", () => {
      renderSection({
        items: [hypertension],
        showRefinement: true,
        onRefinementChange: jest.fn(),
      });

      expect(screen.getByText("Present")).toBeInTheDocument();
      expect(valueInputs()).toHaveLength(0);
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

    it("shows the empty text and no table when there are no items", () => {
      renderSection({
        items: [],
        showRefinement: true,
        onRefinementChange: jest.fn(),
      });

      expect(screen.getByText("No criteria added")).toBeInTheDocument();
      expect(screen.queryByRole("table")).toBeNull();
    });

    it("looks up each row's value by item key, not by code", () => {
      // glucose and glucoseBdc share the code OMOP:4156660
      const saved: ValueRefinementValue = {
        ...DEFAULT_VALUE_REFINEMENT,
        value: 120,
      };
      renderSection({
        showRefinement: true,
        onRefinementChange: jest.fn(),
        refinements: { [getSearchItemKey(glucoseBdc)]: saved },
      });

      const [glucoseInput, glucoseBdcInput] = valueInputs();
      expect(glucoseInput).toHaveValue(null);
      expect(glucoseBdcInput).toHaveValue(120);
    });

    it("reports a change with the item that was edited", async () => {
      const user = userEvent.setup();
      const onRefinementChange = jest.fn();
      renderSection({ showRefinement: true, onRefinementChange });

      await user.type(valueInputs()[1], "9");

      expect(onRefinementChange).toHaveBeenCalledTimes(1);
      expect(onRefinementChange).toHaveBeenCalledWith(glucoseBdc, {
        ...DEFAULT_VALUE_REFINEMENT,
        value: 9,
      });
    });

    it("removes through the row's named Remove button", async () => {
      const user = userEvent.setup();
      const onRemove = jest.fn();
      renderSection({
        showRefinement: true,
        onRefinementChange: jest.fn(),
        onRemove,
      });

      await user.click(
        screen.getByRole("button", { name: "Remove Fasting glucose" }),
      );

      expect(onRemove).toHaveBeenCalledWith(glucoseBdc);
    });
  });
});
