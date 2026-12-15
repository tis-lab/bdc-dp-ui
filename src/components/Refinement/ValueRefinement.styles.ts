export const NUMBER_FIELD_SX = {
  minWidth: 96,
  // Hide the browser's up/down arrows: they take ~20px from each narrow field.
  // Arrow keys still change the value.
  "& input[type=number]": { MozAppearance: "textfield" },
  "& input::-webkit-outer-spin-button, & input::-webkit-inner-spin-button": {
    WebkitAppearance: "none",
    margin: 0,
  },
};
