import {
  FilterDef,
  FilterValue,
  isMultiValue,
  isRangeValue,
} from "../components/AdditionalFilters/AdditionalFilters";
import { RangeValue } from "../components/CohortFilterPanel/RangeFilterPanel";

function rangeCore(v: RangeValue): string {
  if (v.op === "gte") return `≥ ${v.min}`;
  if (v.op === "lte") return `≤ ${v.max}`;
  return `${v.min}–${v.max}`;
}

/** Short text inside a filled chip, e.g. "40–75 years" or "Asian, White +1". */
export function formatChipValue(def: FilterDef, v: FilterValue): string {
  if (def.kind === "range") {
    return isRangeValue(v) ? `${rangeCore(v)} ${def.unit}` : "";
  }
  if (!isMultiValue(v)) return "";
  const shown = v.values.slice(0, 2).join(", ");
  const extra = v.values.length > 2 ? ` +${v.values.length - 2}` : "";
  return `${v.mode === "exclude" ? "not " : ""}${shown}${extra}`;
}

/** Full sentence for tooltips and the cohort logic summary. */
export function formatSummary(def: FilterDef, v: FilterValue): string {
  if (def.kind === "range") {
    if (!isRangeValue(v)) return "";
    const verb = v.op === "between" ? "is " : "";
    return `${def.label} ${verb}${rangeCore(v)} ${def.unit}`;
  }
  if (!isMultiValue(v)) return "";
  const many = v.values.length > 1;
  const verb =
    v.mode === "exclude"
      ? many
        ? "is none of"
        : "is not"
      : many
        ? "is any of"
        : "is";
  return `${def.label} ${verb} ${v.values.join(", ")}`;
}
