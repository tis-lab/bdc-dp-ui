import { useState } from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  labelsOf,
  RACE_OPTIONS,
} from "../../constants/demographicOptions";
import AdditionalFilters from "./AdditionalFilters";
import { FilterValues } from "../../utils/filters";

// ----------------------------------------------------------------------

/** Owns the filter state, like the page does, so applied filters show up. */
function Harness({
  initial = {},
  onChange,
}: {
  initial?: FilterValues;
  onChange?: (next: FilterValues) => void;
}) {
  const [filters, setFilters] = useState<FilterValues>(initial);
  return (
    <AdditionalFilters
      value={filters}
      onChange={(next) => {
        setFilters(next);
        onChange?.(next);
      }}
    />
  );
}

const setup = (initial?: FilterValues) => {
  const onChange = jest.fn();
  const user = userEvent.setup();
  render(<Harness initial={initial} onChange={onChange} />);
  return { user, onChange };
};

// The open popover hides everything else from the accessibility tree.
const chip = (name: string | RegExp) =>
  screen.getByRole("button", { name, hidden: true });

const waitForPanelToClose = (heading: string) =>
  waitFor(() =>
    expect(screen.queryByRole("heading", { name: heading })).toBeNull(),
  );

// ----------------------------------------------------------------------

describe("AdditionalFilters", () => {
  describe("chips", () => {
    it("renders the heading and one chip per filter, in order", () => {
      setup();

      expect(screen.getByText("Additional Filters")).toBeInTheDocument();
      const labels = screen.getAllByRole("button").map((b) => b.textContent);
      expect(labels).toEqual(["+ Age", "+ Sex", "+ Race", "+ Ethnicity"]);
    });

    it("starts with every chip collapsed and no panel open", () => {
      setup();

      for (const name of ["+ Age", "+ Sex", "+ Race", "+ Ethnicity"]) {
        expect(chip(name)).toHaveAttribute("aria-expanded", "false");
        expect(chip(name)).toHaveAttribute("aria-haspopup", "dialog");
      }
      expect(screen.queryByRole("button", { name: "Apply" })).toBeNull();
    });

    it("shows already-applied filters on their chips", () => {
      setup({
        age: { op: "between", min: 40, max: 75 },
        sex: { mode: "include", values: ["Female"] },
      });

      expect(chip("Age 40–75 years")).toBeInTheDocument();
      expect(chip("Sex Female")).toBeInTheDocument();
      expect(chip("+ Race")).toBeInTheDocument();
    });
  });

  describe("opening panels", () => {
    it("opens the range panel for Age", async () => {
      const { user } = setup();

      await user.click(chip("+ Age"));

      expect(chip("+ Age")).toHaveAttribute("aria-expanded", "true");
      expect(screen.getByRole("heading", { name: "Age" })).toBeInTheDocument();
      expect(screen.getByRole("spinbutton", { name: "Min" })).toHaveAttribute(
        "placeholder",
        "0",
      );
      expect(screen.getByRole("spinbutton", { name: "Max" })).toHaveAttribute(
        "placeholder",
        "120",
      );
      expect(screen.queryByRole("checkbox")).toBeNull();
    });

    it.each([
      ["+ Sex", "Sex", ["Female", "Male", "Unknown"]],
      [
        "+ Ethnicity",
        "Ethnicity",
        ["Hispanic or Latino", "Not Hispanic or Latino"],
      ],
    ])(
      "opens the multi-select panel for %s",
      async (chipName, heading, options) => {
        const { user } = setup();

        await user.click(chip(chipName));

        expect(
          screen.getByRole("heading", { name: heading }),
        ).toBeInTheDocument();
        expect(screen.getAllByRole("checkbox")).toHaveLength(options.length);
        for (const opt of options) {
          expect(screen.getByRole("checkbox", { name: opt })).not.toBeChecked();
        }
        expect(screen.queryByRole("spinbutton")).toBeNull();
      },
    );

    it("lists every race option", async () => {
      const { user } = setup();

      await user.click(chip("+ Race"));

      const races = labelsOf(RACE_OPTIONS);
      expect(screen.getAllByRole("checkbox")).toHaveLength(races.length);
      for (const race of races) {
        expect(
          screen.getByRole("checkbox", { name: race }),
        ).toBeInTheDocument();
      }
    });

    it("shows only one panel at a time when switching filters", async () => {
      const { user } = setup();

      await user.click(chip("+ Age"));
      await user.keyboard("{Escape}");
      await waitForPanelToClose("Age");
      await user.click(chip("+ Ethnicity"));

      expect(
        screen.getByRole("heading", { name: "Ethnicity" }),
      ).toBeInTheDocument();
      expect(screen.queryByRole("heading", { name: "Age" })).toBeNull();
      expect(chip("+ Age")).toHaveAttribute("aria-expanded", "false");
      expect(chip("+ Ethnicity")).toHaveAttribute("aria-expanded", "true");
    });
  });

  describe("closing without applying", () => {
    it("closes the panel on Cancel", async () => {
      const { user, onChange } = setup();

      await user.click(chip("+ Sex"));
      await user.click(screen.getByRole("button", { name: "Cancel" }));

      await waitForPanelToClose("Sex");
      expect(chip("+ Sex")).toHaveAttribute("aria-expanded", "false");
      expect(onChange).not.toHaveBeenCalled();
    });

    it("closes the panel on Escape", async () => {
      const { user, onChange } = setup();

      await user.click(chip("+ Age"));
      await user.keyboard("{Escape}");

      await waitForPanelToClose("Age");
      expect(chip("+ Age")).toHaveAttribute("aria-expanded", "false");
      expect(onChange).not.toHaveBeenCalled();
    });

    it("discards unapplied selections when the panel is cancelled", async () => {
      const { user } = setup();

      await user.click(chip("+ Sex"));
      await user.click(screen.getByRole("checkbox", { name: "Female" }));
      expect(screen.getByRole("checkbox", { name: "Female" })).toBeChecked();
      await user.click(screen.getByRole("button", { name: "Cancel" }));
      await waitForPanelToClose("Sex");

      await user.click(chip("+ Sex"));
      expect(
        screen.getByRole("checkbox", { name: "Female" }),
      ).not.toBeChecked();
    });
  });

  describe("applying", () => {
    it("applies an age range and shows it on the chip", async () => {
      const { user, onChange } = setup();

      await user.click(chip("+ Age"));
      await user.type(screen.getByRole("spinbutton", { name: "Min" }), "40");
      await user.type(screen.getByRole("spinbutton", { name: "Max" }), "75");
      await user.click(screen.getByRole("button", { name: "Apply" }));

      await waitForPanelToClose("Age");
      expect(onChange).toHaveBeenLastCalledWith({
        age: { op: "between", min: 40, max: 75 },
      });
      expect(chip("Age 40–75 years")).toBeInTheDocument();
    });

    it("applies a multi-select filter and shows it on the chip", async () => {
      const { user, onChange } = setup();

      await user.click(chip("+ Race"));
      await user.click(screen.getByRole("checkbox", { name: "White" }));
      await user.click(screen.getByRole("checkbox", { name: "Asian" }));
      await user.click(screen.getByRole("button", { name: "Apply" }));

      await waitForPanelToClose("Race");
      expect(onChange).toHaveBeenLastCalledWith({
        race: { mode: "include", values: ["Asian", "White"] },
      });
      expect(chip("Race Asian, White")).toBeInTheDocument();
    });

    it("keeps other filters when one is applied", async () => {
      const { user, onChange } = setup({
        sex: { mode: "include", values: ["Male"] },
      });

      await user.click(chip("+ Ethnicity"));
      await user.click(
        screen.getByRole("checkbox", { name: "Hispanic or Latino" }),
      );
      await user.click(screen.getByRole("button", { name: "Apply" }));

      expect(onChange).toHaveBeenLastCalledWith({
        sex: { mode: "include", values: ["Male"] },
        ethnicity: { mode: "include", values: ["Hispanic or Latino"] },
      });
    });

    it("reopens an applied filter with its saved values", async () => {
      const { user } = setup({
        age: { op: "between", min: 40, max: 75 },
        sex: { mode: "include", values: ["Female"] },
      });

      await user.click(chip("Age 40–75 years"));
      expect(screen.getByRole("spinbutton", { name: "Min" })).toHaveValue(40);
      expect(screen.getByRole("spinbutton", { name: "Max" })).toHaveValue(75);
      await user.keyboard("{Escape}");
      await waitForPanelToClose("Age");

      await user.click(chip("Sex Female"));
      expect(screen.getByRole("checkbox", { name: "Female" })).toBeChecked();
      expect(screen.getByRole("checkbox", { name: "Male" })).not.toBeChecked();
    });
  });

  describe("removing", () => {
    it("removes a filter from the chip's delete icon", async () => {
      const { user, onChange } = setup({
        age: { op: "between", min: 40, max: 75 },
      });

      await user.click(
        within(chip("Age 40–75 years")).getByTestId("CancelIcon"),
      );

      expect(onChange).toHaveBeenLastCalledWith({});
      expect(chip("+ Age")).toBeInTheDocument();
      expect(screen.queryByRole("heading", { name: "Age" })).toBeNull();
    });

    it("removes a filter with Clear filter in the range panel", async () => {
      const { user, onChange } = setup({
        age: { op: "between", min: 40, max: 75 },
      });

      await user.click(chip("Age 40–75 years"));
      await user.click(screen.getByRole("button", { name: "Clear filter" }));

      await waitForPanelToClose("Age");
      expect(onChange).toHaveBeenLastCalledWith({});
      expect(chip("+ Age")).toBeInTheDocument();
    });

    it("removes a multi-select filter when everything is unchecked", async () => {
      const { user, onChange } = setup({
        sex: { mode: "include", values: ["Female"] },
      });

      await user.click(chip("Sex Female"));
      await user.click(screen.getByRole("checkbox", { name: "Female" }));
      await user.click(screen.getByRole("button", { name: "Remove filter" }));

      await waitForPanelToClose("Sex");
      expect(onChange).toHaveBeenLastCalledWith({});
      expect(chip("+ Sex")).toBeInTheDocument();
    });
  });
});
