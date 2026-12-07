import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CohortFilterChip from "./CohortFilterChip";

// ----------------------------------------------------------------------

describe("CohortFilterChip", () => {
  describe("rendering", () => {
    it("shows its label", () => {
      render(<CohortFilterChip label="+ Age" />);
      expect(screen.getByText("+ Age")).toBeInTheDocument();
    });

    it("is not a button when it has no onClick", () => {
      render(<CohortFilterChip label="+ Age" />);
      expect(screen.queryByRole("button")).not.toBeInTheDocument();
    });

    it("is a button named by its label when it has onClick", () => {
      render(<CohortFilterChip label="+ Age" onClick={jest.fn()} />);
      expect(screen.getByRole("button", { name: "+ Age" })).toBeInTheDocument();
    });
  });

  describe("open state", () => {
    const chip = () => screen.getByRole("button", { name: "+ Sex" });

    it("is outlined by default", () => {
      render(<CohortFilterChip label="+ Sex" onClick={jest.fn()} />);
      expect(chip()).toHaveClass("MuiChip-outlined");
      expect(chip()).not.toHaveClass("MuiChip-filled");
    });

    it("is filled while open", () => {
      render(<CohortFilterChip label="+ Sex" onClick={jest.fn()} isOpen />);
      expect(chip()).toHaveClass("MuiChip-filled");
      expect(chip()).not.toHaveClass("MuiChip-outlined");
    });

    it("switches style when isOpen changes", () => {
      const { rerender } = render(
        <CohortFilterChip label="+ Sex" onClick={jest.fn()} />,
      );
      expect(chip()).toHaveClass("MuiChip-outlined");

      rerender(<CohortFilterChip label="+ Sex" onClick={jest.fn()} isOpen />);
      expect(chip()).toHaveClass("MuiChip-filled");
    });
  });

  describe("accessibility attributes", () => {
    it("forwards aria-haspopup and aria-expanded", () => {
      render(
        <CohortFilterChip
          label="+ Race"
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
          label="+ Race"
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
      render(<CohortFilterChip label="+ Age" onClick={onClick} />);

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
      render(<CohortFilterChip label="+ Age" onClick={onClick} />);

      await user.tab();
      expect(screen.getByRole("button", { name: "+ Age" })).toHaveFocus();
      await user.keyboard(key);

      expect(onClick).toHaveBeenCalledTimes(1);
    });
  });

  describe("deleting", () => {
    it("has no delete icon without onDelete", () => {
      render(<CohortFilterChip label="Age: 18–65" onClick={jest.fn()} />);
      expect(screen.queryByTestId("CancelIcon")).not.toBeInTheDocument();
    });

    it("calls onDelete, not onClick, when the delete icon is clicked", async () => {
      const user = userEvent.setup();
      const onClick = jest.fn();
      const onDelete = jest.fn();
      render(
        <CohortFilterChip
          label="Age: 18–65"
          onClick={onClick}
          onDelete={onDelete}
        />,
      );

      await user.click(screen.getByTestId("CancelIcon"));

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
            label="Age: 18–65"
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
