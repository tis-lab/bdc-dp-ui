import { Box, Popover, Stack, Typography } from "@mui/material";
import CohortFilterChip from "../CohortFilterChip";
import { MouseEvent, useState } from "react";
import { filterPopoverPaperSx } from "./AdditionalFilters.styles";
import { MultiFilterPanel, RangeFilterPanel } from "../CohortFilterPanel";
import { RangeValue } from "../CohortFilterPanel/RangeFilterPanel";
import { MultiValue } from "../CohortFilterPanel/MultiFilterPanel";
import { formatChipValue } from "../../utils/formatChipValue";

export type FilterKey = "age" | "sex" | "race" | "ethnicity";

export type RangeDef = {
  key: FilterKey;
  kind: "range";
  label: string;
  unit: string;
  lo: number;
  hi: number;
};

export type MultiDef = {
  key: FilterKey;
  kind: "multi";
  label: string;
  options: string[];
};

export type FilterDef = RangeDef | MultiDef;

// static filter definitions, pending middleware to feed in options
const FILTER_DEFINITIONS: FilterDef[] = [
  {
    key: "age",
    kind: "range",
    label: "Age",
    unit: "years",
    lo: 0,
    hi: 120,
  },
  {
    key: "sex",
    kind: "multi",
    label: "Sex",
    options: ["Female", "Male", "Unknown"],
  },
  {
    key: "race",
    kind: "multi",
    label: "Race",
    options: [
      "American Indian or Alaska Native",
      "Asian",
      "Black or African American",
      "Middle Eastern or North African",
      "Native Hawaiian or Other Pacific Islander",
      "White",
      "More than one race",
      "Unknown",
    ],
  },
  {
    key: "ethnicity",
    kind: "multi",
    label: "Ethnicity",
    options: ["Hispanic or Latino", "Not Hispanic or Latino"],
  },
];

export type FilterValue = RangeValue | MultiValue;

export type FilterValues = Partial<Record<FilterKey, FilterValue>>;

export const isRangeValue = (v: FilterValue): v is RangeValue => "op" in v;
export const isMultiValue = (v: FilterValue): v is MultiValue => "mode" in v;

type Props = {
  value: FilterValues;
  onChange: (next: FilterValues) => void;
};

export default function AdditionalFilters({ value, onChange }: Props) {
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [openKey, setOpenKey] = useState<FilterKey | null>(null);
  const openDef = FILTER_DEFINITIONS.find((d) => d.key === openKey);

  const openPopover = (key: FilterKey) => (e: MouseEvent<HTMLDivElement>) => {
    setAnchorEl(e.currentTarget);
    setOpenKey(key);
  };

  const closePopover = () => {
    setAnchorEl(null);
    setOpenKey(null);
  };

  const setFilter = (key: FilterKey, v: FilterValue | null) => {
    const next: FilterValues = { ...value };
    if (v == null) delete next[key];
    else next[key] = v;
    onChange(next);
  };

  const renderPanel = () => {
    if (!openDef) return null;
    const current = value[openDef.key];
    if (openDef.kind === "range") {
      return (
        <RangeFilterPanel
          key={openDef.key}
          def={openDef}
          initial={current && isRangeValue(current) ? current : undefined}
          canClear={Boolean(current)}
          onApply={(v) => {
            setFilter(openDef.key, v);
            closePopover();
          }}
          onClear={() => {
            setFilter(openDef.key, null);
            closePopover();
          }}
          onCancel={closePopover}
        />
      );
    }
    return (
      <MultiFilterPanel
        key={openDef.key}
        def={openDef}
        initial={current && isMultiValue(current) ? current : undefined}
        canClear={Boolean(current)}
        onApply={(v) => {
          setFilter(openDef.key, v);
          closePopover();
        }}
        onClear={() => {
          setFilter(openDef.key, null);
          closePopover();
        }}
        onCancel={closePopover}
      />
    );
  };

  return (
    <Box>
      <Typography variant="overline">Additional Filters</Typography>
      <Stack direction="row" spacing={1}>
        {FILTER_DEFINITIONS.map((def) => {
          const v = value[def.key];
          return (
            <CohortFilterChip
              key={def.key}
              label={def.label}
              value={v ? formatChipValue(def, v) : undefined}
              isOpen={openKey === def.key}
              onClick={openPopover(def.key)}
              onDelete={v ? () => setFilter(def.key, null) : undefined}
              aria-haspopup="dialog"
              aria-expanded={openKey === def.key}
            />
          );
        })}
      </Stack>

      <Popover
        open={Boolean(openDef)}
        anchorEl={anchorEl}
        onClose={closePopover}
        anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
        transformOrigin={{ vertical: "top", horizontal: "left" }}
        slotProps={{ paper: { sx: filterPopoverPaperSx } }}
      >
        {renderPanel()}
      </Popover>
    </Box>
  );
}
