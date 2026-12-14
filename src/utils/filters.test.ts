import {
  isMultiValue,
  isRangeValue,
  type FilterValue,
  type MultiValue,
  type RangeValue,
} from "./filters";

const range = (overrides: Partial<RangeValue> = {}): RangeValue => ({
  op: "between",
  min: 40,
  max: 75,
  ...overrides,
});

const multi = (overrides: Partial<MultiValue> = {}): MultiValue => ({
  mode: "include",
  values: ["Asian", "White"],
  ...overrides,
});

describe("isRangeValue", () => {
  it.each<RangeValue["op"]>(["between", "gte", "lte"])(
    "is true for a range value with op %s",
    (op) => {
      expect(isRangeValue(range({ op }))).toBe(true);
    },
  );

  it("is true for a range value with no bounds set", () => {
    expect(isRangeValue(range({ min: null, max: null }))).toBe(true);
  });

  it("is false for a multi value", () => {
    expect(isRangeValue(multi())).toBe(false);
  });
});

describe("isMultiValue", () => {
  it.each<MultiValue["mode"]>(["include", "exclude"])(
    "is true for a multi value with mode %s",
    (mode) => {
      expect(isMultiValue(multi({ mode }))).toBe(true);
    },
  );

  it("is true for a multi value with no values selected", () => {
    expect(isMultiValue(multi({ values: [] }))).toBe(true);
  });

  it("is false for a range value", () => {
    expect(isMultiValue(range())).toBe(false);
  });
});

describe("range and multi guards together", () => {
  // Each FilterValue must match exactly one guard. If RangeValue and
  // MultiValue ever share an `op` or `mode` field, this fails.
  const samples: FilterValue[] = [
    range(),
    range({ op: "gte", max: null }),
    range({ op: "lte", min: null }),
    multi(),
    multi({ mode: "exclude", values: [] }),
  ];

  it.each(samples)("matches exactly one guard: %j", (value) => {
    expect(Number(isRangeValue(value)) + Number(isMultiValue(value))).toBe(1);
  });

  it("narrows to fields of the matched type", () => {
    const value: FilterValue = range({ min: 18 });
    if (!isRangeValue(value)) throw new Error("expected a range value");
    expect(value.min).toBe(18);
  });
});
