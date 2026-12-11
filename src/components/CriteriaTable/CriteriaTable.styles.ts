import { TableCell, styled } from "@mui/material";

export const HeadCell = styled(TableCell)(({ theme }) => ({
  ...theme.typography.overline,
  lineHeight: 1.5,
  color: theme.palette.text.secondary,
  whiteSpace: "nowrap",
}));

export const ConceptCell = styled(TableCell)({
  minWidth: 180,
});

export const OperatorCell = styled(TableCell)({
  width: "12%",
  minWidth: 88,
});

export const ValueCell = styled(TableCell)({
  width: "22%",
  minWidth: 140,
});

export const UnitCell = styled(TableCell)({
  width: "16%",
  minWidth: 110,
});

export const ActionCell = styled(TableCell)(({ theme }) => ({
  whiteSpace: "nowrap",
  width: 1,
  paddingLeft: 0,
  "& .MuiIconButton-root:hover, & .MuiIconButton-root.Mui-focusVisible": {
    color: theme.palette.error.main,
  },
}));
