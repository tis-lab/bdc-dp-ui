import { AgeRangeInput, CriteriaNode } from "../api/graphql/schema";
import {
  ETHNICITY_OPTIONS,
  RACE_OPTIONS,
  SEX_OPTIONS,
} from "../constants/demographicOptions";
import {
  type FilterValues,
  type RangeValue,
  isMultiValue,
  isRangeValue,
} from "./filters";

// API takes age in days
const DAYS_PER_YEAR = 365;

// Disclosure policy (policy/disclosure-policy.yaml, age facet): ranges must be
// at least one 10-year bin wide, and the last bin is open-ended from age 90.
export const AGE_BIN_DAYS = 10 * DAYS_PER_YEAR; // 3650
export const AGE_OPEN_FROM_DAYS = 90 * DAYS_PER_YEAR; // 32850

// the age range in the days the API takes; null when unbounded
const ageRange = (v: RangeValue): AgeRangeInput | null => {
  const gte = v.op !== "lte" && v.min != null ? v.min * DAYS_PER_YEAR : null;
  const lt =
    v.op !== "gte" && v.max != null ? (v.max + 1) * DAYS_PER_YEAR : null;
  if (gte == null && lt == null) return null;
  return {
    ...(gte != null && { gte_days: gte }),
    ...(lt != null && { lt_days: lt }),
  };
};

// returns why the API would reject this age range, or null if it's fine;
// checks the days actually sent, so it can't drift from ageNode
export const ageRangeError = (v: RangeValue): string | null => {
  const r = ageRange(v);
  if (!r) return null;
  const { gte_days: gteDays, lt_days: ltDays } = r;
  if (gteDays != null && ltDays != null) {
    return ltDays - gteDays < AGE_BIN_DAYS
      ? "Age ranges must span at least 10 years."
      : null;
  }
  if (ltDays != null && ltDays < AGE_BIN_DAYS)
    return "“At most” must be 9 or older, to cover at least 10 years.";
  if (gteDays != null && gteDays > AGE_OPEN_FROM_DAYS)
    return "“At least” can be 90 at most; 90+ is the oldest age group.";
  return null;
};

// converts the labels the user picked into API enum values using a lookup table
const mapValues = <T extends string>(
  labels: string[],
  table: Record<string, T>,
): T[] => labels.map((l) => table[l]).filter((x): x is T => x !== undefined);

export interface CriteriaParts {
  include: CriteriaNode[];
  exclude: CriteriaNode[];
}

// demographic and age filters as criteria, split by include/exclude
export const filtersToCriteria = (filters: FilterValues): CriteriaParts => {
  const include: CriteriaNode[] = [];
  const exclude: CriteriaNode[] = [];

  const age = filters.age;
  if (age && isRangeValue(age)) {
    const r = ageRange(age);
    if (r)
      include.push({
        criterion: { criterion_type: "ParticipantCriterion", age_at_index: r },
      });
  }

  const multi = (
    key: "sex" | "race" | "ethnicity",
    table: Record<string, string>,
  ) => {
    const v = filters[key];
    if (!v || !isMultiValue(v)) return;
    const vals = mapValues(v.values, table);
    if (vals.length === 0) return; // API rejects empty lists
    const node: CriteriaNode = {
      criterion: {
        criterion_type: "DemographyCriterion",
        [key]: vals as [string, ...string[]],
      },
    };
    (v.mode === "exclude" ? exclude : include).push(node);
  };

  multi("sex", SEX_OPTIONS);
  multi("race", RACE_OPTIONS);
  multi("ethnicity", ETHNICITY_OPTIONS);
  return { include, exclude };
};
