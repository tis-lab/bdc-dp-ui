import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Demographics from "./Demographics";
import type {
  CohortSummaryResult,
  DemographyGroup,
  DemographyValue,
} from "../../api/graphql/queries/cohortSummary";
import { COUNTS_PRIVACY_NOTE, statusText } from "../../utils/summary";

// jest.config.js maps echarts-for-react to src/test/EchartsStub.tsx,
// which lists each bar as "name: value".

// ---------- Fixtures ----------
// Small responses shaped exactly like COHORT_SUMMARY_QUERY's result.

/** Formats a number the way the panel does, whatever the test locale. */
const n = (value: number) => value.toLocaleString();

const value = (overrides: Partial<DemographyValue> = {}): DemographyValue => ({
  id: "palette:demography/value",
  sex: null,
  race: null,
  ethnicity: null,
  count_mode: "EXACT",
  count_status: "REPORTED",
  participant_count: 0,
  ...overrides,
});

const group = (
  summarized_slot: DemographyGroup["summarized_slot"],
  values: DemographyValue[] | null,
): DemographyGroup => ({ summarized_slot, values });

const summaryOf = (
  overrides: Partial<CohortSummaryResult> = {},
): CohortSummaryResult => ({
  release: "example-release",
  min_count: 10,
  suppressed_study_count: 0,
  participant_count: 940,
  count_mode: "EXACT",
  count_status: "REPORTED",
  studies: [
    { research_study: "palette:study_one" },
    { research_study: "palette:study_two" },
  ],
  summary: { demographics: [] },
  ...overrides,
});

/** A cohort of 940 with a released sex, race and ethnicity breakdown. */
const t2d = summaryOf({
  summary: {
    demographics: [
      group("sex", [
        value({ sex: "MALE", participant_count: 450 }),
        value({ sex: "FEMALE", participant_count: 480 }),
      ]),
      group("race", [
        value({ race: ["WHITE"], participant_count: 510 }),
        value({ race: ["BLACK_OR_AFRICAN_AMERICAN"], participant_count: 231 }),
      ]),
      group("ethnicity", [
        value({ ethnicity: "HISPANIC_OR_LATINO", participant_count: 140 }),
      ]),
    ],
  },
});

const withSex = (...values: DemographyValue[]) =>
  summaryOf({ summary: { demographics: [group("sex", values)] } });

// ----------------------------------------------------------------------

