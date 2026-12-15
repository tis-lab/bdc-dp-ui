import type {
  StudyCount,
  SummaryResponse,
} from "../api/graphql/queries/cohortSummary";
import {
  measurementCharts,
  topConditions,
  topProcedures,
} from "./visualizations";

// ----------------------------------------------------------------------

const counts = (...n: number[]): StudyCount[] =>
  n.map((participant_count, i) => ({
    research_study: `study_${i}`,
    participant_count,
  }));

const condition = (
  concept: string,
  values: [status: string | null, studies: StudyCount[]][],
) => ({
  id: concept,
  condition_concept: concept,
  studies: [],
  values: values.map(([condition_status, studies], i) => ({
    id: `${concept}/${i}`,
    condition_concept: concept,
    condition_status,
    studies,
  })),
});

const summaryOf = (
  summary: SummaryResponse["summary"],
  terms: SummaryResponse["terms"] = {},
): SummaryResponse => ({
  release: "example-release",
  min_count: 10,
  filter: [],
  focus: [],
  terms,
  studies: [],
  summary,
});

// ----------------------------------------------------------------------

describe("topConditions", () => {
  it("sums PRESENT counts across studies, largest first, labelled from terms", () => {
    const summary = summaryOf(
      {
        conditions: [
          condition("A", [["PRESENT", counts(5, 5)]]),
          condition("B", [["PRESENT", counts(30, 12)]]),
        ],
      },
      { A: { label: "Asthma" }, B: { label: "Bronchitis" } },
    );

    expect(topConditions(summary)).toEqual([
      { label: "Bronchitis", count: 42 },
      { label: "Asthma", count: 10 },
    ]);
  });

  it("counts only PRESENT values and drops concepts with none", () => {
    const summary = summaryOf({
      conditions: [
        condition("A", [
          ["PRESENT", counts(4)],
          ["HISTORICAL", counts(50)],
        ]),
        condition("B", [["ABSENT", counts(90)]]),
      ],
    });

    expect(topConditions(summary)).toEqual([{ label: "A", count: 4 }]);
  });

  it("keeps the top twenty", () => {
    const summary = summaryOf({
      conditions: Array.from({ length: 22 }, (_, i) =>
        condition(`C${i}`, [["PRESENT", counts(i + 1)]]),
      ),
    });

    const rows = topConditions(summary);
    expect(rows).toHaveLength(20);
    expect(rows[0]).toEqual({ label: "C21", count: 22 });
    expect(rows[19]).toEqual({ label: "C2", count: 3 });
  });

  it("is empty when the response has no conditions", () => {
    expect(topConditions(summaryOf({}))).toEqual([]);
  });
});

describe("topProcedures", () => {
  it("reads procedure concepts and statuses", () => {
    const summary = summaryOf(
      {
        procedures: [
          {
            id: "P",
            procedure_concept: "P",
            studies: [],
            values: [
              {
                id: "P/0",
                procedure_concept: "P",
                procedure_status: "PRESENT",
                studies: counts(7, 3),
              },
            ],
          },
        ],
      },
      { P: { label: "Echocardiogram" } },
    );

    expect(topProcedures(summary)).toEqual([
      { label: "Echocardiogram", count: 10 },
    ]);
  });
});

describe("measurementCharts", () => {
  // Shaped like the fasting glucose facet in the contract examples
  const glucose = (terms: SummaryResponse["terms"] = {}) =>
    summaryOf(
      {
        measurements: [
          {
            id: "palette:measurement/FAST_GLUC_BLD",
            observation_type: "FAST_GLUC_BLD",
            studies: [],
            values: [
              { id: "b", bin_low: 126, bin_unit: "mg/dL", studies: counts(9) },
              {
                id: "c",
                bin_low: 70,
                bin_high: 100,
                bin_unit: "mg/dL",
                studies: counts(8, 2),
              },
              { id: "a", bin_high: 70, bin_unit: "mg/dL", studies: counts(3) },
            ],
          },
        ],
      },
      terms,
    );

  it("orders bins by value, labelling open ends, with the unit from the bins", () => {
    expect(
      measurementCharts(
        glucose({ FAST_GLUC_BLD: { label: "Fasting glucose" } }),
      ),
    ).toEqual([
      {
        id: "FAST_GLUC_BLD",
        label: "Fasting glucose",
        unit: "mg/dL",
        bins: [
          { label: "<70", count: 3 },
          { label: "70–100", count: 10 },
          { label: "≥126", count: 9 },
        ],
      },
    ]);
  });

  it("falls back to the observation type when there is no term", () => {
    expect(measurementCharts(glucose())[0].label).toBe("FAST_GLUC_BLD");
  });
});
