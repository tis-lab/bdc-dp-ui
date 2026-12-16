import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CriteriaTable from "./CriteriaTable";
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

const renderTable = (
  props: Partial<React.ComponentProps<typeof CriteriaTable>> = {},
) => {
  const onRemove = jest.fn();
  const onRefinementChange = jest.fn();
  render(
    <CriteriaTable
      items={[hypertension, systolicBp]}
      onRemove={onRemove}
      onRefinementChange={onRefinementChange}
      {...props}
    />,
  );
  return { user: userEvent.setup(), onRemove, onRefinementChange };
};

const bodyRows = () => screen.getAllByRole("row").slice(1);

describe("CriteriaTable", () => {
  it("labels the concept, operator, value, unit and actions columns", () => {
    renderTable();

    const headers = screen
      .getAllByRole("columnheader")
      .map((h) => h.textContent || h.getAttribute("aria-label"));
    expect(headers).toEqual([
      "Concept",
      "Operator",
      "Value",
      "Unit",
      "Actions",
    ]);
  });

  it("renders one row per item, in order, with its name and code", () => {
    renderTable();

    const rows = bodyRows();
    expect(rows).toHaveLength(2);
    expect(within(rows[0]).getByRole("rowheader")).toHaveTextContent(
      "HypertensionHP:0000822",
    );
    expect(within(rows[1]).getByRole("rowheader")).toHaveTextContent(
      "Systolic blood pressureHP:0000822",
    );
  });

  it("gives each row its own operator, value and unit fields", () => {
    renderTable();

    for (const row of bodyRows()) {
      expect(
        within(row).getByRole("combobox", { name: "Comparison" }),
      ).toBeInTheDocument();
      expect(
        within(row).getByRole("spinbutton", { name: "Value" }),
      ).toBeInTheDocument();
      expect(
        within(row).getByRole("combobox", { name: "Unit" }),
      ).toBeInTheDocument();
    }
  });

  it("starts each row from the default refinement", () => {
    renderTable();

    const row = bodyRows()[0];
    expect(
      within(row).getByRole("combobox", { name: "Comparison" }),
    ).toHaveTextContent("≥");
    expect(within(row).getByRole("spinbutton", { name: "Value" })).toHaveValue(
      null,
    );
    expect(
      within(row).getByRole("combobox", { name: "Unit" }),
    ).toHaveTextContent("mg");
  });

  it("looks up each row's value by item key, not by code", () => {
    // hypertension and systolicBp share the code HP:0000822
    const saved: ValueRefinementValue = {
      ...DEFAULT_VALUE_REFINEMENT,
      value: 120,
    };
    renderTable({ refinements: { [getSearchItemKey(systolicBp)]: saved } });

    const [first, second] = bodyRows();
    expect(
      within(first).getByRole("spinbutton", { name: "Value" }),
    ).toHaveValue(null);
    expect(
      within(second).getByRole("spinbutton", { name: "Value" }),
    ).toHaveValue(120);
  });

  it("reports a change with the item that was edited", async () => {
    const { user, onRefinementChange } = renderTable();

    await user.type(
      within(bodyRows()[1]).getByRole("spinbutton", { name: "Value" }),
      "9",
    );

    expect(onRefinementChange).toHaveBeenCalledTimes(1);
    expect(onRefinementChange).toHaveBeenCalledWith(systolicBp, {
      ...DEFAULT_VALUE_REFINEMENT,
      value: 9,
    });
  });

  it("calls onRemove with the item in the clicked row", async () => {
    const { user, onRemove } = renderTable();

    await user.click(
      within(bodyRows()[1]).getByRole("button", { name: "Remove" }),
    );

    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(onRemove).toHaveBeenCalledWith(systolicBp);
  });
});
