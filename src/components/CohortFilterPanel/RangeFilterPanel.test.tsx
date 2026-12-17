import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import RangeFilterPanel from "./RangeFilterPanel";
import { RangeDef, RangeValue } from "../../utils/filters";

// ----------------------------------------------------------------------

const age: RangeDef = {
  key: "age",
  kind: "range",
  label: "Age",
  unit: "years",
  lo: 0,
  hi: 120,
};

/** Age as the page defines it: whole years, at least a 10-year span. */
const strictAge: RangeDef = { ...age, integer: true, minSpan: 10 };

const setup = ({
  initial,
  canClear = false,
  def = age,
}: { initial?: RangeValue; canClear?: boolean; def?: RangeDef } = {}) => {
  const onApply = jest.fn();
  const onClear = jest.fn();
  const onCancel = jest.fn();
  const user = userEvent.setup();
  render(
    <RangeFilterPanel
      def={def}
      initial={initial}
      canClear={canClear}
      onApply={onApply}
      onClear={onClear}
      onCancel={onCancel}
    />,
  );
  return { user, onApply, onClear, onCancel };
};

const min = () => screen.getByRole("spinbutton", { name: "Min" });
const max = () => screen.getByRole("spinbutton", { name: "Max" });
const opButton = (name: "Between" | "At least (≥)" | "At most (≤)") =>
  screen.getByRole("button", { name });
const message = () => screen.queryByRole("alert");
const applyButton = () => screen.getByRole("button", { name: "Apply" });
const clearButton = () => screen.getByRole("button", { name: "Clear filter" });

// ----------------------------------------------------------------------

