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
