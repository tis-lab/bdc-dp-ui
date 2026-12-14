import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  DEFAULT_VALUE_REFINEMENT,
  OperatorField,
  UnitField,
  ValueField,
  hasRefinementInput,
  type ValueRefinementValue,
} from "./ValueRefinement";

// ----------------------------------------------------------------------

const saved: ValueRefinementValue = {
  kind: "value",
  op: "lte",
  value: 140,
  upperValue: null,
  unit: "g",
};

const between: ValueRefinementValue = {
  kind: "value",
  op: "between",
  value: 100,
  upperValue: 140,
  unit: "mg",
};

const setup = (
  value: ValueRefinementValue = DEFAULT_VALUE_REFINEMENT,
  units: string[] = ["mg", "g"],
) => {
  const onChange = jest.fn();
  const user = userEvent.setup();
  render(
    <>
      <OperatorField value={value} onChange={onChange} />
      <ValueField value={value} onChange={onChange} />
      <UnitField value={value} onChange={onChange} units={units} />
    </>,
  );
  return { user, onChange };
};

const comparison = () => screen.getByRole("combobox", { name: "Comparison" });
const valueInput = () => screen.getByRole("spinbutton", { name: "Value" });
const minInput = () =>
  screen.getByRole("spinbutton", { name: "Minimum value" });
const maxInput = () =>
  screen.queryByRole("spinbutton", { name: "Maximum value" });
const unitSelect = () => screen.queryByRole("combobox", { name: "Unit" });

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

describe("hasRefinementInput", () => {
  it("is false for the default, empty refinement", () => {
    expect(hasRefinementInput(DEFAULT_VALUE_REFINEMENT)).toBe(false);
  });

  it.each([
    ["a comparison", { op: "gte" }],
    ["a value", { value: 5 }],
    ["a value of 0", { value: 0 }],
    ["an upper value", { upperValue: 10 }],
    ["a unit", { unit: "mg" }],
  ] as const)("is true once %s is set", (_, change) => {
    expect(
      hasRefinementInput({ ...DEFAULT_VALUE_REFINEMENT, ...change }),
    ).toBe(true);
  });
});

