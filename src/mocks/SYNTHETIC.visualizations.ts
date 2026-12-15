// SYNTHETIC: illustrative counts for two fictional studies, not derived from
// participant data. Stands in for the visualization response until the
// middleware returns conditions, procedures and measurements. Concept IDs are
// placeholders; the measurement list is not final.
import type {
  ConditionSummary,
  MeasurementSummary,
  ProcedureSummary,
  StudyCount,
  SummaryResponse,
} from "../api/graphql/queries/cohortSummary";

const STUDY_ONE = "palette:study_one";
const STUDY_TWO = "palette:study_two";
const STUDY_ONE_TOTAL = 450;
const STUDY_TWO_TOTAL = 410;
// UNKNOWN reported by study two only, as in the contract examples
const STUDY_TWO_UNKNOWN = 12;

const countsOf = (one: number, two: number): StudyCount[] => [
  { research_study: STUDY_ONE, participant_count: one },
  { research_study: STUDY_TWO, participant_count: two },
];

/**
 * As in the contract examples: the concept's studies count everyone with a
 * record, split by status in its values.
 */
const byStatus = (one: number, two: number) => ({
  studies: countsOf(STUDY_ONE_TOTAL, STUDY_TWO_TOTAL),
  statuses: [
    { status: "PRESENT", studies: countsOf(one, two) },
    {
      status: "ABSENT",
      studies: countsOf(
        STUDY_ONE_TOTAL - one,
        STUDY_TWO_TOTAL - two - STUDY_TWO_UNKNOWN,
      ),
    },
    {
      status: "UNKNOWN",
      studies: [
        { research_study: STUDY_TWO, participant_count: STUDY_TWO_UNKNOWN },
      ],
    },
  ],
});

// [concept, label, PRESENT in study one, PRESENT in study two]
type Row = [string, string, number, number];

const CONDITIONS: Row[] = [
  ["SYNTHETIC:condition/hypertension", "Hypertension", 312, 276],
  ["SYNTHETIC:condition/t2d", "Type 2 diabetes mellitus", 290, 251],
  ["SYNTHETIC:condition/hyperlipidemia", "Hyperlipidemia", 241, 198],
  ["SYNTHETIC:condition/obesity", "Obesity", 205, 187],
  ["SYNTHETIC:condition/ckd", "Chronic kidney disease", 132, 101],
  ["SYNTHETIC:condition/cad", "Coronary artery disease", 118, 96],
  ["SYNTHETIC:condition/neuropathy", "Diabetic neuropathy", 97, 84],
  ["SYNTHETIC:condition/sleep_apnea", "Sleep apnea", 88, 71],
  ["SYNTHETIC:condition/heart_failure", "Heart failure", 64, 59],
  ["SYNTHETIC:condition/afib", "Atrial fibrillation", 52, 47],
  ["SYNTHETIC:condition/stroke", "Stroke", 31, 26],
  ["SYNTHETIC:condition/asthma", "Asthma", 22, 19],
  ["SYNTHETIC:condition/depression", "Depressive disorder", 47, 40],
  ["SYNTHETIC:condition/osteoarthritis", "Osteoarthritis", 44, 38],
  ["SYNTHETIC:condition/gerd", "Gastroesophageal reflux disease", 36, 33],
  ["SYNTHETIC:condition/anemia", "Anemia", 29, 27],
  ["SYNTHETIC:condition/hypothyroidism", "Hypothyroidism", 27, 22],
  ["SYNTHETIC:condition/gout", "Gout", 18, 15],
  ["SYNTHETIC:condition/pad", "Peripheral artery disease", 16, 13],
  ["SYNTHETIC:condition/retinopathy", "Diabetic retinopathy", 14, 12],
  ["SYNTHETIC:condition/copd", "Chronic obstructive pulmonary disease", 12, 9],
  ["SYNTHETIC:condition/migraine", "Migraine", 8, 6],
];

const PROCEDURES: Row[] = [
  ["SYNTHETIC:procedure/hba1c_test", "Hemoglobin A1c test", 401, 367],
  ["SYNTHETIC:procedure/lipid_panel", "Lipid panel", 372, 330],
  ["SYNTHETIC:procedure/ecg", "Electrocardiogram", 254, 221],
  ["SYNTHETIC:procedure/eye_exam", "Dilated eye exam", 198, 176],
  ["SYNTHETIC:procedure/echo", "Echocardiogram", 121, 104],
  ["SYNTHETIC:procedure/stress_test", "Cardiac stress test", 87, 70],
  ["SYNTHETIC:procedure/angiography", "Coronary angiography", 61, 52],
  ["SYNTHETIC:procedure/angioplasty", "Coronary angioplasty", 38, 33],
  ["SYNTHETIC:procedure/bypass", "Coronary artery bypass graft", 24, 18],
  ["SYNTHETIC:procedure/pacemaker", "Pacemaker insertion", 15, 12],
  ["SYNTHETIC:procedure/dialysis", "Hemodialysis", 11, 9],
  ["SYNTHETIC:procedure/amputation", "Lower limb amputation", 6, 4],
  ["SYNTHETIC:procedure/chest_xray", "Chest X-ray", 52, 47],
  ["SYNTHETIC:procedure/colonoscopy", "Colonoscopy", 33, 29],
  ["SYNTHETIC:procedure/carotid_us", "Carotid ultrasound", 27, 24],
  ["SYNTHETIC:procedure/pft", "Pulmonary function test", 21, 18],
  ["SYNTHETIC:procedure/cataract", "Cataract surgery", 17, 15],
  ["SYNTHETIC:procedure/retinal_laser", "Retinal laser therapy", 13, 10],
  ["SYNTHETIC:procedure/knee", "Knee replacement", 9, 8],
  ["SYNTHETIC:procedure/bariatric", "Bariatric surgery", 8, 6],
  ["SYNTHETIC:procedure/ablation", "Cardiac ablation", 7, 5],
  ["SYNTHETIC:procedure/kidney_biopsy", "Kidney biopsy", 5, 4],
];

