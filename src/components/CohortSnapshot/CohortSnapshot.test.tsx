import { render, screen } from "@testing-library/react";
import CohortSnapshot, { type Props } from "./CohortSnapshot";
import { COUNTS_PRIVACY_NOTE, statusText } from "../../utils/summary";
import { summaryOf } from "../../test/fixtures";

// jest.config.js maps echarts-for-react to src/test/EchartsStub.tsx,
// which lists each slice as "name: value".

// ----------------------------------------------------------------------

/** Formats a number the way the component does, whatever the test locale. */
const n = (value: number) => value.toLocaleString();

const AVAILABLE: NonNullable<Props["availableTotal"]> = {
  count: 5000,
  mode: "EXACT",
};

const setup = (props: Partial<Props> = {}) =>
  render(<CohortSnapshot availableTotal={AVAILABLE} {...props} />);

// ----------------------------------------------------------------------

describe("CohortSnapshot", () => {
  it("is a labelled panel with its subtitle", () => {
    setup({ filteredSummary: summaryOf() });

    expect(
      screen.getByRole("region", { name: "Cohort Snapshot" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Based on current cohort")).toBeInTheDocument();
  });

  describe("before there is a summary", () => {
    it("shows everyone available, with a full ring", () => {
      setup();

      expect(screen.getByText(n(5000))).toBeInTheDocument();
      expect(screen.getByText("In cohort: 5000")).toBeInTheDocument();
      expect(screen.getByText("Not in cohort: 0")).toBeInTheDocument();
    });

    it("shows no subtitle, studies, denominator or privacy note", () => {
      setup();

      expect(screen.queryByText("Based on current cohort")).toBeNull();
      expect(screen.queryByText("Studies:")).toBeNull();
      expect(screen.queryByText(/available$/)).toBeNull();
      expect(screen.queryByText(COUNTS_PRIVACY_NOTE)).toBeNull();
    });

    it("marks an obfuscated available total with ~", () => {
      setup({ availableTotal: { count: 5000, mode: "OBFUSCATED" } });
      expect(screen.getByText(`~${n(5000)}`)).toBeInTheDocument();
    });

    it("shows a dash, not 0, when the available total is unavailable", () => {
      setup({ availableTotal: null });

      expect(screen.getByText("—")).toBeInTheDocument();
      expect(screen.queryByText("0")).toBeNull();
      expect(screen.queryByRole("alert")).toBeNull();
    });
  });

  describe("with a summary", () => {
    it("shows the released participant count out of those available", () => {
      setup({ filteredSummary: summaryOf() });

      expect(screen.getByText(n(940))).toBeInTheDocument();
      expect(screen.getByText("Estimated Participants")).toBeInTheDocument();
      expect(screen.getByText(`of ${n(5000)} available`)).toBeInTheDocument();
    });

    it("draws the cohort against the rest of those available", () => {
      setup({ filteredSummary: summaryOf() });

      expect(screen.getByText("In cohort: 940")).toBeInTheDocument();
      expect(screen.getByText("Not in cohort: 4060")).toBeInTheDocument();
    });

    it("marks an obfuscated cohort count with ~", () => {
      setup({ filteredSummary: summaryOf({ count_mode: "OBFUSCATED" }) });
      expect(screen.getByText(`~${n(940)}`)).toBeInTheDocument();
    });

    it("marks each count by its own mode", () => {
      // An exact cohort count out of an obfuscated available total.
      setup({
        filteredSummary: summaryOf(),
        availableTotal: { count: 5000, mode: "OBFUSCATED" },
      });

      expect(screen.getByText(n(940))).toBeInTheDocument();
      expect(screen.getByText(`of ~${n(5000)} available`)).toBeInTheDocument();
    });

    it("shows a dash, not a number, when the count is withheld", () => {
      setup({
        filteredSummary: summaryOf({
          count_status: "WITHHELD",
          participant_count: 940,
        }),
      });

      expect(screen.getByText("—")).toBeInTheDocument();
      expect(screen.queryByText(n(940))).toBeNull();
    });

    it("shows the reporting threshold when the count is below it", () => {
      setup({
        filteredSummary: summaryOf({
          count_status: "BELOW_MIN_COUNT",
          participant_count: null,
        }),
      });

      expect(screen.getByText("< 10")).toBeInTheDocument();
      expect(screen.queryByText("—")).toBeNull();
    });

    it("uses the threshold the API sends", () => {
      setup({
        filteredSummary: summaryOf({
          count_status: "BELOW_MIN_COUNT",
          participant_count: null,
          min_count: 20,
        }),
      });

      expect(screen.getByText("< 20")).toBeInTheDocument();
    });

    it("still draws an unreleased count as an empty slice", () => {
      // Current behavior: reads as "nobody matched". Update this test if the
      // ring changes to show an unknown count differently.
      setup({ filteredSummary: summaryOf({ count_status: "WITHHELD" }) });

      expect(screen.getByText("In cohort: 0")).toBeInTheDocument();
      expect(screen.getByText("Not in cohort: 5000")).toBeInTheDocument();
    });

    it("omits the denominator when the available total is unavailable", () => {
      setup({ filteredSummary: summaryOf(), availableTotal: null });

      expect(screen.getByText(n(940))).toBeInTheDocument();
      expect(screen.queryByText(/available$/)).toBeNull();
    });

    it("shows the number of studies in the response", () => {
      setup({ filteredSummary: summaryOf() });
      expect(screen.getByText("Studies:").textContent).toBe("Studies: 2");
    });

    it("shows the privacy note", () => {
      setup({ filteredSummary: summaryOf() });

      expect(screen.getByText(COUNTS_PRIVACY_NOTE)).toBeInTheDocument();
    });

    it("updates when the summary narrows", () => {
      const { rerender } = setup({ filteredSummary: summaryOf() });

      rerender(
        <CohortSnapshot
          availableTotal={AVAILABLE}
          filteredSummary={summaryOf({ participant_count: 480 })}
        />,
      );

      expect(screen.getByText(n(480))).toBeInTheDocument();
      expect(screen.getByText("Not in cohort: 4520")).toBeInTheDocument();
    });
  });

  it("says so when no summary matches the selection", () => {
    setup({ filteredSummary: null });

    expect(
      screen.getByText("No summary for this selection"),
    ).toBeInTheDocument();
    expect(screen.queryByText(n(5000))).toBeNull();
  });

  describe("loading and errors", () => {
    it("shows a skeleton ring instead of the counts on the first load", () => {
      setup({ isLoading: true });

      expect(
        screen.getByRole("progressbar", { name: "Loading cohort snapshot" }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("region", { name: "Cohort Snapshot" }),
      ).toHaveAttribute("aria-busy", "true");
      expect(screen.queryByText(n(5000))).toBeNull();
    });

    it("keeps the privacy note below the skeleton ring while loading", () => {
      setup({ isLoading: true });

      // Same shape as the loaded panel, so nothing jumps when data lands.
      const ring = screen.getByRole("progressbar", {
        name: "Loading cohort snapshot",
      });
      const note = screen.getByText(COUNTS_PRIVACY_NOTE);
      expect(ring).not.toContainElement(note);
      expect(
        ring.compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it("shows an error instead of the counts when the request fails", () => {
      setup({ error: new Error("Network down") });

      expect(screen.getByRole("alert")).toHaveTextContent(
        "Couldn't load the cohort snapshot.",
      );
      expect(screen.queryByText(n(5000))).toBeNull();
    });

    it("shows the error message from the API", () => {
      setup({
        error: new Error(
          "concept must be a MONDO or HP CURIE, e.g. MONDO:0005015 or HP:0000822.",
        ),
      });

      expect(screen.getByRole("alert")).toHaveTextContent(
        "concept must be a MONDO or HP CURIE",
      );
    });
  });
  describe("status caption under the donut", () => {
    it.each([
      ["BELOW_MIN_COUNT", "< 10"],
      ["WITHHELD", "—"],
      ["LISTED", "—"],
    ] as const)(
      "explains a %s count, showing %s in the ring",
      (status, centre) => {
        setup({
          filteredSummary: summaryOf({
            count_status: status,
            participant_count: null,
          }),
        });

        expect(screen.getByText(centre)).toBeInTheDocument();
        expect(
          screen.getByText(statusText(status).message),
        ).toBeInTheDocument();
      },
    );

    it("says Not available when the status is missing", () => {
      setup({
        filteredSummary: summaryOf({
          count_status: null,
          participant_count: null,
        }),
      });

      expect(screen.getByText("—")).toBeInTheDocument();
      expect(screen.getByText(statusText(null).message)).toBeInTheDocument();
    });

    it("says Not available, not 0, when REPORTED comes with no count", () => {
      setup({ filteredSummary: summaryOf({ participant_count: null }) });

      expect(screen.getByText("—")).toBeInTheDocument();
      expect(screen.getByText(statusText(null).message)).toBeInTheDocument();
      expect(screen.queryByText("0")).toBeNull();
    });

    it("says Not available when the page-load total is unavailable", () => {
      setup({ availableTotal: null });
      expect(screen.getByText(statusText(null).message)).toBeInTheDocument();
    });

    it("shows no caption when a count is shown", () => {
      setup({ filteredSummary: summaryOf() });

      for (const status of ["BELOW_MIN_COUNT", "WITHHELD", "LISTED"] as const) {
        expect(screen.queryByText(statusText(status).message)).toBeNull();
      }
      expect(screen.queryByText(statusText(null).message)).toBeNull();
    });

    it("shows no caption when no summary matches", () => {
      setup({ filteredSummary: null });
      expect(screen.queryByText(statusText(null).message)).toBeNull();
    });
  });

  describe("count mode", () => {
    it("shows no ~ when the mode is missing", () => {
      setup({ filteredSummary: summaryOf({ count_mode: null }) });

      expect(screen.getByText(n(940))).toBeInTheDocument();
      expect(screen.queryByText(`~${n(940)}`)).toBeNull();
    });

    it("shows no ~ when the available total's mode is missing", () => {
      setup({ availableTotal: { count: 5000, mode: null } });
      expect(screen.getByText(n(5000))).toBeInTheDocument();
    });
  });

  describe("study count", () => {
    const studiesLine = () => screen.queryByText("Studies:");

    it("adds suppressed studies to the listed ones", () => {
      setup({ filteredSummary: summaryOf({ suppressed_study_count: 1 }) });
      expect(studiesLine()?.textContent).toBe("Studies: 3");
    });

    it("counts only listed studies when the suppressed count is missing", () => {
      setup({ filteredSummary: summaryOf({ suppressed_study_count: null }) });
      expect(studiesLine()?.textContent).toBe("Studies: 2");
    });

    it("shows no study count when the cohort count is LISTED", () => {
      setup({
        filteredSummary: summaryOf({
          count_status: "LISTED",
          participant_count: null,
        }),
      });
      expect(studiesLine()).toBeNull();
    });

    it("still shows the study count for other unreported statuses", () => {
      setup({
        filteredSummary: summaryOf({
          count_status: "WITHHELD",
          participant_count: null,
        }),
      });
      expect(studiesLine()?.textContent).toBe("Studies: 2");
    });
  });
});
