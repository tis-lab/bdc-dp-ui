import { render, screen } from "@testing-library/react";
import StatusIcon from "./StatusIcon";
import { statusText } from "../../utils/summary";
import type { CountStatus } from "../../api/graphql/schema";

// MUI icons render an <svg data-testid="<Name>Icon">, which is how these tests
// tell the icons apart.

const UNREPORTED = ["BELOW_MIN_COUNT", "WITHHELD", "LISTED"] as const;

const iconIn = (badge: HTMLElement) => badge.querySelector("svg");

describe("StatusIcon", () => {
  describe("accessible name", () => {
    it.each(UNREPORTED)("names a %s icon by its short label", (status) => {
      render(<StatusIcon status={status} />);

      expect(
        screen.getByRole("img", { name: statusText(status).short }),
      ).toBeInTheDocument();
    });

    it.each([
      ["a missing status", null],
      ["REPORTED, which has a number instead", "REPORTED"],
    ] as const)("falls back to Not available for %s", (_, status) => {
      render(<StatusIcon status={status as CountStatus | null} />);

      expect(
        screen.getByRole("img", { name: "Not available" }),
      ).toBeInTheDocument();
    });

    it("hides the svg itself, so the label is read once", () => {
      render(<StatusIcon status="WITHHELD" />);

      expect(iconIn(screen.getByRole("img"))).toHaveAttribute(
        "aria-hidden",
        "true",
      );
    });

    it("shows no visible text, only the icon", () => {
      render(<StatusIcon status="BELOW_MIN_COUNT" />);

      expect(screen.getByRole("img")).toHaveTextContent("");
    });
  });

  describe("look by tone", () => {
    it("shows a low count as an orange data-usage icon", () => {
      render(<StatusIcon status="BELOW_MIN_COUNT" />);
      const badge = screen.getByRole("img");

      expect(iconIn(badge)).toHaveAttribute(
        "data-testid",
        "DataUsageOutlinedIcon",
      );
      expect(badge).toHaveStyle({
        backgroundColor: "#FFF1E0",
        color: "#8A4500",
      });
    });

    it("shows a withheld count as a grey lock", () => {
      render(<StatusIcon status="WITHHELD" />);
      const badge = screen.getByRole("img");

      expect(iconIn(badge)).toHaveAttribute("data-testid", "LockOutlinedIcon");
      expect(badge).toHaveStyle({
        backgroundColor: "#EDEFF0",
        color: "#3D4551",
      });
    });

    it("gives warning and neutral statuses different icons", () => {
      const { unmount } = render(<StatusIcon status="BELOW_MIN_COUNT" />);
      const warning = iconIn(screen.getByRole("img"))?.dataset.testid;
      unmount();

      render(<StatusIcon status="WITHHELD" />);
      const neutral = iconIn(screen.getByRole("img"))?.dataset.testid;

      expect(warning).not.toBe(neutral);
    });

    // WITHHELD and LISTED both use the neutral lock today, so a legend with both
    // shows two identical icons with different meanings.
    it.todo("gives every unreported status its own icon");
  });
});
