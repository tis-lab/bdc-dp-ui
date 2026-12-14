import type { SearchItem } from "../api/graphql/queries/resolveTerms";
import { getSearchItemKey, isMeasurement, sourceClassOf } from "./searchItem";

type BdcConceptItem = Extract<SearchItem, { __typename: "BdcConcept" }>;
type TermItem = Extract<SearchItem, { __typename: "Term" }>;

const bdcConcept = (overrides: Partial<BdcConceptItem> = {}): BdcConceptItem => ({
  __typename: "BdcConcept",
  conceptType: "MONDO:0005148",
  displayLabel: "Type 2 diabetes",
  bdchmType: "Condition",
  studyCount: 3,
  studies: ["phs000001", "phs000002", "phs000003"],
  ...overrides,
});

const term = (overrides: Partial<TermItem> = {}): TermItem => ({
  __typename: "Term",
  id: "MONDO:0005148",
  label: "type 2 diabetes mellitus",
  category: "biolink:Disease",
  description: null,
  synonyms: null,
  bdc: { studyCount: 0, studies: [], variableNames: [] },
  ...overrides,
});

describe("getSearchItemKey", () => {
  it("builds a BDC concept's key from its conceptType", () => {
    expect(getSearchItemKey(bdcConcept({ conceptType: "bdc:systolic_bp" }))).toBe(
      "BdcConcept:bdc:systolic_bp",
    );
  });

  it("builds a term's key from its id", () => {
    expect(getSearchItemKey(term({ id: "HP:0000822" }))).toBe("Term:HP:0000822");
  });

  it("gives a BDC concept and a term with the same CURIE different keys", () => {
    const curie = "HP:0000822";
    expect(getSearchItemKey(bdcConcept({ conceptType: curie }))).not.toBe(
      getSearchItemKey(term({ id: curie })),
    );
  });

  it("gives the same item the same key every time", () => {
    // Refinements and query ordering are stored under this key.
    expect(getSearchItemKey(term())).toBe(getSearchItemKey(term()));
  });

  it("ignores fields other than the identifier", () => {
    expect(getSearchItemKey(term({ label: "T2D" }))).toBe(
      getSearchItemKey(term({ label: "type 2 diabetes" })),
    );
  });
});

describe("sourceClassOf", () => {
  describe("BDC concepts", () => {
    it.each([
      ["Condition", "Condition"],
      ["Procedure", "Procedure"],
      ["DrugExposure", "DrugExposure"],
      ["Observation", "MeasurementObservation"],
    ] as const)("maps bdchmType %s to %s", (bdchmType, expected) => {
      expect(sourceClassOf(bdcConcept({ bdchmType }))).toBe(expected);
    });

    it("matches bdchmType regardless of case", () => {
      expect(sourceClassOf(bdcConcept({ bdchmType: "drugexposure" }))).toBe(
        "DrugExposure",
      );
      expect(sourceClassOf(bdcConcept({ bdchmType: "OBSERVATION" }))).toBe(
        "MeasurementObservation",
      );
    });

    it("returns null for an unknown bdchmType", () => {
      expect(sourceClassOf(bdcConcept({ bdchmType: "Specimen" }))).toBeNull();
    });

    it("returns null when bdchmType is missing", () => {
      expect(sourceClassOf(bdcConcept({ bdchmType: null }))).toBeNull();
    });
  });

  describe("terms", () => {
    it("maps biolink:ClinicalMeasurement to MeasurementObservation", () => {
      expect(
        sourceClassOf(term({ category: "biolink:ClinicalMeasurement" })),
      ).toBe("MeasurementObservation");
    });

    it("matches the Biolink category exactly, including case", () => {
      expect(
        sourceClassOf(term({ category: "biolink:clinicalmeasurement" })),
      ).toBe("Condition");
    });

    it("treats any other category as a Condition", () => {
      expect(sourceClassOf(term({ category: "biolink:Disease" }))).toBe(
        "Condition",
      );
      expect(sourceClassOf(term({ category: "biolink:Drug" }))).toBe(
        "Condition",
      );
    });
  });
});

describe("isMeasurement", () => {
  it("is true for a BDC observation concept", () => {
    expect(isMeasurement(bdcConcept({ bdchmType: "Observation" }))).toBe(true);
  });

  it("is true for a clinical measurement term", () => {
    expect(
      isMeasurement(term({ category: "biolink:ClinicalMeasurement" })),
    ).toBe(true);
  });

  it("is false for conditions and other classes", () => {
    expect(isMeasurement(bdcConcept({ bdchmType: "Condition" }))).toBe(false);
    expect(isMeasurement(bdcConcept({ bdchmType: "Procedure" }))).toBe(false);
    expect(isMeasurement(term({ category: "biolink:Disease" }))).toBe(false);
  });

  it("is false when the class is unknown", () => {
    expect(isMeasurement(bdcConcept({ bdchmType: null }))).toBe(false);
  });
});
