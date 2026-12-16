import { type SearchFilterInput } from "../api/graphql/schema";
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

// turns the age range from the UI into API filter format
// { age: { gteDays, ltDays } }
const ageNode = (v: RangeValue): SearchFilterInput | null => {
  const gte = v.op !== "lte" && v.min != null ? v.min * DAYS_PER_YEAR : null;
  const lt =
    v.op !== "gte" && v.max != null ? (v.max + 1) * DAYS_PER_YEAR : null;
  if (gte != null && lt != null) return { age: { gteDays: gte, ltDays: lt } };
  if (gte != null) return { age: { gteDays: gte } };
  if (lt != null) return { age: { ltDays: lt } };
  return null;
};

// Disclosure policy (policy/disclosure-policy.yaml, age facet): ranges must be
// at least one 10-year bin wide, and the last bin is open-ended from age 90.
export const AGE_BIN_DAYS = 10 * DAYS_PER_YEAR; // 3650
export const AGE_OPEN_FROM_DAYS = 90 * DAYS_PER_YEAR; // 32850

// returns why the API would reject this age range, or null if it's fine;
// checks the days actually sent, so it can't drift from ageNode
export const ageRangeError = (v: RangeValue): string | null => {
  const node = ageNode(v);
  if (!node || !("age" in node)) return null;
  const { gteDays, ltDays } = node.age;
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

// takes all the filter values from the UI and returns a list of filters that the API can accept as input
export const filtersToSearch = (filters: FilterValues): SearchFilterInput[] => {
  const nodes: SearchFilterInput[] = [];

  const age = filters.age;
  if (age && isRangeValue(age)) {
    const node = ageNode(age);
    if (node) nodes.push(node);
  }

  const multi = <T extends string>(
    key: "sex" | "race" | "ethnicity",
    table: Record<string, T>,
    build: (vals: [T, ...T[]]) => SearchFilterInput,
  ) => {
    const v = filters[key];
    if (!v || !isMultiValue(v)) return;
    const vals = mapValues(v.values, table);
    if (vals.length === 0) return; // API rejects empty lists
    const node = build(vals as [T, ...T[]]);
    nodes.push(v.mode === "exclude" ? { not: node } : node);
  };

  multi("sex", SEX_OPTIONS, (sex) => ({ sex }));
  multi("race", RACE_OPTIONS, (race) => ({ race }));
  multi("ethnicity", ETHNICITY_OPTIONS, (ethnicity) => ({ ethnicity }));

  return nodes;
};
