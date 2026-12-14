import { enumToLabel, splitCamelCase } from "./text";

describe("enumToLabel", () => {
  it.each([
    ["FEMALE", "Female"],
    ["BLACK_OR_AFRICAN_AMERICAN", "Black or African American"],
    ["NOT_HISPANIC_OR_LATINO", "Not Hispanic or Latino"],
  ])("%s → %s", (code, label) => {
    expect(enumToLabel(code)).toBe(label);
  });
});

it("handles long uppercase runs in linear time", () => {
  const start = performance.now();
  splitCamelCase("A".repeat(50_000) + "!");
  expect(performance.now() - start).toBeLessThan(50);
});
