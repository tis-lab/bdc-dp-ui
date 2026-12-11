import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CohortFilterChip from "./CohortFilterChip";

// ----------------------------------------------------------------------

describe("CohortFilterChip", () => {
  describe("empty (no value)", () => {
    it("shows the label with a leading +", () => {
      render(<CohortFilterChip label="Age" />);
      expect(screen.getByText("+ Age")).toBeInTheDocument();
    });

    it("is not a button when it has no onClick", () => {
      render(<CohortFilterChip label="Age" />);
      expect(screen.queryByRole("button")).not.toBeInTheDocument();
    });

    it("is a button named '+ <label>' when it has onClick", () => {
      render(<CohortFilterChip label="Age" onClick={jest.fn()} />);
      expect(screen.getByRole("button", { name: "+ Age" })).toBeInTheDocument();
    });
  });

  describe("applied (with value)", () => {
    it("shows the label and the value, without the +", () => {
      render(
        <CohortFilterChip
          label="Age"
          value="40–75 years"
          onClick={jest.fn()}
        />,
      );

      expect(screen.getByText("Age")).toBeInTheDocument();
      expect(screen.getByText("40–75 years")).toBeInTheDocument();
      expect(screen.queryByText(/\+/)).toBeNull();
    });

    it("has a space between label and value in its accessible name", () => {
      render(
        <CohortFilterChip
          label="Age"
          value="40–75 years"
          onClick={jest.fn()}
        />,
      );
      expect(
        screen.getByRole("button", { name: "Age 40–75 years" }),
      ).toBeInTheDocument();
    });

    it("treats an empty value as not applied", () => {
      render(<CohortFilterChip label="Age" value="" onClick={jest.fn()} />);
      expect(screen.getByRole("button", { name: "+ Age" })).toBeInTheDocument();
    });
  });

  describe("open state", () => {
    const chip = () => screen.getByRole("button", { name: "+ Sex" });

    it("stays outlined whether or not it is open", () => {
      const { rerender } = render(
        <CohortFilterChip label="Sex" onClick={jest.fn()} />,
      );
      expect(chip()).toHaveClass("MuiChip-outlined");

      rerender(<CohortFilterChip label="Sex" onClick={jest.fn()} isOpen />);
      expect(chip()).toHaveClass("MuiChip-outlined");
      expect(chip()).not.toHaveClass("MuiChip-filled");
    });

    it("does not leak isOpen onto the DOM", () => {
      render(<CohortFilterChip label="Sex" onClick={jest.fn()} isOpen />);
      expect(chip()).not.toHaveAttribute("isOpen");
      expect(chip()).not.toHaveAttribute("isopen");
    });
  });

  describe("accessibility attributes", () => {
    it("forwards aria-haspopup and aria-expanded", () => {
      render(
        <CohortFilterChip
          label="Race"
          onClick={jest.fn()}
          aria-haspopup="dialog"
          aria-expanded={false}
        />,
      );
      const chip = screen.getByRole("button", { name: "+ Race" });
      expect(chip).toHaveAttribute("aria-haspopup", "dialog");
      expect(chip).toHaveAttribute("aria-expanded", "false");
    });

    it("reflects aria-expanded=true", () => {
      render(
        <CohortFilterChip
          label="Race"
          onClick={jest.fn()}
          aria-expanded
          isOpen
        />,
      );
      expect(screen.getByRole("button", { name: "+ Race" })).toHaveAttribute(
        "aria-expanded",
        "true",
      );
    });
  });

  describe("clicking", () => {
    it("calls onClick with the chip as currentTarget", async () => {
      const user = userEvent.setup();
      let target: EventTarget | null = null;
      const onClick = jest.fn((e: React.MouseEvent<HTMLDivElement>) => {
        target = e.currentTarget;
      });
      render(<CohortFilterChip label="Age" onClick={onClick} />);

      const chip = screen.getByRole("button", { name: "+ Age" });
      await user.click(chip);

      expect(onClick).toHaveBeenCalledTimes(1);
      // AdditionalFilters anchors its popover to currentTarget.
      expect(target).toBe(chip);
    });

    it.each([
      ["Enter", "{Enter}"],
      ["Space", " "],
    ])("can be activated from the keyboard with %s", async (_, key) => {
      const user = userEvent.setup();
      const onClick = jest.fn();
      render(<CohortFilterChip label="Age" onClick={onClick} />);

      await user.tab();
      expect(screen.getByRole("button", { name: "+ Age" })).toHaveFocus();
      await user.keyboard(key);

      expect(onClick).toHaveBeenCalledTimes(1);
    });
  });

  describe("deleting", () => {
    // MUI's default delete icon.
    const deleteIcon = () => screen.queryByTestId("CancelIcon");

    it("has no delete icon without onDelete", () => {
      render(
        <CohortFilterChip
          label="Age"
          value="18–65 years"
          onClick={jest.fn()}
        />,
      );
      expect(deleteIcon()).not.toBeInTheDocument();
    });

    it("calls onDelete, not onClick, when the delete icon is clicked", async () => {
      const user = userEvent.setup();
      const onClick = jest.fn();
      const onDelete = jest.fn();
      render(
        <CohortFilterChip
          label="Age"
          value="18–65 years"
          onClick={onClick}
          onDelete={onDelete}
        />,
      );

      await user.click(deleteIcon()!);

      expect(onDelete).toHaveBeenCalledTimes(1);
      expect(onClick).not.toHaveBeenCalled();
    });

    it.each(["{Backspace}", "{Delete}"])(
      "calls onDelete from the keyboard with %s",
      async (key) => {
        const user = userEvent.setup();
        const onDelete = jest.fn();
        render(
          <CohortFilterChip
            label="Age"
            value="18–65 years"
            onClick={jest.fn()}
            onDelete={onDelete}
          />,
        );

        await user.tab();
        await user.keyboard(key);

        expect(onDelete).toHaveBeenCalledTimes(1);
      },
    );
  });
});
