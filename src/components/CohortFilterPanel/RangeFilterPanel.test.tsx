import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import RangeFilterPanel, { type RangeValue } from "./RangeFilterPanel";
import type { RangeDef } from "../AdditionalFilters/AdditionalFilters";

// ----------------------------------------------------------------------

const age: RangeDef = {
  key: "age",
  kind: "range",
  label: "Age",
  unit: "years",
  lo: 0,
  hi: 120,
};

const setup = ({
  initial,
  canClear = false,
}: { initial?: RangeValue; canClear?: boolean } = {}) => {
  const onApply = jest.fn();
  const onClear = jest.fn();
  const onCancel = jest.fn();
  const user = userEvent.setup();
  render(
    <RangeFilterPanel
      def={age}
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

    it("keeps At least and At most disabled for now", () => {
      setup();
      expect(
        screen.getByRole("button", { name: "At least (≥)" }),
      ).toBeDisabled();
      expect(screen.getByRole("button", { name: "At most (≤)" })).toBeDisabled();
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

    it("is enabled when min equals max", async () => {
      const { user } = setup();
      await user.type(min(), "50");
      await user.type(max(), "50");
      expect(applyButton()).toBeEnabled();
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
