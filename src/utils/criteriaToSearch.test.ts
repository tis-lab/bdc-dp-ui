import type { SearchItem } from "../api/graphql/queries/resolveTerms";
import type { SearchFilterInput } from "../api/graphql/schema";
import {
  DEFAULT_VALUE_REFINEMENT,
  type ValueRefinementValue,
} from "../components/Refinement/ValueRefinement";
import type { Criteria } from "./criteria";
import {
  cohortFilter,
  conceptOf,
  criterionNode,
  group,
  hasPendingRefinement,
  measurementNode,
  searchFilter,
  unitsFor,
} from "./criteriaToSearch";
import { getSearchItemKey } from "./searchItem";
import { UNITS_BY_CONCEPT } from "../constants/measurementUnits";

// ---------- Fixtures ----------

const term = (id: string, category = "biolink:Disease"): SearchItem => ({
  __typename: "Term",
  id,
  label: id,
  category,
  description: null,
  synonyms: null,
  bdc: { studyCount: 0, studies: [], variableNames: [] },
});

const bdcConcept = (
  conceptType: string,
  bdchmType: string | null,
): SearchItem => ({
  __typename: "BdcConcept",
  conceptType,
  displayLabel: conceptType,
  bdchmType,
  studyCount: 0,
  studies: [],
});

const diabetes = term("MONDO:0005148");
const hypertension = term("HP:0000822");
const asthma = term("MONDO:0004979");
// Measurements with one known unit each (see constants/measurementUnits).
const bmi = bdcConcept("OBA:2045455", "observation"); // kg/m2
const glucose = term("OMOP:4156660", "biolink:ClinicalMeasurement"); // mg/dL
// A measurement with two units, so the user has to pick one.
const ratio = term("OMOP:4154347", "biolink:ClinicalMeasurement"); // mg/g{creat}, mg/g
const procedure = bdcConcept("bdc:angioplasty", "procedure");
const unknownClass = bdcConcept("bdc:specimen", "specimen");

const refined = (
  overrides: Partial<ValueRefinementValue>,
): ValueRefinementValue => ({ ...DEFAULT_VALUE_REFINEMENT, ...overrides });

const criteriaOf = (overrides: Partial<Criteria> = {}): Criteria => ({
  include: [],
  exclude: [],
  match: "all",
  ...overrides,
});

const included = (concept: string): SearchFilterInput => ({
  condition: { concept },
});
const excluded = (concept: string): SearchFilterInput => ({
  not: { condition: { concept } },
});

// ---------- Helpers ----------

describe("conceptOf", () => {
  it("returns a term's id", () => {
    expect(conceptOf(diabetes)).toBe("MONDO:0005148");
  });

  it("returns a BDC concept's conceptType", () => {
    expect(conceptOf(bmi)).toBe("OBA:2045455");
  });
});

describe("unitsFor", () => {
  it("returns the known units for a measurement", () => {
    expect(unitsFor(bmi)).toEqual(["kg/m2"]);
    expect(unitsFor(glucose)).toEqual(["mg/dL"]);
  });

  it("returns every unit for a measurement with several", () => {
    expect(unitsFor(ratio)).toEqual(["mg/g{creat}", "mg/g"]);
  });

  it("returns no units for an unknown concept", () => {
    expect(unitsFor(diabetes)).toEqual([]);
  });
});

describe("UNITS_BY_CONCEPT", () => {
  const entries = Object.entries(UNITS_BY_CONCEPT);

  it("gives every concept at least one unit", () => {
    for (const [, units] of entries) {
      expect(units.length).toBeGreaterThan(0);
    }
  });

  it("has no blank units", () => {
    for (const [, units] of entries) {
      for (const unit of units) expect(unit.trim()).not.toBe("");
    }
  });

  it("has no units that differ only by case", () => {
    // UCUM is case-sensitive, so "mg/dl" next to "mg/dL" is almost always a typo.
    for (const [concept, units] of entries) {
      const lower = units.map((u) => u.toLowerCase());
      expect({ concept, units: new Set(lower).size }).toEqual({
        concept,
        units: units.length,
      });
    }
  });
});

