// Display names for the diabetes-labs measurement codes, in chart order. The
// middleware returns no terms for these codes; replace once it does.
export const MEASUREMENT_LABELS: Record<string, string> = {
  GLUCOSE_IN_BLOOD: "Blood glucose",
  FAST_GLUC_BLD: "Fasting blood glucose",
  HEMO_A1C: "Hemoglobin A1c",
  BP_SYSTOLIC: "Systolic blood pressure",
  BP_DIASTOLIC: "Diastolic blood pressure",
  EGFR: "eGFR",
  ALBUMIN_IN_URINE: "Urine albumin",
  ALBUMIN_CREATININE: "Urine albumin/creatinine ratio",
};

// Readable forms of the UCUM units the measurements are binned in
export const UNIT_LABELS: Record<string, string> = {
  "mm[Hg]": "mmHg",
  "mL/min/{1.73_m2}": "mL/min/1.73 m²",
  "mg/g{creat}": "mg/g creatinine",
};
