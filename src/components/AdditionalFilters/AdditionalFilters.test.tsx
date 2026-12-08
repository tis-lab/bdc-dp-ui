import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AdditionalFilters from "./AdditionalFilters";

const chip = (name: string) =>
  screen.getByRole("button", { name, hidden: true });

describe("AdditionalFilters", () => {
  it("renders the heading and one chip per filter, in order", () => {
    render(<AdditionalFilters />);

    expect(screen.getByText("Additional Filters")).toBeInTheDocument();
    const labels = screen.getAllByRole("button").map((b) => b.textContent);
    expect(labels).toEqual(["+ Age", "+ Sex", "+ Race", "+ Ethnicity"]);
  });

  it("starts with every chip collapsed and no panel open", () => {
    render(<AdditionalFilters />);

    for (const name of ["+ Age", "+ Sex", "+ Race", "+ Ethnicity"]) {
      expect(chip(name)).toHaveAttribute("aria-expanded", "false");
      expect(chip(name)).toHaveAttribute("aria-haspopup", "dialog");
    }
    expect(screen.queryByRole("button", { name: "Apply" })).toBeNull();
  });

  it("opens the range panel for Age", async () => {
    const user = userEvent.setup();
    render(<AdditionalFilters />);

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
    ["+ Sex", "Sex", ["Female", "Male"]],
    [
      "+ Ethnicity",
      "Ethnicity",
      ["Hispanic or Latino", "Not Hispanic or Latino"],
    ],
  ])(
    "opens the multi-select panel for %s",
    async (chipName, heading, options) => {
      const user = userEvent.setup();
      render(<AdditionalFilters />);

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

  it("lists all six race options", async () => {
    const user = userEvent.setup();
    render(<AdditionalFilters />);

    await user.click(chip("+ Race"));

    expect(screen.getAllByRole("checkbox")).toHaveLength(6);
    expect(
      screen.queryByRole("checkbox", { name: "Multiple races" }),
    ).not.toBeInTheDocument();
  });

  it("closes the panel on Cancel", async () => {
    const user = userEvent.setup();
    render(<AdditionalFilters />);

    await user.click(chip("+ Sex"));
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    await waitFor(() =>
      expect(screen.queryByRole("heading", { name: "Sex" })).toBeNull(),
    );
    expect(chip("+ Sex")).toHaveAttribute("aria-expanded", "false");
  });

  it("closes the panel on Escape", async () => {
    const user = userEvent.setup();
    render(<AdditionalFilters />);

    await user.click(chip("+ Age"));
    await user.keyboard("{Escape}");

    await waitFor(() =>
      expect(screen.queryByRole("heading", { name: "Age" })).toBeNull(),
    );
    expect(chip("+ Age")).toHaveAttribute("aria-expanded", "false");
  });

  it("shows only one panel at a time when switching filters", async () => {
    const user = userEvent.setup();
    render(<AdditionalFilters />);

    await user.click(chip("+ Age"));
    await user.keyboard("{Escape}");
    await waitFor(() =>
      expect(screen.queryByRole("heading", { name: "Age" })).toBeNull(),
    );
    await user.click(chip("+ Ethnicity"));

    expect(
      screen.getByRole("heading", { name: "Ethnicity" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Age" })).toBeNull();
    expect(chip("+ Age")).toHaveAttribute("aria-expanded", "false");
    expect(chip("+ Ethnicity")).toHaveAttribute("aria-expanded", "true");
  });

  // Documents current behavior: selections are thrown away when the panel closes.
  // Flip this once Apply actually stores filters.
  it("does not keep checkbox selections after the panel is reopened", async () => {
    const user = userEvent.setup();
    render(<AdditionalFilters />);

    await user.click(chip("+ Sex"));
    await user.click(screen.getByRole("checkbox", { name: "Female" }));
    expect(screen.getByRole("checkbox", { name: "Female" })).toBeChecked();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() =>
      expect(screen.queryByRole("heading", { name: "Sex" })).toBeNull(),
    );

    await user.click(chip("+ Sex"));
    expect(screen.getByRole("checkbox", { name: "Female" })).not.toBeChecked();
  });
});