describe("group", () => {
  const a = included("A");
  const b = included("B");

  it("returns null for no nodes", () => {
    expect(group("and", [])).toBeNull();
  });

  it("returns a single node as-is, without a group", () => {
    expect(group("and", [a])).toBe(a);
    expect(group("or", [a])).toBe(a);
  });

  it("wraps two or more nodes in and/or", () => {
    expect(group("and", [a, b])).toEqual({ and: [a, b] });
    expect(group("or", [a, b])).toEqual({ or: [a, b] });
  });
});

// ---------- One criterion ----------

describe("measurementNode", () => {
  const concept = "OMOP:4156660";
  const units = ["mg/dL"];

  it("builds a measurement filter from a complete refinement", () => {
    expect(
      measurementNode(
        concept,
        refined({ op: "lte", value: 140, unit: "mg/dL" }),
        units,
      ),
    ).toEqual({
      measurement: { concept, operator: "LTE", value: 140, unit: "mg/dL" },
    });
  });

  it.each([
    ["eq", "EQ"],
    ["gt", "GT"],
    ["gte", "GTE"],
    ["lt", "LT"],
    ["lte", "LTE"],
  ] as const)("maps %s to %s", (op, operator) => {
    expect(
      measurementNode(concept, refined({ op, value: 1, unit: "mg/dL" }), units),
    ).toMatchObject({ measurement: { operator } });
  });

  it("keeps a value of 0", () => {
    expect(
      measurementNode(concept, refined({ op: "gt", value: 0 }), units),
    ).toMatchObject({ measurement: { value: 0 } });
  });

  it("uses the only unit when none was chosen", () => {
    expect(
      measurementNode(concept, refined({ op: "gte", value: 5 }), units),
    ).toMatchObject({ measurement: { unit: "mg/dL" } });
  });

  it("prefers the chosen unit", () => {
    expect(
      measurementNode(concept, refined({ op: "gte", value: 5, unit: "g" }), [
        "mg",
        "g",
      ]),
    ).toMatchObject({ measurement: { unit: "g" } });
  });

  it("returns null without a unit when several are available", () => {
    expect(
      measurementNode(concept, refined({ op: "gte", value: 5 }), ["mg", "g"]),
    ).toBeNull();
  });

  it("returns null when the measurement has no units", () => {
    expect(
      measurementNode(concept, refined({ op: "gte", value: 5 }), []),
    ).toBeNull();
  });

  it("returns null without a refinement, comparison or value", () => {
    expect(measurementNode(concept, undefined, units)).toBeNull();
    expect(measurementNode(concept, refined({ value: 5 }), units)).toBeNull();
    expect(measurementNode(concept, refined({ op: "gte" }), units)).toBeNull();
  });

  it("does not send upperValue for a single-value comparison", () => {
    const node = measurementNode(
      concept,
      refined({ op: "gte", value: 5, upperValue: 99 }),
      units,
    );
    expect(node).toEqual({
      measurement: { concept, operator: "GTE", value: 5, unit: "mg/dL" },
    });
  });

  describe("between", () => {
    it("sends both ends of the range", () => {
      expect(
        measurementNode(
          concept,
          refined({ op: "between", value: 70, upperValue: 99 }),
          units,
        ),
      ).toEqual({
        measurement: {
          concept,
          operator: "BETWEEN",
          value: 70,
          upperValue: 99,
          unit: "mg/dL",
        },
      });
    });

    it("accepts equal ends", () => {
      expect(
        measurementNode(
          concept,
          refined({ op: "between", value: 70, upperValue: 70 }),
          units,
        ),
      ).not.toBeNull();
    });

    it("returns null without an upper value", () => {
      expect(
        measurementNode(concept, refined({ op: "between", value: 70 }), units),
      ).toBeNull();
    });

    it("returns null for a reversed range", () => {
      expect(
        measurementNode(
          concept,
          refined({ op: "between", value: 99, upperValue: 70 }),
          units,
        ),
      ).toBeNull();
    });
  });
});

