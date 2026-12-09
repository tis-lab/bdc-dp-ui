import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import MultiFilterPanel, { type MultiValue } from "./MultiFilterPanel";
import type { MultiDef } from "../AdditionalFilters/AdditionalFilters";

// ----------------------------------------------------------------------

const race: MultiDef = {
  key: "race",
  kind: "multi",
  label: "Race",
  options: ["Asian", "Black or African American", "White"],
};

const setup = ({
  initial,
  canClear = false,
}: { initial?: MultiValue; canClear?: boolean } = {}) => {
  const onApply = jest.fn();
  const onClear = jest.fn();
  const onCancel = jest.fn();
  const user = userEvent.setup();
  render(
    <MultiFilterPanel
      def={race}
      initial={initial}
      canClear={canClear}
      onApply={onApply}
      onClear={onClear}
      onCancel={onCancel}
    />,
  );
  return { user, onApply, onClear, onCancel };
};

const box = (name: string) => screen.getByRole("checkbox", { name });
const applyButton = () => screen.getByRole("button", { name: "Apply" });

// ----------------------------------------------------------------------

describe("MultiFilterPanel", () => {
  describe("display", () => {
    it("shows the filter's label as a heading", () => {
      setup();
      expect(screen.getByRole("heading", { name: "Race" })).toBeInTheDocument();
    });

    it("lists one unchecked checkbox per option, in order", () => {
      setup();
      const labels = screen
        .getAllByRole("checkbox")
        .map((c) => c.closest("label")?.textContent);
      expect(labels).toEqual(race.options);
      for (const opt of race.options) expect(box(opt)).not.toBeChecked();
    });

    it("checks the saved values", () => {
      setup({ initial: { mode: "include", values: ["White"] }, canClear: true });
      expect(box("White")).toBeChecked();
      expect(box("Asian")).not.toBeChecked();
    });
  });

  describe("selection count", () => {
    it("says nothing is selected at first", () => {
      setup();
      expect(screen.getByText("Nothing selected")).toBeInTheDocument();
    });

    it("counts checked options", async () => {
      const { user } = setup();

      await user.click(box("Asian"));
      await user.click(box("White"));
      expect(screen.getByText("2 selected")).toBeInTheDocument();

      await user.click(box("Asian"));
      expect(screen.getByText("1 selected")).toBeInTheDocument();
    });
  });

  describe("Apply", () => {
    it("is disabled when nothing is selected and nothing is applied", () => {
      setup({ canClear: false });
      expect(applyButton()).toBeDisabled();
    });

    it("sends the selected values in the definition's order", async () => {
      const { user, onApply } = setup();

      await user.click(box("White"));
      await user.click(box("Asian"));
      await user.click(applyButton());

      expect(onApply).toHaveBeenCalledTimes(1);
      expect(onApply).toHaveBeenCalledWith({
        mode: "include",
        values: ["Asian", "White"],
      });
    });

    it("sends an edited saved selection", async () => {
      const { user, onApply } = setup({
        initial: { mode: "include", values: ["White"] },
        canClear: true,
      });

      await user.click(box("Asian"));
      await user.click(applyButton());

      expect(onApply).toHaveBeenCalledWith({
        mode: "include",
        values: ["Asian", "White"],
      });
    });
  });

  describe("removing an applied filter", () => {
    it("turns Apply into Remove filter when everything is unchecked", async () => {
      const { user, onClear, onApply } = setup({
        initial: { mode: "include", values: ["White"] },
        canClear: true,
      });

      await user.click(box("White"));
      const remove = screen.getByRole("button", { name: "Remove filter" });
      expect(remove).toBeEnabled();

      await user.click(remove);

      expect(onClear).toHaveBeenCalledTimes(1);
      expect(onApply).not.toHaveBeenCalled();
    });
  });

  describe("Cancel", () => {
    it("calls onCancel without applying anything", async () => {
      const { user, onApply, onCancel } = setup();

      await user.click(box("Asian"));
      await user.click(screen.getByRole("button", { name: "Cancel" }));

      expect(onCancel).toHaveBeenCalledTimes(1);
      expect(onApply).not.toHaveBeenCalled();
    });
  });
});
