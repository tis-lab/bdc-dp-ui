import { Box, Popover, Stack, Typography } from "@mui/material";
import CohortFilterChip from "../CohortFilterChip";
import { MouseEvent, useState } from "react";
import { filterPopoverPaperSx } from "./AdditionalFilters.styles";
import { MultiFilterPanel, RangeFilterPanel } from "../CohortFilterPanel";
import { formatChipValue } from "../../utils/formatChipValue";
import {
  ETHNICITY_OPTIONS,
  labelsOf,
  RACE_OPTIONS,
  SEX_OPTIONS,
} from "../../constants/demographicOptions";
import {
  type FilterDef,
  type FilterKey,
  type FilterValue,
  type FilterValues,
  isMultiValue,
  isRangeValue,
} from "../../utils/filters";
import { ageRangeError } from "../../utils/filtersToSearch";

// static filter definitions, pending middleware to feed in options
const FILTER_DEFINITIONS: FilterDef[] = [
  {
    key: "age",
    kind: "range",
    label: "Age",
    unit: "years",
    lo: 0,
    hi: 90,
    minSpan: 10,
    integer: true,
    check: ageRangeError,
  },
  { key: "sex", kind: "multi", label: "Sex", options: labelsOf(SEX_OPTIONS) },
  {
    key: "race",
    kind: "multi",
    label: "Race",
    options: labelsOf(RACE_OPTIONS),
  },
  {
    key: "ethnicity",
    kind: "multi",
    label: "Ethnicity",
    options: labelsOf(ETHNICITY_OPTIONS),
  },
];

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
