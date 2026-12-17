import { FilterValue, MultiDef, RangeDef } from "./filters";
import { formatChipValue } from "./formatChipValue";

// ----------------------------------------------------------------------

const age: RangeDef = {
  key: "age",
  kind: "range",
  label: "Age",
  unit: "years",
  lo: 0,
  hi: 120,
};

const race: MultiDef = {
  key: "race",
  kind: "multi",
  label: "Race",
  options: ["Asian", "Black or African American", "White"],
};

const range = (
  op: "between" | "gte" | "lte",
  min: number | null,
  max: number | null,
): FilterValue => ({ op, min, max });

const multi = (
  values: string[],
  mode: "include" | "exclude" = "include",
): FilterValue => ({ mode, values });

// ----------------------------------------------------------------------

describe("formatChipValue", () => {
  describe("range filters", () => {
    it.each([
      ["between", 40, 75, "40–75 years"],
      ["gte", 40, null, "≥ 40 years"],
      ["lte", null, 75, "≤ 75 years"],
    ] as const)("formats %s", (op, min, max, expected) => {
      expect(formatChipValue(age, range(op, min, max))).toBe(expected);
    });

    it("keeps 0 as a value", () => {
      expect(formatChipValue(age, range("between", 0, 17))).toBe("0–17 years");
    });
  });

  describe("multi-select filters", () => {
    it("shows a single value", () => {
      expect(formatChipValue(race, multi(["Asian"]))).toBe("Asian");
    });

    it("shows two values in full", () => {
      expect(formatChipValue(race, multi(["Asian", "White"]))).toBe(
        "Asian, White",
      );
    });

    it("shows the first two values and a count for the rest", () => {
      expect(
        formatChipValue(
          race,
          multi(["Asian", "Black or African American", "White"]),
        ),
      ).toBe("Asian, Black or African American +1");
    });

    it("prefixes excluded values with 'not'", () => {
      expect(formatChipValue(race, multi(["White"], "exclude"))).toBe(
        "not White",
      );
    });
  });

  describe("mismatched definition and value", () => {
    it("returns an empty string for a range def with a multi value", () => {
      expect(formatChipValue(age, multi(["Asian"]))).toBe("");
    });

    it("returns an empty string for a multi def with a range value", () => {
      expect(formatChipValue(race, range("between", 1, 2))).toBe("");
    });
  });
});
