import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CriteriaTable, { NO_VALUE_FILTER } from "./CriteriaTable";
import { type SearchItem } from "../../api/graphql/queries/resolveTerms";
import {
  DEFAULT_VALUE_REFINEMENT,
  type ValueRefinementValue,
} from "../Refinement/ValueRefinement";
import { getSearchItemKey } from "../../utils/searchItem";

// ---------- Fixtures ----------
// Units come from constants/measurementUnits.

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

/** One unit: mg/dL. */
const glucose = term("OMOP:4156660", "Glucose", "biolink:ClinicalMeasurement");

/** The same CURIE as glucose, as a BDC concept. */
const glucoseBdc: SearchItem = {
  __typename: "BdcConcept",
  conceptType: "OMOP:4156660",
  displayLabel: "Fasting glucose",
  bdchmType: "observation",
  studyCount: 12,
  studies: [],
};

/** Two units, so the unit is a select. */
const ratio = term(
  "OMOP:4154347",
  "Albumin to creatinine ratio",
  "biolink:ClinicalMeasurement",
);

/** A measurement with no known units. */
const systolicBp: SearchItem = {
  __typename: "BdcConcept",
  conceptType: "bdc:systolic_bp",
  displayLabel: "Systolic blood pressure",
  bdchmType: "observation",
  studyCount: 12,
  studies: [],
};

const refined = (
  overrides: Partial<ValueRefinementValue>,
): ValueRefinementValue => ({ ...DEFAULT_VALUE_REFINEMENT, ...overrides });

// ---------- Helpers ----------

const renderTable = (
  props: Partial<React.ComponentProps<typeof CriteriaTable>> = {},
) => {
  const onRemove = jest.fn();
  const onRefinementChange = jest.fn();
  render(
    <CriteriaTable
      items={[glucose, glucoseBdc]}
      onRemove={onRemove}
      onRefinementChange={onRefinementChange}
      {...props}
    />,
  );
  return { user: userEvent.setup(), onRemove, onRefinementChange };
};

const bodyRows = () => screen.getAllByRole("row").slice(1);
const rowFor = (label: string) =>
  bodyRows().find((row) =>
    within(row).getByRole("rowheader").textContent?.startsWith(label),
  )!;

const comparisonIn = (row: HTMLElement) =>
  within(row).queryByRole("combobox", { name: "Comparison" });
const valueIn = (row: HTMLElement) =>
  within(row).queryByRole("spinbutton", { name: "Value" });
const unitSelectIn = (row: HTMLElement) =>
  within(row).queryByRole("combobox", { name: "Unit" });

// ----------------------------------------------------------------------