describe("refinement fields", () => {
  describe("display", () => {
    it("starts with no comparison, an empty value and no unit chosen", () => {
      setup();

      expect(comparison()).toHaveTextContent("Select");
      expect(valueInput()).toHaveValue(null);
      expect(valueInput()).toHaveAttribute("placeholder", "Enter value");
      expect(unitSelect()).toHaveTextContent("Select");
    });

    it("shows a saved value", () => {
      setup(saved);

      expect(comparison()).toHaveTextContent("≤");
      expect(valueInput()).toHaveValue(140);
      expect(unitSelect()).toHaveTextContent(/^g$/);
    });

    it("shows 0 as a value, not as empty", () => {
      setup({ ...DEFAULT_VALUE_REFINEMENT, value: 0 });
      expect(valueInput()).toHaveValue(0);
    });

    it("offers every comparison, in order", async () => {
      const { user } = setup();

      await user.click(comparison());

      const options = within(screen.getByRole("listbox"))
        .getAllByRole("option")
        .map((o) => o.textContent);
      expect(options).toEqual(["=", ">", "≥", "<", "≤", "between"]);
    });

    it("allows decimal values", () => {
      setup();
      expect(valueInput()).toHaveAttribute("step", "any");
    });
  });

  describe("between", () => {
    it("shows a single value input for other comparisons", () => {
      setup(saved);
      expect(maxInput()).toBeNull();
    });

    it("shows min and max inputs", () => {
      setup(between);

      expect(minInput()).toHaveValue(100);
      expect(minInput()).toHaveAttribute("placeholder", "Min");
      expect(maxInput()).toHaveValue(140);
      expect(maxInput()).toHaveAttribute("placeholder", "Max");
    });

    it("flags a max below the min", () => {
      setup({ ...between, value: 140, upperValue: 100 });
      expect(maxInput()).toHaveAttribute("aria-invalid", "true");
    });

    it("accepts a max equal to the min", () => {
      setup({ ...between, value: 120, upperValue: 120 });
      expect(maxInput()).toHaveAttribute("aria-invalid", "false");
    });

    it("does not flag the range while one end is empty", () => {
      setup({ ...between, upperValue: null });
      expect(maxInput()).toHaveAttribute("aria-invalid", "false");
    });

    it("reports a typed max, keeping the other fields", async () => {
      const { user, onChange } = setup({ ...between, upperValue: null });

      await user.type(maxInput()!, "9");

      expect(onChange).toHaveBeenCalledWith({ ...between, upperValue: 9 });
    });

    it("reports null, not 0, when the max is cleared", async () => {
      const { user, onChange } = setup(between);

      await user.clear(maxInput()!);

      expect(onChange).toHaveBeenCalledWith({ ...between, upperValue: null });
    });
  });

  describe("units", () => {
    it("offers every unit in a select when there are several", async () => {
      const { user } = setup(DEFAULT_VALUE_REFINEMENT, ["mg", "g", "kg"]);

      await user.click(unitSelect()!);

      const options = within(screen.getByRole("listbox"))
        .getAllByRole("option")
        .map((o) => o.textContent);
      expect(options).toEqual(["mg", "g", "kg"]);
    });

    it("shows a single unit as plain text, not a select", () => {
      setup(DEFAULT_VALUE_REFINEMENT, ["mmHg"]);

      expect(unitSelect()).toBeNull();
      expect(screen.getByText("mmHg")).toBeInTheDocument();
    });

    // Bug: with one unit the stored unit stays null while the row shows
    // "mmHg". Remove .failing once the component reports the only unit.
    it.failing("reports the only unit when there is just one", async () => {
      const { user, onChange } = setup(DEFAULT_VALUE_REFINEMENT, ["mmHg"]);

      await user.type(valueInput(), "5");

      expect(onChange).toHaveBeenCalledWith(
        expect.objectContaining({ unit: "mmHg" }),
      );
    });

    it("shows no unit at all when there are none", () => {
      setup(DEFAULT_VALUE_REFINEMENT, []);

      expect(unitSelect()).toBeNull();
      expect(screen.queryByText("mg")).toBeNull();
    });
  });

  describe("changes", () => {
    it("reports a typed number, keeping the other fields", async () => {
      const { user, onChange } = setup(saved);

      await user.type(valueInput(), "5");

      // The parent owns the value; typing "5" after 140 reports 1405.
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith({ ...saved, value: 1405 });
    });

    it("reports a typed number from empty", async () => {
      const { user, onChange } = setup();

      await user.type(valueInput(), "7");

      expect(onChange).toHaveBeenCalledWith({
        ...DEFAULT_VALUE_REFINEMENT,
        value: 7,
      });
    });

    it("reports a decimal as a number", async () => {
      const { user, onChange } = setup({
        ...DEFAULT_VALUE_REFINEMENT,
        value: 2,
      });

      await user.type(valueInput(), ".5");

      expect(onChange).toHaveBeenLastCalledWith({
        ...DEFAULT_VALUE_REFINEMENT,
        value: 2.5,
      });
    });

    it("reports null, not 0, when the value is cleared", async () => {
      const { user, onChange } = setup(saved);

      await user.clear(valueInput());

      expect(onChange).toHaveBeenCalledWith({ ...saved, value: null });
    });

    it("reports a new comparison, keeping the other fields", async () => {
      const { user, onChange } = setup(saved);

      await pick(user, comparison(), "≥");

      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith({ ...saved, op: "gte" });
    });

    it("reports between as a comparison, keeping the value", async () => {
      const { user, onChange } = setup(saved);

      await pick(user, comparison(), "between");

      expect(onChange).toHaveBeenCalledWith({ ...saved, op: "between" });
    });

    it("reports a new unit, keeping the other fields", async () => {
      const { user, onChange } = setup(saved);

      await pick(user, unitSelect()!, "mg");

      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith({ ...saved, unit: "mg" });
    });

    it("does not report anything on render", () => {
      const { onChange } = setup(saved);
      expect(onChange).not.toHaveBeenCalled();
    });
  });
});
