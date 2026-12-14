import type {
  CohortSummaryResult,
  DemographyGroup,
  DemographyValue,
} from "../api/graphql/queries/cohortSummary";
import {
  cohortTotals,
  formatCount,
  isApproximate,
  percentOf,
  statusText,
} from "./summary";

// ---------- Fixtures ----------
// Small, hand-built responses shaped exactly like COHORT_SUMMARY_QUERY's result.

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

const summary = (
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

const withDemographics = (...groups: DemographyGroup[]) =>
  summary({ summary: { demographics: groups } });

// ---------- Display rules ----------

describe("statusText", () => {
  it.each([
    ["BELOW_MIN_COUNT", "*", "Below reporting threshold (possibly zero)"],
    ["WITHHELD", "—", "Count withheld to protect confidentiality"],
    ["LISTED", "†", "Included; count not reported"],
  ] as const)("gives %s the mark %s", (status, mark, message) => {
    expect(statusText(status)).toEqual({ mark, message });
  });

  it("gives each unreported status its own mark", () => {
    const marks = (["BELOW_MIN_COUNT", "WITHHELD", "LISTED"] as const).map(
      (s) => statusText(s).mark,
    );
    expect(new Set(marks).size).toBe(marks.length);
  });

  it("falls back to 'Not available.' for a missing status", () => {
    expect(statusText(null)).toEqual({ mark: "?", message: "Not available" });
  });

  it("falls back to 'Not available.' for REPORTED, which has a number instead", () => {
    expect(statusText("REPORTED").message).toBe("Not available");
  });
});

describe("formatCount", () => {
  it("formats an exact count with the locale's separators", () => {
    expect(formatCount(1234, false)).toBe((1234).toLocaleString());
  });

  it("prefixes an approximate count with ~", () => {
    expect(formatCount(1234, true)).toBe(`~${(1234).toLocaleString()}`);
  });

  it("formats zero", () => {
    expect(formatCount(0, false)).toBe("0");
  });
});

describe("percentOf", () => {
  it("rounds to a whole percentage", () => {
    expect(percentOf(480, 940)).toBe(51);
  });

  it("is 100 when the count is the total", () => {
    expect(percentOf(940, 940)).toBe(100);
  });

  it("is 0 for an empty or unknown total, not NaN or Infinity", () => {
    expect(percentOf(0, 0)).toBe(0);
    expect(percentOf(10, 0)).toBe(0);
    expect(percentOf(10, null)).toBe(0);
  });
});

describe("isApproximate", () => {
  it("is true only for OBFUSCATED", () => {
    expect(isApproximate("OBFUSCATED")).toBe(true);
    expect(isApproximate("EXACT")).toBe(false);
    expect(isApproximate(null)).toBe(false);
  });
});

// ---------- cohortTotals ----------

describe("cohortTotals", () => {
  describe("overall total", () => {
    it("uses the released participant count", () => {
      expect(cohortTotals(summary())).toMatchObject({
        participants: 940,
        status: "REPORTED",
        approximate: false,
      });
    });

    it("flags an obfuscated total as approximate", () => {
      expect(
        cohortTotals(summary({ count_mode: "OBFUSCATED" })).approximate,
      ).toBe(true);
    });

    it("hides a number sent with a status other than REPORTED", () => {
      // The server should never do this; if it does, the number stays hidden.
      const totals = cohortTotals(
        summary({ count_status: "WITHHELD", participant_count: 940 }),
      );
      expect(totals.participants).toBeNull();
      expect(totals.status).toBe("WITHHELD");
    });

    it("counts the studies returned", () => {
      expect(cohortTotals(summary()).studies).toBe(2);
      expect(cohortTotals(summary({ studies: [] })).studies).toBe(0);
    });
  });

  describe("demographic rows", () => {
    it("labels sex, ethnicity and race values in readable text", () => {
      const totals = cohortTotals(
        withDemographics(
          group("sex", [value({ sex: "FEMALE", participant_count: 480 })]),
          group("ethnicity", [
            value({ ethnicity: "HISPANIC_OR_LATINO", participant_count: 140 }),
          ]),
          group("race", [
            value({
              race: ["BLACK_OR_AFRICAN_AMERICAN"],
              participant_count: 231,
            }),
            value({ race: ["ASIAN", "WHITE"], participant_count: 12 }),
          ]),
        ),
      );

      expect(totals.demographics.sex.map((r) => r.label)).toEqual(["Female"]);
      expect(totals.demographics.ethnicity.map((r) => r.label)).toEqual([
        "Hispanic or Latino",
      ]);
      expect(totals.demographics.race.map((r) => r.label)).toEqual([
        "Black or African American",
        "Asian, White",
      ]);
    });

    it("falls back to the value's id when it has no sex, race or ethnicity", () => {
      const totals = cohortTotals(
        withDemographics(
          group("race", [value({ id: "palette:race/other", race: [] })]),
        ),
      );
      expect(totals.demographics.race[0].label).toBe("palette:race/other");
    });

    it("builds each row from the value's own released count", () => {
      const totals = cohortTotals(
        withDemographics(
          group("sex", [
            value({
              sex: "MALE",
              participant_count: 450,
              count_mode: "OBFUSCATED",
            }),
          ]),
        ),
      );
      expect(totals.demographics.sex).toEqual([
        { label: "Male", count: 450, status: "REPORTED", approximate: true },
      ]);
    });

    it("keeps an unreported value as a row with no number", () => {
      const totals = cohortTotals(
        withDemographics(
          group("sex", [
            value({
              sex: "UNKNOWN",
              count_status: "BELOW_MIN_COUNT",
              participant_count: 7,
            }),
          ]),
        ),
      );
      expect(totals.demographics.sex).toEqual([
        {
          label: "Unknown",
          count: null,
          status: "BELOW_MIN_COUNT",
          approximate: false,
        },
      ]);
    });

    it("orders reported rows largest first, then unreported rows in response order", () => {
      const totals = cohortTotals(
        withDemographics(
          group("race", [
            value({ race: ["ASIAN"], participant_count: 47 }),
            value({ race: ["UNKNOWN"], count_status: "WITHHELD" }),
            value({ race: ["WHITE"], participant_count: 510 }),
            value({
              race: ["AMERICAN_INDIAN_OR_ALASKA_NATIVE"],
              participant_count: 47,
            }),
            value({
              race: ["NATIVE_HAWAIIAN_OR_OTHER_PACIFIC_ISLANDER"],
              count_status: "LISTED",
            }),
          ]),
        ),
      );

      expect(totals.demographics.race.map((r) => r.label)).toEqual([
        "White",
        // Equal counts keep the order the server sent them in.
        "Asian",
        "American Indian or Alaska Native",
        "Unknown",
        "Native Hawaiian or Other Pacific Islander",
      ]);
    });

    it("never adds row counts up into the total", () => {
      // Rows sum to 930; the released total of 940 is shown as-is.
      const totals = cohortTotals(
        summary({
          participant_count: 940,
          summary: {
            demographics: [
              group("sex", [
                value({ sex: "FEMALE", participant_count: 480 }),
                value({ sex: "MALE", participant_count: 450 }),
              ]),
            ],
          },
        }),
      );
      expect(totals.participants).toBe(940);
    });
  });

  describe("missing data", () => {
    it("returns no rows for a slot the response doesn't include", () => {
      const totals = cohortTotals(
        withDemographics(
          group("sex", [value({ sex: "FEMALE", participant_count: 1 })]),
        ),
      );
      expect(totals.demographics.race).toEqual([]);
      expect(totals.demographics.ethnicity).toEqual([]);
    });

    it("returns no rows when a group has no values", () => {
      const totals = cohortTotals(
        withDemographics(group("sex", null), group("race", [])),
      );
      expect(totals.demographics.sex).toEqual([]);
      expect(totals.demographics.race).toEqual([]);
    });

    it("returns no rows for any slot when demographics is null", () => {
      const totals = cohortTotals(summary({ summary: { demographics: null } }));
      expect(totals.demographics).toEqual({ sex: [], race: [], ethnicity: [] });
    });
  });
});
