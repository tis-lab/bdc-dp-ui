import { sortByCodePoint } from "./sort";

describe("sortByCodePoint", () => {
  it.each([
    ["a", "b", -1],
    ["b", "a", 1],
    ["a", "a", 0],
    ["", "a", -1],
    ["MONDO:0005015", "MONDO:0005044", -1],
    ["ATC:C03", "ATC:A10", 1],
  ])("compare(%j, %j) → %i", (a, b, expected) => {
    expect(sortByCodePoint(a, b)).toBe(expected);
  });

  it("orders uppercase before lowercase, unlike a locale sort", () => {
    expect(["b", "B", "a", "A"].sort(sortByCodePoint)).toEqual([
      "A",
      "B",
      "a",
      "b",
    ]);
  });

  it("orders digits, then ':', then letters", () => {
    expect(["OBA:1", "OBA:A", "OBA1", "OBA:0"].sort(sortByCodePoint)).toEqual([
      "OBA1",
      "OBA:0",
      "OBA:1",
      "OBA:A",
    ]);
  });

  it("matches the default .sort() order", () => {
    const curies = [
      "MONDO:0005015",
      "ATC:C03",
      "OMOP:4336464",
      "mondo:0005015",
      "OBA:VT0001259",
      "ATC:A10",
      "OBA:2045455",
      "MONDO:0005044",
    ];
    expect([...curies].sort(sortByCodePoint)).toEqual([...curies].sort());
  });

  it("does not depend on the runtime locale", () => {
    const words = ["ä", "z", "a", "Z"];
    expect([...words].sort(sortByCodePoint)).toEqual(["Z", "a", "z", "ä"]);
  });
});