const conditions: ConditionSummary[] = CONDITIONS.map(
  ([concept, , one, two]) => {
    const { studies, statuses } = byStatus(one, two);
    return {
      id: concept,
      condition_concept: concept,
      studies,
      values: statuses.map(({ status, studies }) => ({
        id: `${concept}/${status}`,
        condition_concept: concept,
        condition_status: status,
        studies,
      })),
    };
  },
);

const procedures: ProcedureSummary[] = PROCEDURES.map(
  ([concept, , one, two]) => {
    const { studies, statuses } = byStatus(one, two);
    return {
      id: concept,
      procedure_concept: concept,
      studies,
      values: statuses.map(({ status, studies }) => ({
        id: `${concept}/${status}`,
        procedure_concept: concept,
        procedure_status: status,
        studies,
      })),
    };
  },
);

// [observation_type, label, unit, first boundary, bin width, [study one, study two] per bin]
// FAST_GLUC_BLD is the code used in the contract examples; the others are placeholders.
type MeasurementRow = [
  string,
  string,
  string,
  number,
  number,
  [number, number][],
];

const MEASUREMENTS: MeasurementRow[] = [
  [
    "FAST_GLUC_BLD",
    "Blood glucose",
    "mg/dL",
    70,
    30,
    [
      [24, 20],
      [96, 88],
      [121, 104],
      [78, 70],
      [41, 33],
      [19, 14],
    ],
  ],
  [
    "HBA1C",
    "Hemoglobin A1c",
    "%",
    5,
    1,
    [
      [31, 27],
      [104, 92],
      [118, 101],
      [72, 63],
      [36, 30],
      [18, 12],
    ],
  ],
  [
    "EGFR",
    "eGFR",
    "mL/min/1.73m²",
    15,
    15,
    [
      [12, 9],
      [28, 22],
      [64, 57],
      [118, 104],
      [101, 92],
      [56, 46],
    ],
  ],
  [
    "BP_SYSTOLIC",
    "Systolic blood pressure",
    "mmHg",
    100,
    20,
    [
      [38, 31],
      [112, 98],
      [127, 113],
      [74, 66],
      [28, 22],
    ],
  ],
  [
    "BP_DIASTOLIC",
    "Diastolic blood pressure",
    "mmHg",
    50,
    10,
    [
      [22, 18],
      [101, 90],
      [134, 119],
      [86, 75],
      [36, 28],
    ],
  ],
];

const sum = (bins: [number, number][], i: 0 | 1) =>
  bins.reduce((total, bin) => total + bin[i], 0);

// First and last bins are open-ended, as in the contract examples
const measurements: MeasurementSummary[] = MEASUREMENTS.map(
  ([code, , unit, low, width, bins]) => ({
    id: `palette:measurement/${code}`,
    observation_type: code,
    studies: countsOf(sum(bins, 0), sum(bins, 1)),
    values: bins.map(([one, two], i) => ({
      id: `palette:measurement/${code}/${i}`,
      observation_type: code,
      ...(i > 0 && { bin_low: low + (i - 1) * width }),
      ...(i < bins.length - 1 && { bin_high: low + i * width }),
      bin_unit: unit,
      studies: countsOf(one, two),
    })),
  }),
);

const labelsOf = (rows: [string, string, ...unknown[]][]) =>
  Object.fromEntries(rows.map(([concept, label]) => [concept, { label }]));

export const visualizationSummary: SummaryResponse = {
  release: "example-release",
  min_count: 10,
  filter: [],
  focus: [],
  terms: {
    ...labelsOf(CONDITIONS),
    ...labelsOf(PROCEDURES),
    ...labelsOf(MEASUREMENTS),
  },
  studies: [
    {
      research_study: STUDY_ONE,
      participant_count: STUDY_ONE_TOTAL,
      name: "Example Study One",
    },
    {
      research_study: STUDY_TWO,
      participant_count: STUDY_TWO_TOTAL,
      name: "Example Study Two",
    },
  ],
  summary: { conditions, procedures, measurements },
};
