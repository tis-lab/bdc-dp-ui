import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Demographics from "./Demographics";
import type { DemographyValue } from "../../api/graphql/queries/cohortSummary";
import { COUNTS_PRIVACY_NOTE, statusText } from "../../utils/summary";
import {
  summaryOf,
  demographyGroup as group,
  demographyValue as value,
} from "../../test/fixtures";

// jest.config.js maps echarts-for-react to src/test/EchartsStub.tsx,
// which lists each bar as "name: value".

// ---------- Fixtures ----------
// Small responses shaped exactly like COHORT_SUMMARY_QUERY's result.

/** Formats a number the way the panel does, whatever the test locale. */
const n = (value: number) => value.toLocaleString();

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

const legendEntries = (short: string, message: string) =>
  screen.queryAllByText(
    (_, el) =>
      el?.tagName === "SPAN" && el.textContent === `${short}: ${message}`,
  );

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

    it("keeps the tabs and privacy note in place while loading", () => {
      render(<Demographics isLoading />);

      // Same shape as the loaded panel, so nothing jumps when data lands.
      for (const name of ["Sex", "Race", "Ethnicity"]) {
        expect(screen.getByRole("tab", { name })).toBeDisabled();
      }
      expect(screen.getByText(COUNTS_PRIVACY_NOTE)).toBeInTheDocument();
    });

    it("shows an error, not the counts, when the request fails", () => {
      render(
        <Demographics
          filteredSummary={t2d}
          error={new Error("Network down")}
        />,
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
        <Demographics
          filteredSummary={summaryOf({ count_mode: "OBFUSCATED" })}
        />,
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
      const bars = screen.getAllByRole("listitem").map((li) => li.textContent);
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
          filteredSummary={withSex(
            value({ sex: "FEMALE", participant_count: 5 }),
          )}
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

    // Wording and icons come from statusText, which summary.test.ts covers.
    it.each(["BELOW_MIN_COUNT", "WITHHELD", "LISTED"] as const)(
      "marks a %s value and explains it",
      (status) => {
        const { short, message } = statusText(status);
        render(
          <Demographics
            filteredSummary={withSex(
              value({ sex: "UNKNOWN", count_status: status }),
            )}
          />,
        );

        // The row shows the status icon; screen readers get the full message.
        const row = screen.getByLabelText(`Unknown: ${message}`);
        expect(
          within(row).getByRole("img", { name: short }),
        ).toBeInTheDocument();
        // The legend explains the icon.
        expect(legendEntries(short, message)).toHaveLength(1);
      },
    );

    it("shows one legend entry per status, however many rows use it", () => {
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
      expect(legendEntries(below.short, below.message)).toHaveLength(1);
      expect(legendEntries(withheld.short, withheld.message)).toHaveLength(1);
    });

    it("shows no footnotes when every value is reported", () => {
      render(<Demographics filteredSummary={t2d} />);

      for (const status of ["BELOW_MIN_COUNT", "WITHHELD", "LISTED"] as const) {
        expect(
          screen.queryByText(statusText(status).message, { exact: false }),
        ).toBeNull();
      }
    });
  });
  describe("bar labels", () => {
    const bar = (text: string) => screen.getByText(text);

    it("shows the count and its share of the cohort", () => {
      render(
        <Demographics
          filteredSummary={withSex(
            value({ sex: "FEMALE", participant_count: 480 }),
          )}
        />,
      );
      // 480 of the 940 in the cohort
      expect(bar("Female: 480")).toHaveAttribute("title", `${n(480)} · 51%`);
    });

    it("marks an obfuscated count with ~", () => {
      render(
        <Demographics
          filteredSummary={withSex(
            value({
              sex: "FEMALE",
              participant_count: 480,
              count_mode: "OBFUSCATED",
            }),
          )}
        />,
      );
      expect(bar("Female: 480")).toHaveAttribute("title", `~${n(480)} · 51%`);
    });

    it.each(["BELOW_MIN_COUNT", "WITHHELD", "LISTED"] as const)(
      "hides the share when the cohort total is %s",
      (status) => {
        render(
          <Demographics
            filteredSummary={summaryOf({
              count_status: status,
              participant_count: null,
              summary: {
                demographics: [
                  group("sex", [
                    value({ sex: "FEMALE", participant_count: 480 }),
                  ]),
                ],
              },
            })}
          />,
        );
        expect(bar("Female: 480")).toHaveAttribute("title", n(480));
      },
    );
  });

  describe("header by status", () => {
    it("explains a below-threshold cohort, with its study count", () => {
      render(
        <Demographics
          filteredSummary={summaryOf({
            count_status: "BELOW_MIN_COUNT",
            participant_count: null,
          })}
        />,
      );
      expect(
        screen.getByText(
          `${statusText("BELOW_MIN_COUNT").message} · 2 studies`,
        ),
      ).toBeInTheDocument();
    });

    it("shows neither a cohort nor a study count when LISTED", () => {
      render(
        <Demographics
          filteredSummary={summaryOf({
            count_status: "LISTED",
            participant_count: null,
          })}
        />,
      );
      expect(
        screen.getByText(statusText("LISTED").message),
      ).toBeInTheDocument();
      expect(screen.queryByText(/stud(y|ies)/)).toBeNull();
    });

    it("says Not available when REPORTED comes with no count", () => {
      render(
        <Demographics
          filteredSummary={summaryOf({ participant_count: null })}
        />,
      );
      expect(
        screen.getByText(`${statusText(null).message} · 2 studies`),
      ).toBeInTheDocument();
    });

    it("shows no ~ when the mode is missing", () => {
      render(
        <Demographics filteredSummary={summaryOf({ count_mode: null })} />,
      );
      expect(
        screen.getByText(`${n(940)} participants · 2 studies`),
      ).toBeInTheDocument();
    });

    it("adds suppressed studies to the listed ones", () => {
      render(
        <Demographics
          filteredSummary={summaryOf({ suppressed_study_count: 1 })}
        />,
      );
      expect(
        screen.getByText(`${n(940)} participants · 3 studies`),
      ).toBeInTheDocument();
    });

    it("says study, not studies, for one", () => {
      render(
        <Demographics
          filteredSummary={summaryOf({
            studies: [{ research_study: "palette:study_one" }],
          })}
        />,
      );
      expect(
        screen.getByText(`${n(940)} participants · 1 study`),
      ).toBeInTheDocument();
    });
  });

  describe("unknown values", () => {
    it.each([
      ["no status", { count_status: null }],
      ["REPORTED with no count", { participant_count: null }],
    ] as const)("marks a value with %s as not available", (_, overrides) => {
      render(
        <Demographics
          filteredSummary={withSex(value({ sex: "UNKNOWN", ...overrides }))}
        />,
      );
      const { short, message } = statusText(null);

      const row = screen.getByLabelText(`Unknown: ${message}`);
      expect(within(row).getByRole("img", { name: short })).toBeInTheDocument();
      expect(legendEntries(short, message)).toHaveLength(1);
      expect(screen.queryByText(/^Unknown:/)).toBeNull();
    });
  });
});