describe("Demographics", () => {
  describe("before there is a breakdown", () => {
    it("prompts for criteria, with no tabs, before there is a cohort", () => {
      render(<Demographics />);

      expect(
        screen.getByText("Include a concept to see its demographic breakdown."),
      ).toBeInTheDocument();
      expect(screen.queryByRole("tab")).toBeNull();
    });

    it("says so when no summary matches the selection", () => {
      render(<Demographics filteredSummary={null} />);

      expect(
        screen.getByText("No summary is available for this selection."),
      ).toBeInTheDocument();
      expect(screen.queryByRole("tab")).toBeNull();
    });

    it("shows skeleton bars, not the prompt, on the first load", () => {
      render(<Demographics isLoading />);

      expect(
        screen.getByRole("progressbar", { name: "Loading demographics" }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("region", { name: "Demographics" }),
      ).toHaveAttribute("aria-busy", "true");
    });

    it("shows an error, not the counts, when the request fails", () => {
      render(
        <Demographics filteredSummary={t2d} error={new Error("Network down")} />,
      );

      expect(screen.getByRole("alert")).toHaveTextContent(
        "Couldn't load demographics.",
      );
      expect(screen.queryByText(/participants/)).toBeNull();
      expect(screen.queryByRole("tab")).toBeNull();
    });
  });

  describe("header", () => {
    it("is a labelled panel with the cohort size and study count", () => {
      render(<Demographics filteredSummary={t2d} />);

      expect(
        screen.getByRole("region", { name: "Demographics" }),
      ).toBeInTheDocument();
      expect(
        screen.getByText(`${n(940)} participants · 2 studies`),
      ).toBeInTheDocument();
    });

    it("marks an obfuscated cohort size with ~", () => {
      render(
        <Demographics filteredSummary={summaryOf({ count_mode: "OBFUSCATED" })} />,
      );

      expect(
        screen.getByText(`~${n(940)} participants · 2 studies`),
      ).toBeInTheDocument();
    });

    it("explains an unreleased cohort size instead of showing a number", () => {
      render(
        <Demographics
          filteredSummary={summaryOf({
            count_status: "WITHHELD",
            participant_count: 940,
          })}
        />,
      );

      expect(
        screen.getByText(`${statusText("WITHHELD").message} · 2 studies`),
      ).toBeInTheDocument();
      expect(screen.queryByText(/940/)).toBeNull();
    });
  });

  describe("breakdown", () => {
    it("shows sex by default, largest first", () => {
      render(<Demographics filteredSummary={t2d} />);

      expect(screen.getByRole("tab", { name: "Sex" })).toHaveAttribute(
        "aria-selected",
        "true",
      );
      const bars = screen
        .getAllByRole("listitem")
        .map((li) => li.textContent);
      expect(bars).toEqual(["Female: 480", "Male: 450"]);
    });

    it("switches to race and ethnicity", async () => {
      const user = userEvent.setup();
      render(<Demographics filteredSummary={t2d} />);

      await user.click(screen.getByRole("tab", { name: "Race" }));
      expect(screen.getByText("White: 510")).toBeInTheDocument();
      expect(
        screen.getByText("Black or African American: 231"),
      ).toBeInTheDocument();

      await user.click(screen.getByRole("tab", { name: "Ethnicity" }));
      expect(screen.getByText("Hispanic or Latino: 140")).toBeInTheDocument();
    });

    it("says so when the cohort has no data for a breakdown", async () => {
      const user = userEvent.setup();
      render(
        <Demographics
          filteredSummary={withSex(value({ sex: "FEMALE", participant_count: 5 }))}
        />,
      );

      await user.click(screen.getByRole("tab", { name: "Ethnicity" }));

      expect(
        screen.getByText("Not reported for this cohort."),
      ).toBeInTheDocument();
    });

    it("says so for every breakdown when the API sends no demographics", async () => {
      const user = userEvent.setup();
      render(
        <Demographics
          filteredSummary={summaryOf({ summary: { demographics: null } })}
        />,
      );

      for (const tab of ["Sex", "Race", "Ethnicity"]) {
        await user.click(screen.getByRole("tab", { name: tab }));
        expect(
          screen.getByText("Not reported for this cohort."),
        ).toBeInTheDocument();
      }
    });

    it("shows the privacy note with the breakdown", () => {
      render(<Demographics filteredSummary={t2d} />);
      expect(screen.getByText(COUNTS_PRIVACY_NOTE)).toBeInTheDocument();
    });
  });

  describe("unreported values", () => {
    const belowMin = value({
      sex: "UNKNOWN",
      count_status: "BELOW_MIN_COUNT",
      participant_count: 7,
    });

    it("lists an unreported value as text, never as a bar or a number", () => {
      render(
        <Demographics
          filteredSummary={withSex(
            value({ sex: "FEMALE", participant_count: 480 }),
            belowMin,
          )}
        />,
      );

      expect(screen.getByText("Female: 480")).toBeInTheDocument();
      expect(screen.getByText("Unknown")).toBeInTheDocument();
      expect(screen.queryByText(/^Unknown:/)).toBeNull();
      expect(screen.queryByText(/\b7\b/)).toBeNull();
    });

    // Wording and marks come from statusText, which summary.test.ts covers.
    it.each(["BELOW_MIN_COUNT", "WITHHELD", "LISTED"] as const)(
      "marks a %s value and explains it",
      (status) => {
        const { mark, message } = statusText(status);
        render(
          <Demographics
            filteredSummary={withSex(
              value({ sex: "UNKNOWN", count_status: status }),
            )}
          />,
        );

        // The row shows the mark; screen readers get the full message.
        expect(screen.getByText(mark)).toBeInTheDocument();
        expect(
          screen.getByLabelText(`Unknown: ${message}`),
        ).toBeInTheDocument();
        // The footnote explains the mark.
        expect(screen.getByText(`${mark} ${message}`)).toBeInTheDocument();
      },
    );

    it("shows one footnote per mark, however many rows use it", () => {
      render(
        <Demographics
          filteredSummary={withSex(
            value({ sex: "UNKNOWN", count_status: "BELOW_MIN_COUNT" }),
            value({ sex: "MALE", count_status: "BELOW_MIN_COUNT" }),
            value({ sex: "FEMALE", count_status: "WITHHELD" }),
          )}
        />,
      );

      const below = statusText("BELOW_MIN_COUNT");
      const withheld = statusText("WITHHELD");
      expect(
        screen.getAllByText(`${below.mark} ${below.message}`),
      ).toHaveLength(1);
      expect(
        screen.getAllByText(`${withheld.mark} ${withheld.message}`),
      ).toHaveLength(1);
    });

    it("shows no footnotes when every value is reported", () => {
      render(<Demographics filteredSummary={t2d} />);

      for (const status of ["BELOW_MIN_COUNT", "WITHHELD", "LISTED"] as const) {
        expect(screen.queryByText(statusText(status).message, { exact: false })).toBeNull();
      }
    });
  });
});
