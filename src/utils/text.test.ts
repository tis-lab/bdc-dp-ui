import { enumToLabel, splitCamelCase, ucumToLabel } from "./text";

describe("enumToLabel", () => {
  it.each([
    ["FEMALE", "Female"],
    ["BLACK_OR_AFRICAN_AMERICAN", "Black or African American"],
    ["NOT_HISPANIC_OR_LATINO", "Not Hispanic or Latino"],
    ["GLUCOSE_IN_BLOOD", "Glucose in Blood"],
  ])("%s → %s", (code, label) => {
    expect(enumToLabel(code)).toBe(label);
  });
});

describe("ucumToLabel", () => {
  it.each([
    ["mg/dL", "mg/dL"],
    ["%", "%"],
    ["mm[Hg]", "mmHg"],
    ["mg/g{creat}", "mg/g creat"],
    ["mL/min/{1.73_m2}", "mL/min/1.73 m2"],
  ])("%s → %s", (unit, label) => {
    expect(ucumToLabel(unit)).toBe(label);
  });
});

it("handles long uppercase runs in linear time", () => {
  const start = performance.now();
  splitCamelCase("A".repeat(50_000) + "!");
  expect(performance.now() - start).toBeLessThan(50);
});
