import { type CriteriaKind } from "./criteria";

// supported filters
export type FilterKey = "age" | "sex" | "race" | "ethnicity";

// definition of a numeric filter
export type RangeDef = {
  key: FilterKey;
  kind: "range";
  label: string;
  unit: string;
  lo: number;
  hi: number;
  minSpan?: number;
  integer?: boolean;
  check?: (v: RangeValue) => string | null;
};

// definition of a multi selection filter
export type MultiDef = {
  key: FilterKey;
  kind: "multi";
  label: string;
  options: string[];
};

// either filter definition
export type FilterDef = RangeDef | MultiDef;

// user selected state of a multi selection filter
export type MultiValue = {
  mode: CriteriaKind;
  values: string[];
};

// options for numeric operators
export type RangeOp = "between" | "gte" | "lte";
// user selected state of a numeric filter
export type RangeValue = {
  op: RangeOp;
  min: number | null;
  max: number | null;
};

// either filter value
export type FilterValue = RangeValue | MultiValue;
// full filter state, one optional value per FilterKey
export type FilterValues = Partial<Record<FilterKey, FilterValue>>;

// tell the two value types apart by checking which field exists
export const isRangeValue = (v: FilterValue): v is RangeValue => "op" in v;
export const isMultiValue = (v: FilterValue): v is MultiValue => "mode" in v;
