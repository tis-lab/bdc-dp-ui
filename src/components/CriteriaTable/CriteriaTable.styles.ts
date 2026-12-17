import { Table, TableCell, styled } from "@mui/material";

/**
 * Fixed layout: columns take the header's widths, not their content's, so the
 * Include and Exclude tables line up whatever rows each one holds. Concept
 * gets whatever is left.
 */
const COLUMN_WIDTH = {
  concept: undefined,
  operator: 148,
  value: 220,
  unit: 128,
  actions: 88,
} as const;

const CONCEPT_MIN = 240;

export type Column = keyof typeof COLUMN_WIDTH;

export const CriteriaTableRoot = styled(Table)({
  tableLayout: "fixed",
  minWidth:
    CONCEPT_MIN +
    COLUMN_WIDTH.operator +
    COLUMN_WIDTH.value +
    COLUMN_WIDTH.unit +
    COLUMN_WIDTH.actions,
});

export const HeadCell = styled(TableCell, {
  shouldForwardProp: (prop) => prop !== "column",
})<{ column: Column }>(({ theme, column }) => ({
  ...theme.typography.overline,
  lineHeight: 1.5,
  color: theme.palette.text.secondary,
  whiteSpace: "nowrap",
  boxSizing: "border-box",
  width: COLUMN_WIDTH[column],
}));

export const ConceptCell = styled(TableCell)({
  overflowWrap: "break-word", // long concept names wrap instead of overflowing
});

export const OperatorCell = styled(TableCell)({});
export const ValueCell = styled(TableCell)({});
export const UnitCell = styled(TableCell)({ overflowWrap: "anywhere" });

/** "Present" / "Not present", with an optional icon beside it. */
export const Presence = styled("span")(({ theme }) => ({
  display: "inline-flex",
  alignItems: "center",
  gap: theme.spacing(0.75),
}));

/** Focusable so keyboard users can open its tooltip. */
export const NoValueFilterIcon = styled("span")(({ theme }) => ({
  display: "inline-flex",
  color: theme.palette.text.secondary,
  borderRadius: "50%",
  cursor: "help",
  "&:focus-visible": {
    outline: `2px solid ${theme.palette.primary.main}`,
    outlineOffset: 2,
  },
}));

export const ActionCell = styled(TableCell)(({ theme }) => ({
  whiteSpace: "nowrap",
  paddingLeft: 0,
  textAlign: "right",
  "& .MuiIconButton-root:hover, & .MuiIconButton-root.Mui-focusVisible": {
    color: theme.palette.error.main,
  },
}));

export const ClearSlot = styled("span", {
  shouldForwardProp: (prop) => prop !== "visible",
})<{ visible: boolean }>(({ visible }) => ({
  visibility: visible ? "visible" : "hidden",
}));
