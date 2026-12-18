import {
  conditionFacet,
  measurementFacet,
  procedureFacet,
  visualizationOf,
} from "../test/fixtures";
import {
  cohortSize,
  measurementCharts,
  topConditions,
  topProcedures,
} from "./visualizations";

// ----------------------------------------------------------------------

describe("cohortSize", () => {
  it("is the reported participant count", () => {
    expect(cohortSize(visualizationOf())).toBe(1000);
  });

  it("is null when the count is below the reporting threshold", () => {
    expect(
      cohortSize(
        visualizationOf({
          count_status: "BELOW_MIN_COUNT",
          participant_count: null,
        }),
      ),
    ).toBeNull();
  });
});

describe("topConditions", () => {
  it("lists reported counts largest first, labelled from terms", () => {
    const result = visualizationOf({
      terms: { A: { label: "Asthma" }, B: { label: "Bronchitis" } },
      summary: {
        conditions: [conditionFacet("A", 10), conditionFacet("B", 42)],
        procedures: null,
        measurements: null,
      },
    });

    expect(topConditions(result)).toEqual([
      { label: "Bronchitis", count: 42, approximate: false },
      { label: "Asthma", count: 10, approximate: false },
    ]);
  });

  it("drops the synthetic release's label prefix", () => {
    const result = visualizationOf({
      terms: { "MONDO:1": { label: "Synthetic label: MONDO:1" } },
      summary: {
        conditions: [conditionFacet("MONDO:1", 5)],
        procedures: null,
        measurements: null,
      },
    });

    expect(topConditions(result)[0].label).toBe("MONDO:1");
  });

  it("drops rows whose count isn't reported and falls back to the concept", () => {
    const result = visualizationOf({
      summary: {
        conditions: [conditionFacet("A", 4), conditionFacet("B", null)],
        procedures: null,
        measurements: null,
      },
    });

    expect(topConditions(result)).toEqual([
      { label: "A", count: 4, approximate: false },
    ]);
  });

  it("marks obfuscated counts as approximate", () => {
    const result = visualizationOf({
      summary: {
        conditions: [{ ...conditionFacet("A", 4), count_mode: "OBFUSCATED" }],
        procedures: null,
        measurements: null,
      },
    });

    expect(topConditions(result)[0].approximate).toBe(true);
  });

  it("keeps the top twenty", () => {
    const result = visualizationOf({
      summary: {
        conditions: Array.from({ length: 22 }, (_, index) =>
          conditionFacet(`C${index}`, index + 1),
        ),
        procedures: null,
        measurements: null,
      },
    });

    const rows = topConditions(result);
    expect(rows).toHaveLength(20);
    expect(rows[0].label).toBe("C21");
    expect(rows[19].label).toBe("C2");
  });

  it("is empty when the response has no conditions", () => {
    const result = visualizationOf({
      summary: { conditions: null, procedures: null, measurements: null },
    });

    expect(topConditions(result)).toEqual([]);
  });
});

describe("topProcedures", () => {
  it("reads procedure concepts", () => {
    const result = visualizationOf({
      terms: { P: { label: "Echocardiogram" } },
      summary: {
        conditions: null,
        procedures: [procedureFacet("P", 10)],
        measurements: null,
      },
    });

    expect(topProcedures(result)).toEqual([
      { label: "Echocardiogram", count: 10, approximate: false },
    ]);
  });
});

describe("measurementCharts", () => {
  const withMeasurements = (
    measurements: ReturnType<typeof measurementFacet>[],
  ) =>
    visualizationOf({
      summary: { conditions: null, procedures: null, measurements },
    });

  it("orders bins by value, rounding and labelling open ends", () => {
    const [chart] = measurementCharts(
      withMeasurements([
        measurementFacet("FAST_GLUC_BLD", "mg/dL", 900, [
          [128.3, null, 479],
          [86.06, 106.7, 489],
          [null, 86.06, 434],
        ]),
      ]),
    );

    expect(chart).toEqual({
      label: "Fast Gluc Bld",
      unit: "mg/dL",
      measured: 900,
      approximate: false,
      bins: [
        { label: "<86.1", count: 434, status: "REPORTED", approximate: false },
        {
          label: "86.1–106.7",
          count: 489,
          status: "REPORTED",
          approximate: false,
        },
        { label: "≥128.3", count: 479, status: "REPORTED", approximate: false },
      ],
    });
  });

  it("keeps unreported bins with no count", () => {
    const [chart] = measurementCharts(
      withMeasurements([
        measurementFacet("HEMO_A1C", "%", 50, [
          [null, 5.5, 40],
          [5.5, null, null],
        ]),
      ]),
    );

    expect(chart.bins[1]).toMatchObject({
      count: null,
      status: "BELOW_MIN_COUNT",
    });
  });

  it("drops measurements whose own count isn't reported", () => {
    expect(
      measurementCharts(
        withMeasurements([
          measurementFacet("HEMO_A1C", "%", null, [[null, 5.5, 40]]),
        ]),
      ),
    ).toEqual([]);
  });

  it("labels from terms or the code", () => {
    const charts = measurementCharts(
      visualizationOf({
        terms: { BP_SYSTOLIC: { label: "Systolic blood pressure" } },
        summary: {
          conditions: null,
          procedures: null,
          measurements: [
            measurementFacet("NEW_LAB", "mg/L", 10, []),
            measurementFacet("BP_SYSTOLIC", "mm[Hg]", 10, []),
          ],
        },
      }),
    );

    expect(charts.map((chart) => [chart.label, chart.unit])).toEqual([
      ["New Lab", "mg/L"],
      ["Systolic blood pressure", "mmHg"],
    ]);
  });

  it("sorts by name, then unit, so related measurements sit together", () => {
    const charts = measurementCharts(
      withMeasurements([
        measurementFacet("BP_SYSTOLIC", "mm[Hg]", 10, []),
        measurementFacet("ALBUMIN_CREATININE", "mg/g{creat}", 10, []),
        measurementFacet("EGFR", "mL/min/{1.73_m2}", 10, []),
        measurementFacet("ALBUMIN_CREATININE", "mg/g", 10, []),
        measurementFacet("BP_DIASTOLIC", "mm[Hg]", 10, []),
      ]),
    );

    expect(charts.map((chart) => [chart.label, chart.unit])).toEqual([
      ["Albumin Creatinine", "mg/g"],
      ["Albumin Creatinine", "mg/g creat"],
      ["Bp Diastolic", "mmHg"],
      ["Bp Systolic", "mmHg"],
      ["Egfr", "mL/min/1.73 m2"],
    ]);
  });
});
