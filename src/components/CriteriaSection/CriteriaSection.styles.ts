import { Stack, styled } from "@mui/material";

export const CriteriaSectionRoot = styled("section")(({ theme }) => ({
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing(1),
  minWidth: 0,
}));

export const SectionHeader = styled("div")(({ theme }) => ({
  display: "flex",
  alignItems: "center",
  gap: theme.spacing(1),
}));

/** Framed group with a shaded header, for the refinement table. */
export const RefinementSectionRoot = styled("section")(({ theme }) => ({
  minWidth: 0,
  border: `1px solid ${theme.palette.divider}`,
  borderRadius: theme.shape.borderRadius,
  backgroundColor: theme.palette.background.paper,
  overflow: "hidden",
}));

export const RefinementSectionHeader = styled("div")(({ theme }) => ({
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing(1),
  padding: theme.spacing(1.5, 2),
  backgroundColor: theme.palette.grey[100],
  borderBottom: `1px solid ${theme.palette.divider}`,
}));

export const RefinementEmpty = styled("div")(({ theme }) => ({
  padding: theme.spacing(1.5, 2),
}));

export const CriteriaList = styled(Stack)(({ theme }) => ({
  width: "100%",
  "& .MuiIconButton-root:hover, & .MuiIconButton-root.Mui-focusVisible": {
    color: theme.palette.error.main,
  },
}));