describe("criterionNode", () => {
  const complete = refined({ op: "gte", value: 30 });

  it("sends an included condition as is, and an excluded one wrapped in not", () => {
    expect(criterionNode(diabetes, "INCLUDE", undefined)).toEqual(
      included("MONDO:0005148"),
    );
    expect(criterionNode(diabetes, "EXCLUDE", undefined)).toEqual(
      excluded("MONDO:0005148"),
    );
  });

  it("ignores a refinement on a condition", () => {
    expect(criterionNode(diabetes, "INCLUDE", complete)).toEqual(
      included("MONDO:0005148"),
    );
  });

  it("sends other classes as an event", () => {
    expect(criterionNode(procedure, "INCLUDE", undefined)).toEqual({
      event: {
        sourceClass: "Procedure",
        concept: "bdc:angioplasty",
      },
    });
  });
  it("wraps an excluded event in not", () => {
    expect(criterionNode(procedure, "EXCLUDE", undefined)).toEqual({
      not: { event: { sourceClass: "Procedure", concept: "bdc:angioplasty" } },
    });
  });

  it("wraps an excluded measurement without a value in not", () => {
    expect(criterionNode(bmi, "EXCLUDE", undefined)).toEqual({
      not: {
        event: {
          sourceClass: "MeasurementObservation",
          concept: "OBA:2045455",
        },
      },
    });
  });

  it("never sends a selection field", () => {
    const sent = JSON.stringify([
      criterionNode(diabetes, "INCLUDE", undefined),
      criterionNode(diabetes, "EXCLUDE", undefined),
      criterionNode(procedure, "EXCLUDE", undefined),
      criterionNode(bmi, "EXCLUDE", undefined),
    ]);
    expect(sent).not.toContain("selection");
  });
  it("leaves out a concept whose class is unknown", () => {
    expect(criterionNode(unknownClass, "INCLUDE", undefined)).toBeNull();
  });

  it("sends a refined measurement as a value filter", () => {
    expect(criterionNode(bmi, "INCLUDE", complete)).toEqual({
      measurement: {
        concept: "OBA:2045455",
        operator: "GTE",
        value: 30,
        unit: "kg/m2",
      },
    });
  });

  it("wraps an excluded value filter in not", () => {
    expect(criterionNode(bmi, "EXCLUDE", complete)).toEqual({
      not: {
        measurement: {
          concept: "OBA:2045455",
          operator: "GTE",
          value: 30,
          unit: "kg/m2",
        },
      },
    });
  });

  it("needs a chosen unit when a measurement has several", () => {
    const anyRecord = {
      event: {
        sourceClass: "MeasurementObservation",
        concept: "OMOP:4154347",
      },
    };
    expect(
      criterionNode(ratio, "INCLUDE", refined({ op: "lt", value: 30 })),
    ).toEqual(anyRecord);
    expect(
      criterionNode(
        ratio,
        "INCLUDE",
        refined({ op: "lt", value: 30, unit: "mg/g" }),
      ),
    ).toEqual({
      measurement: {
        concept: "OMOP:4154347",
        operator: "LT",
        value: 30,
        unit: "mg/g",
      },
    });
  });

  it("falls back to 'has any record' for a measurement without a complete value", () => {
    // Current behavior: incomplete or invalid input widens the criterion
    // to anyone with this measurement, rather than leaving it out.
    const anyRecord = {
      event: {
        sourceClass: "MeasurementObservation",
        concept: "OBA:2045455",
      },
    };
    expect(criterionNode(bmi, "INCLUDE", undefined)).toEqual(anyRecord);
    expect(criterionNode(bmi, "INCLUDE", refined({ op: "gte" }))).toEqual(
      anyRecord,
    );
    expect(
      criterionNode(
        bmi,
        "INCLUDE",
        refined({ op: "between", value: 30, upperValue: 18 }),
      ),
    ).toEqual(anyRecord);
  });
});

// ---------- Whole filter ----------

