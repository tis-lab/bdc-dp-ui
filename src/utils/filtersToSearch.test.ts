import {
  AGE_BIN_DAYS,
  AGE_OPEN_FROM_DAYS,
  ageRangeError,
  filtersToSearch,
} from "./filtersToSearch";
import type { FilterValues, MultiValue, RangeValue } from "./filters";

// The API takes age in days; the UI uses years (365 days each).
const days = (years: number) => years * 365;

const range = (
  op: RangeValue["op"],
  min: number | null,
  max: number | null,
): RangeValue => ({ op, min, max });

const include = (...values: string[]): MultiValue => ({
  mode: "include",
  values,
});

const exclude = (...values: string[]): MultiValue => ({
  mode: "exclude",
  values,
});

describe("filtersToSearch", () => {
  it("returns no filters when nothing is set", () => {
    expect(filtersToSearch({})).toEqual([]);
  });

  describe("age", () => {
    it("sends both bounds for between, with the upper year inclusive", () => {
      // "40–75" keeps everyone up to the day before their 76th birthday.
      expect(filtersToSearch({ age: range("between", 40, 75) })).toEqual([
        { age: { gteDays: days(40), ltDays: days(76) } },
      ]);
    });

    it("sends only the lower bound for gte, ignoring max", () => {
      expect(filtersToSearch({ age: range("gte", 18, 90) })).toEqual([
        { age: { gteDays: days(18) } },
      ]);
    });

    it("sends only the upper bound for lte, ignoring min", () => {
      expect(filtersToSearch({ age: range("lte", 10, 65) })).toEqual([
        { age: { ltDays: days(66) } },
      ]);
    });

    it("sends only the bound that is set for between", () => {
      expect(filtersToSearch({ age: range("between", null, 30) })).toEqual([
        { age: { ltDays: days(31) } },
      ]);
      expect(filtersToSearch({ age: range("between", 30, null) })).toEqual([
        { age: { gteDays: days(30) } },
      ]);
    });

    it("keeps a lower bound of 0 rather than treating it as unset", () => {
      expect(filtersToSearch({ age: range("between", 0, 1) })).toEqual([
        { age: { gteDays: 0, ltDays: days(2) } },
      ]);
    });

    it("sends nothing when neither bound applies", () => {
      expect(filtersToSearch({ age: range("between", null, null) })).toEqual(
        [],
      );
      expect(filtersToSearch({ age: range("gte", null, 50) })).toEqual([]);
      expect(filtersToSearch({ age: range("lte", 50, null) })).toEqual([]);
    });

    it("ignores an age filter that holds a multi-select value", () => {
      const filters = { age: include("40") } as FilterValues;
      expect(filtersToSearch(filters)).toEqual([]);
    });
  });

  describe("sex, race and ethnicity", () => {
    it("maps selected labels to API enum values", () => {
      expect(filtersToSearch({ sex: include("Female") })).toEqual([
        { sex: ["FEMALE"] },
      ]);
      expect(
        filtersToSearch({ ethnicity: include("Hispanic or Latino") }),
      ).toEqual([{ ethnicity: ["HISPANIC_OR_LATINO"] }]);
    });

    it("keeps several values in the order they were picked", () => {
      expect(
        filtersToSearch({
          race: include("White", "Black or African American"),
        }),
      ).toEqual([{ race: ["WHITE", "BLACK_OR_AFRICAN_AMERICAN"] }]);
    });

    it("wraps an excluded selection in not", () => {
      expect(filtersToSearch({ race: exclude("Asian", "White") })).toEqual([
        { not: { race: ["ASIAN", "WHITE"] } },
      ]);
    });

    it("drops labels that have no API value", () => {
      expect(filtersToSearch({ sex: include("Female", "Other") })).toEqual([
        { sex: ["FEMALE"] },
      ]);
    });

    it("sends nothing when no label has an API value", () => {
      // The API rejects empty lists, so the filter is left out.
      expect(filtersToSearch({ sex: include("Other") })).toEqual([]);
    });

    it("sends nothing when no values are selected", () => {
      expect(filtersToSearch({ race: include() })).toEqual([]);
      expect(filtersToSearch({ race: exclude() })).toEqual([]);
    });

    it("ignores a demographic filter that holds a range value", () => {
      const filters = { sex: range("between", 1, 2) } as FilterValues;
      expect(filtersToSearch(filters)).toEqual([]);
    });
  });

  it("returns one filter per set field, in age, sex, race, ethnicity order", () => {
    const filters: FilterValues = {
      ethnicity: include("Not Hispanic or Latino"),
      race: exclude("Asian"),
      sex: include("Male"),
      age: range("gte", 65, null),
    };

    expect(filtersToSearch(filters)).toEqual([
      { age: { gteDays: days(65) } },
      { sex: ["MALE"] },
      { not: { race: ["ASIAN"] } },
      { ethnicity: ["NOT_HISPANIC_OR_LATINO"] },
    ]);
  });
});

// Rules from the backend's disclosure policy (policy/disclosure-policy.yaml,
// age facet): one 10-year bin wide at least, open-ended bin from age 90.
describe("ageRangeError", () => {
  it("uses the policy's bin width and open-ended start, in days", () => {
    expect(AGE_BIN_DAYS).toBe(3650);
    expect(AGE_OPEN_FROM_DAYS).toBe(32850);
  });

  it.each([
    ["exactly one bin, 40–49", range("between", 40, 49)],
    ["the first bin, 0–9", range("between", 0, 9)],
    ["a wide range", range("between", 18, 90)],
    ["At most 9, the smallest upper bound", range("lte", null, 9)],
    ["At least 90, the 90+ bin", range("gte", 90, null)],
    ["At least 0", range("gte", 0, null)],
  ])("accepts %s", (_, value) => {
    expect(ageRangeError(value)).toBeNull();
  });

  it.each([
    [
      "40–48, a year short of a bin",
      range("between", 40, 48),
      /at least 10 years/,
    ],
    ["At most 8", range("lte", null, 8), /“At most” must be 9 or older/],
    ["At least 91", range("gte", 91, null), /“At least” can be 90 at most/],
  ])("rejects %s", (_, value, message) => {
    expect(ageRangeError(value)).toMatch(message);
  });

  it("has nothing to say about a range that sends no filter", () => {
    expect(ageRangeError(range("between", null, null))).toBeNull();
  });

  it("checks the days actually sent", () => {
    // 40–49 goes out as [40y, 50y): exactly one bin.
    expect(filtersToSearch({ age: range("between", 40, 49) })).toEqual([
      { age: { gteDays: days(40), ltDays: days(40) + AGE_BIN_DAYS } },
    ]);
  });
});
