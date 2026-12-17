import { TextField, Typography, styled } from "@mui/material";

/**
 * A number input that shares its cell's width and shrinks with it, instead of
 * overflowing into the next column; with "between", Min and Max split the
 * space evenly.
 */
export const NumberField = styled(TextField)({
  flex: "1 1 0",
  minWidth: 0,
  // Hide the browser's up/down arrows: they take ~20px from each narrow field.
  // Arrow keys still change the value.
  "& input[type=number]": { MozAppearance: "textfield" },
  "& input::-webkit-outer-spin-button, & input::-webkit-inner-spin-button": {
    WebkitAppearance: "none",
    margin: 0,
  },
});

/** The "and" between Min and Max; keeps its width when the fields shrink. */
export const RangeAnd = styled(Typography)({
  flexShrink: 0,
});
