import { Box, FormGroup, styled } from "@mui/material";

export const FilterPanel = styled(Box)(({ theme }) => ({
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing(2),
  padding: theme.spacing(2),
  width: 340,
}));

export const FilterActions = styled(Box)(({ theme }) => ({
  display: "flex",
  gap: theme.spacing(1),
  justifyContent: "space-between",
  alignItems: "center",
}));

export const RangeFieldGroup = styled(Box)(({ theme }) => ({
  display: "flex",
  gap: theme.spacing(1.5),
  alignItems: "flex-start",
}));

export const MultiFormGroup = styled(FormGroup)(({ theme }) => ({
  maxHeight: 300,
  overflowY: "auto",
  flexWrap: "nowrap",
}));