describe("RangeFilterPanel", () => {
  describe("display", () => {
    it("shows the filter's label as a heading", () => {
      setup();
      expect(screen.getByRole("heading", { name: "Age" })).toBeInTheDocument();
    });

    it("uses the definition's bounds as placeholders", () => {
      setup();
      expect(min()).toHaveAttribute("placeholder", "0");
      expect(max()).toHaveAttribute("placeholder", "120");
    });

    it("starts empty with Between selected", () => {
      setup();
      expect(min()).toHaveValue(null);
      expect(max()).toHaveValue(null);
      expect(screen.getByRole("button", { name: "Between" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
    });

    it("offers Between, At least and At most", () => {
      setup();
      for (const name of ["Between", "At least (≥)", "At most (≤)"] as const) {
        expect(opButton(name)).toBeEnabled();
      }
    });

    it("fills in a saved At least value", () => {
      setup({ initial: { op: "gte", min: 65, max: null }, canClear: true });

      expect(opButton("At least (≥)")).toHaveAttribute("aria-pressed", "true");
      expect(
        screen.getByRole("spinbutton", { name: "Minimum age" }),
      ).toHaveValue(65);
      expect(screen.queryByRole("spinbutton", { name: "Max" })).toBeNull();
    });

    it("fills in a saved value", () => {
      setup({ initial: { op: "between", min: 40, max: 75 }, canClear: true });
      expect(min()).toHaveValue(40);
      expect(max()).toHaveValue(75);
    });

    it("fills in 0 as a value, not as empty", () => {
      setup({ initial: { op: "between", min: 0, max: 17 } });
      expect(min()).toHaveValue(0);
    });
  });

  describe("Apply", () => {
    it("is disabled while both fields are empty", () => {
      setup();
      expect(applyButton()).toBeDisabled();
    });

    it("is disabled with only a min", async () => {
      const { user } = setup();
      await user.type(min(), "40");
      expect(applyButton()).toBeDisabled();
    });

    it("is disabled with only a max", async () => {
      const { user } = setup();
      await user.type(max(), "75");
      expect(applyButton()).toBeDisabled();
    });

    it("is disabled when min is greater than max", async () => {
      const { user } = setup();
      await user.type(min(), "80");
      await user.type(max(), "75");
      expect(applyButton()).toBeDisabled();
    });

    it("is disabled when min equals max, and says why", async () => {
      const { user } = setup();
      await user.type(min(), "50");
      await user.type(max(), "50");

      expect(applyButton()).toBeDisabled();
      expect(message()).toHaveTextContent("Max must be greater than min.");
    });

    it("sends the range as numbers", async () => {
      const { user, onApply } = setup();

      await user.type(min(), "40");
      await user.type(max(), "75");
      await user.click(applyButton());

      expect(onApply).toHaveBeenCalledTimes(1);
      expect(onApply).toHaveBeenCalledWith({ op: "between", min: 40, max: 75 });
    });

    it("sends an edited saved value", async () => {
      const { user, onApply } = setup({
        initial: { op: "between", min: 40, max: 75 },
        canClear: true,
      });

      await user.clear(max());
      await user.type(max(), "65");
      await user.click(applyButton());

      expect(onApply).toHaveBeenCalledWith({ op: "between", min: 40, max: 65 });
    });
  });

  describe("At least and At most", () => {
    it("asks only for a minimum with At least", async () => {
      const { user } = setup();

      await user.click(opButton("At least (≥)"));

      expect(
        screen.getByRole("spinbutton", { name: "Minimum age" }),
      ).toBeInTheDocument();
      expect(screen.queryByRole("spinbutton", { name: "Max" })).toBeNull();
      expect(
        screen.queryByRole("spinbutton", { name: "Maximum age" }),
      ).toBeNull();
    });

    it("asks only for a maximum with At most", async () => {
      const { user } = setup();

      await user.click(opButton("At most (≤)"));

      expect(
        screen.getByRole("spinbutton", { name: "Maximum age" }),
      ).toBeInTheDocument();
      expect(screen.queryByRole("spinbutton", { name: "Min" })).toBeNull();
    });

    it("sends At least with no max", async () => {
      const { user, onApply } = setup();

      await user.click(opButton("At least (≥)"));
      await user.type(
        screen.getByRole("spinbutton", { name: "Minimum age" }),
        "65",
      );
      await user.click(applyButton());

      expect(onApply).toHaveBeenCalledWith({ op: "gte", min: 65, max: null });
    });

    it("sends At most with no min", async () => {
      const { user, onApply } = setup();

      await user.click(opButton("At most (≤)"));
      await user.type(
        screen.getByRole("spinbutton", { name: "Maximum age" }),
        "17",
      );
      await user.click(applyButton());

      expect(onApply).toHaveBeenCalledWith({ op: "lte", min: null, max: 17 });
    });

    it("drops the unused bound even if one was typed before switching", async () => {
      const { user, onApply } = setup();

      await user.type(min(), "40");
      await user.type(max(), "75");
      await user.click(opButton("At least (≥)"));
      await user.click(applyButton());

      expect(onApply).toHaveBeenCalledWith({ op: "gte", min: 40, max: null });
    });

    it("keeps a typed max when switching to At least", async () => {
      const { user } = setup();

      await user.type(max(), "75");
      await user.click(opButton("At least (≥)"));

      expect(
        screen.getByRole("spinbutton", { name: "Minimum age" }),
      ).toHaveValue(75);
    });

    it("keeps a typed min when switching to At most", async () => {
      const { user } = setup();

      await user.type(min(), "40");
      await user.click(opButton("At most (≤)"));

      expect(
        screen.getByRole("spinbutton", { name: "Maximum age" }),
      ).toHaveValue(40);
    });

    it("ignores a click on the selected comparison", async () => {
      const { user } = setup();

      await user.click(opButton("Between"));

      expect(opButton("Between")).toHaveAttribute("aria-pressed", "true");
    });
  });

  describe("validation", () => {
    it("shows no message while a field is still empty", async () => {
      const { user } = setup();
      await user.type(min(), "40");

      expect(message()).toBeNull();
    });

    it("rejects a value outside the definition's bounds", async () => {
      const { user } = setup();
      await user.type(min(), "40");
      await user.type(max(), "130");

      expect(applyButton()).toBeDisabled();
      expect(message()).toHaveTextContent("Enter a value from 0 to 120.");
    });

    it("rejects decimals when the filter takes whole numbers", async () => {
      const { user } = setup({ def: strictAge });
      await user.type(min(), "40.5");
      await user.type(max(), "75");

      expect(applyButton()).toBeDisabled();
      expect(message()).toHaveTextContent("Use whole numbers.");
    });

    it("accepts decimals when the filter allows them", async () => {
      const { user } = setup();
      await user.type(min(), "40.5");
      await user.type(max(), "75");

      expect(applyButton()).toBeEnabled();
    });

    it("rejects a range narrower than the minimum span", async () => {
      const { user } = setup({ def: strictAge });
      await user.type(min(), "40");
      await user.type(max(), "45");

      expect(applyButton()).toBeDisabled();
      expect(message()).toHaveTextContent("Range must span at least 10 years.");
    });

    it("accepts a range exactly the minimum span", async () => {
      const { user } = setup({ def: strictAge });
      await user.type(min(), "40");
      await user.type(max(), "50");

      expect(applyButton()).toBeEnabled();
      expect(message()).toBeNull();
    });

    it("does not apply a span to a single bound", async () => {
      const { user } = setup({ def: strictAge });
      await user.click(opButton("At least (≥)"));
      await user.type(
        screen.getByRole("spinbutton", { name: "Minimum age" }),
        "65",
      );

      expect(applyButton()).toBeEnabled();
    });
  });

  describe("the definition's own check", () => {
    const withCheck = (check: RangeDef["check"]): RangeDef => ({
      ...age,
      check,
    });

    it("shows its message and keeps Apply disabled", async () => {
      const { user } = setup({
        def: withCheck(() => "Not allowed by policy."),
      });
      await user.type(min(), "40");
      await user.type(max(), "75");

      expect(applyButton()).toBeDisabled();
      expect(message()).toHaveTextContent("Not allowed by policy.");
    });

    it("allows Apply when it has no objection", async () => {
      const { user } = setup({ def: withCheck(() => null) });
      await user.type(min(), "40");
      await user.type(max(), "75");

      expect(applyButton()).toBeEnabled();
      expect(message()).toBeNull();
    });

    it("gets only the bound the comparison uses", async () => {
      const check = jest.fn(() => null);
      const { user } = setup({ def: withCheck(check) });
      await user.click(opButton("At most (≤)"));
      await user.type(
        screen.getByRole("spinbutton", { name: "Maximum age" }),
        "17",
      );

      expect(check).toHaveBeenLastCalledWith({
        op: "lte",
        min: null,
        max: 17,
      });
    });

    it("isn't asked while a field is still empty", async () => {
      const check = jest.fn(() => "Not allowed by policy.");
      const { user } = setup({ def: withCheck(check) });
      await user.type(min(), "40");

      expect(check).not.toHaveBeenCalled();
      expect(message()).toBeNull();
    });

    it("comes after the panel's own rules", async () => {
      const { user } = setup({
        def: withCheck(() => "Not allowed by policy."),
      });
      await user.type(min(), "75");
      await user.type(max(), "40");

      expect(message()).toHaveTextContent("Max must be greater than min.");
    });
  });

  describe("Cancel", () => {
    it("calls onCancel without applying anything", async () => {
      const { user, onApply, onCancel } = setup();

      await user.type(min(), "40");
      await user.type(max(), "75");
      await user.click(screen.getByRole("button", { name: "Cancel" }));

      expect(onCancel).toHaveBeenCalledTimes(1);
      expect(onApply).not.toHaveBeenCalled();
    });
  });

  describe("Clear filter", () => {
    it("is disabled when there is nothing applied", () => {
      setup({ canClear: false });
      expect(clearButton()).toBeDisabled();
    });

    it("calls onClear when a filter is applied", async () => {
      const { user, onClear, onApply } = setup({
        initial: { op: "between", min: 40, max: 75 },
        canClear: true,
      });

      await user.click(clearButton());

      expect(onClear).toHaveBeenCalledTimes(1);
      expect(onApply).not.toHaveBeenCalled();
    });
  });
});