describe("searchFilter", () => {
  it("is null with nothing selected", () => {
    expect(searchFilter(criteriaOf(), {})).toBeNull();
  });

  it("is null when every criterion is left out", () => {
    expect(
      searchFilter(criteriaOf({ include: [unknownClass] }), {}),
    ).toBeNull();
  });

  it("sends one criterion on its own, without a group", () => {
    expect(searchFilter(criteriaOf({ include: [diabetes] }), {})).toEqual(
      included("MONDO:0005148"),
    );
    expect(searchFilter(criteriaOf({ exclude: [asthma] }), {})).toEqual(
      excluded("MONDO:0004979"),
    );
  });

  it("combines includes with and for all, or for any", () => {
    const include = [diabetes, hypertension];

    expect(searchFilter(criteriaOf({ include, match: "all" }), {})).toEqual({
      and: [included("HP:0000822"), included("MONDO:0005148")],
    });
    expect(searchFilter(criteriaOf({ include, match: "any" }), {})).toEqual({
      or: [included("HP:0000822"), included("MONDO:0005148")],
    });
  });

  it("requires every exclusion alongside the includes", () => {
    expect(
      searchFilter(
        criteriaOf({
          include: [diabetes, hypertension],
          exclude: [asthma],
          match: "any",
        }),
        {},
      ),
    ).toEqual({
      and: [
        { or: [included("HP:0000822"), included("MONDO:0005148")] },
        excluded("MONDO:0004979"),
      ],
    });
  });

  it("ands exclusions together when there are no includes", () => {
    expect(
      searchFilter(criteriaOf({ exclude: [diabetes, asthma] }), {}),
    ).toEqual({
      and: [excluded("MONDO:0004979"), excluded("MONDO:0005148")],
    });
  });

  it("builds the same filter whatever order items were selected in", () => {
    expect(
      searchFilter(criteriaOf({ include: [diabetes, hypertension] }), {}),
    ).toEqual(
      searchFilter(criteriaOf({ include: [hypertension, diabetes] }), {}),
    );
  });

  it("drops criteria that are left out and keeps the rest", () => {
    expect(
      searchFilter(criteriaOf({ include: [unknownClass, diabetes] }), {}),
    ).toEqual(included("MONDO:0005148"));
  });

  it("applies each measurement's own refinement by its key", () => {
    const filter = searchFilter(criteriaOf({ include: [bmi, glucose] }), {
      [getSearchItemKey(glucose)]: refined({ op: "lt", value: 100 }),
    });

    expect(filter).toEqual({
      and: [
        {
          event: {
            sourceClass: "MeasurementObservation",
            concept: "OBA:2045455",
          },
        },
        {
          measurement: {
            concept: "OMOP:4156660",
            operator: "LT",
            value: 100,
            unit: "mg/dL",
          },
        },
      ],
    });
  });
});

describe("hasPendingRefinement", () => {
  const key = getSearchItemKey;

  it("is false when every measurement is empty or complete", () => {
    expect(
      hasPendingRefinement(criteriaOf({ include: [bmi, glucose] }), {
        [key(glucose)]: refined({ op: "lt", value: 100 }),
      }),
    ).toBe(false);
  });

  it("is true for an invalid range", () => {
    expect(
      hasPendingRefinement(criteriaOf({ include: [bmi] }), {
        [key(bmi)]: refined({ op: "between", value: 200, upperValue: 100 }),
      }),
    ).toBe(true);
  });

  it("is true for a half-filled row, in Exclude too", () => {
    expect(
      hasPendingRefinement(criteriaOf({ exclude: [bmi] }), {
        [key(bmi)]: refined({ op: "gte" }),
      }),
    ).toBe(true);
  });

  it("ignores a refinement left on a concept that isn't a measurement", () => {
    expect(
      hasPendingRefinement(criteriaOf({ include: [diabetes] }), {
        [key(diabetes)]: refined({ op: "gte" }),
      }),
    ).toBe(false);
  });

  it("ignores a refinement for a criterion that was removed", () => {
    expect(
      hasPendingRefinement(criteriaOf({ include: [glucose] }), {
        [key(bmi)]: refined({ op: "gte" }),
      }),
    ).toBe(false);
  });
});

describe("cohortFilter", () => {
  it("is null without concept criteria, even with demographic filters", () => {
    expect(
      cohortFilter(
        criteriaOf(),
        { sex: { mode: "include", values: ["Female"] } },
        {},
      ),
    ).toBeNull();
  });

  it("is the concept filter alone when no demographic filter is set", () => {
    expect(cohortFilter(criteriaOf({ include: [diabetes] }), {}, {})).toEqual(
      included("MONDO:0005148"),
    );
  });

  it("ands demographic filters onto the concept filter", () => {
    expect(
      cohortFilter(
        criteriaOf({ include: [diabetes], exclude: [asthma] }),
        {
          sex: { mode: "include", values: ["Female"] },
          age: { op: "gte", min: 65, max: null },
        },
        {},
      ),
    ).toEqual({
      and: [
        { and: [included("MONDO:0005148"), excluded("MONDO:0004979")] },
        { age: { gteDays: 65 * 365 } },
        { sex: ["FEMALE"] },
      ],
    });
  });
});
