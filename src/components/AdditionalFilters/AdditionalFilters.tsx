import { Box, Popover, Stack, Typography } from "@mui/material";
import CohortFilterChip from "../CohortFilterChip";
import { MouseEvent, useState } from "react";
import { filterPopoverPaperSx } from "./AdditionalFilters.styles";
import { MultiFilterPanel, RangeFilterPanel } from "../CohortFilterPanel";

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
    options: ["Female", "Male"],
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
      "Multiple races",
    ],
  },
  {
    key: "ethnicity",
    kind: "multi",
    label: "Ethnicity",
    options: ["Hispanic or Latino", "Not Hispanic or Latino"],
  },
];

export default function AdditionalFilters() {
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

  const renderPanel = () => {
    if (!openDef) return null;
    if (openDef.kind === "range") {
      return <RangeFilterPanel def={openDef} onCancel={closePopover} />;
    }
    return <MultiFilterPanel def={openDef} onCancel={closePopover} />;
  };

  return (
    <Box>
      <Typography variant="overline">Additional Filters</Typography>
      <Stack direction="row" spacing={1}>
        {FILTER_DEFINITIONS.map((def) => (
          <CohortFilterChip
            key={def.key}
            label={`+ ${def.label}`}
            isOpen={openKey === def.key}
            onClick={openPopover(def.key)}
            aria-haspopup="dialog"
            aria-expanded={openKey === def.key}
          />
        ))}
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