describe("CriteriaTable", () => {
  describe("layout", () => {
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
      renderTable({ items: [hypertension, glucose] });

      const rows = bodyRows();
      expect(rows).toHaveLength(2);
      expect(within(rows[0]).getByRole("rowheader")).toHaveTextContent(
        "HypertensionHP:0000822",
      );
      expect(within(rows[1]).getByRole("rowheader")).toHaveTextContent(
        "GlucoseOMOP:4156660",
      );
    });
  });

  describe("by kind of criterion", () => {
    it("shows a condition as present, with no value fields", () => {
      renderTable({ items: [hypertension] });
      const row = rowFor("Hypertension");

      expect(within(row).getByText("Present")).toBeInTheDocument();
      expect(comparisonIn(row)).toBeNull();
      expect(valueIn(row)).toBeNull();
    });

    it("gives a measurement operator, value and its single unit as text", () => {
      renderTable({ items: [glucose] });
      const row = rowFor("Glucose");

      expect(comparisonIn(row)).toBeInTheDocument();
      expect(valueIn(row)).toBeInTheDocument();
      expect(unitSelectIn(row)).toBeNull();
      expect(within(row).getByText("mg/dL")).toBeInTheDocument();
    });

    it("offers a unit select when a measurement has several units", async () => {
      const { user } = renderTable({ items: [ratio] });

      await user.click(unitSelectIn(rowFor("Albumin"))!);

      const options = within(screen.getByRole("listbox"))
        .getAllByRole("option")
        .map((o) => o.textContent);
      expect(options).toEqual(["mg/g{creat}", "mg/g"]);
    });

    it("marks a measurement with no units as present only", () => {
      renderTable({ items: [systolicBp] });
      const row = rowFor("Systolic");

      expect(within(row).getByText("Present")).toBeInTheDocument();
      expect(
        within(row).getByRole("img", { name: NO_VALUE_FILTER }),
      ).toBeInTheDocument();
      expect(comparisonIn(row)).toBeNull();
      expect(valueIn(row)).toBeNull();
    });

    it("explains the missing value filter in a tooltip", async () => {
      const { user } = renderTable({ items: [systolicBp] });
      const icon = within(rowFor("Systolic")).getByRole("img", {
        name: NO_VALUE_FILTER,
      });

      // Focusable, so keyboard users can open the tooltip too.
      expect(icon).toHaveAttribute("tabindex", "0");
      await user.hover(icon);
      expect(await screen.findByRole("tooltip")).toHaveTextContent(
        /can only be matched by whether it was recorded/,
      );
    });

    it.each([
      ["a condition", () => hypertension, "Hypertension"],
      ["a measurement with units", () => glucose, "Glucose"],
    ])("shows no value-filter icon for %s", (_, item, label) => {
      renderTable({ items: [item()] });

      expect(
        within(rowFor(label)).queryByRole("img", { name: NO_VALUE_FILTER }),
      ).toBeNull();
    });
  });

  describe("presence wording", () => {
    it("defaults to the include wording", () => {
      renderTable({ items: [hypertension] });

      expect(
        within(rowFor("Hypertension")).getByText("Present"),
      ).toBeInTheDocument();
    });

    it.each([
      ["a condition", () => hypertension, "Hypertension"],
      ["a measurement with no units", () => systolicBp, "Systolic"],
    ])("words %s in the Exclude section as absent", (_, item, label) => {
      renderTable({ items: [item()], selection: "exclude" });
      const row = rowFor(label);

      expect(
        within(row).getByText("NOT Present or IS (Absent or null)"),
      ).toBeInTheDocument();
      expect(within(row).queryByText("Present")).toBeNull();
    });

    it("keeps the value fields for an excluded measurement with units", () => {
      renderTable({ items: [glucose], selection: "exclude" });
      const row = rowFor("Glucose");

      expect(comparisonIn(row)).toBeInTheDocument();
      expect(valueIn(row)).toBeInTheDocument();
    });
  });

  describe("values", () => {
    it("starts each measurement with nothing chosen", () => {
      renderTable({ items: [glucose] });
      const row = rowFor("Glucose");

      expect(comparisonIn(row)).toHaveTextContent("Select");
      expect(valueIn(row)).toHaveValue(null);
    });

    it("looks up each row's value by item key, not by code", () => {
      // glucose and glucoseBdc share the code OMOP:4156660
      renderTable({
        refinements: {
          [getSearchItemKey(glucoseBdc)]: refined({ value: 120 }),
        },
      });

      expect(valueIn(rowFor("Glucose"))).toHaveValue(null);
      expect(valueIn(rowFor("Fasting glucose"))).toHaveValue(120);
    });

    it("reports a change with the item that was edited", async () => {
      const { user, onRefinementChange } = renderTable();

      await user.type(valueIn(rowFor("Fasting glucose"))!, "9");

      expect(onRefinementChange).toHaveBeenCalledTimes(1);
      expect(onRefinementChange).toHaveBeenCalledWith(
        glucoseBdc,
        refined({ value: 9 }),
      );
    });
  });

  describe("actions", () => {
    const clearButton = (label: string) =>
      screen.queryByRole("button", { name: `Clear values for ${label}` });

    it("hides Clear values until a measurement has input", () => {
      renderTable({ items: [glucose] });
      expect(clearButton("Glucose")).toBeNull();
    });

    it("shows Clear values once a measurement has input", () => {
      renderTable({
        items: [glucose],
        refinements: { [getSearchItemKey(glucose)]: refined({ op: "gte" }) },
      });
      expect(clearButton("Glucose")).toBeInTheDocument();
    });

    it("never offers Clear values for a condition", () => {
      renderTable({ items: [hypertension] });
      expect(clearButton("Hypertension")).toBeNull();
    });

    it("resets every field of the row at once", async () => {
      const { user, onRefinementChange } = renderTable({
        items: [glucose],
        refinements: {
          [getSearchItemKey(glucose)]: refined({
            op: "between",
            value: 70,
            upperValue: 99,
            unit: "mg/dL",
          }),
        },
      });

      await user.click(clearButton("Glucose")!);

      expect(onRefinementChange).toHaveBeenCalledWith(
        glucose,
        DEFAULT_VALUE_REFINEMENT,
      );
    });

    it("calls onRemove with the item in the clicked row", async () => {
      const { user, onRemove } = renderTable();

      await user.click(
        screen.getByRole("button", { name: "Remove Fasting glucose" }),
      );

      expect(onRemove).toHaveBeenCalledTimes(1);
      expect(onRemove).toHaveBeenCalledWith(glucoseBdc);
    });

    it("offers Remove for every kind of criterion", () => {
      renderTable({ items: [hypertension, glucose, systolicBp] });

      for (const label of [
        "Hypertension",
        "Glucose",
        "Systolic blood pressure",
      ]) {
        expect(
          screen.getByRole("button", { name: `Remove ${label}` }),
        ).toBeInTheDocument();
      }
    });
  });
});
