import { Box, styled } from "@mui/material";
import { Panel } from "../components/Panel/Panel.styles";

// ----------------------------------------------------------------------

export const CohortBuilderLayout = styled("div")(({ theme }) => ({
  display: "grid",
  gap: theme.spacing(3),
  [theme.breakpoints.up("md")]: {
    gridTemplateColumns: "minmax(0, 2fr) minmax(280px, 1fr)",
  },
}));

export const Column = styled("div")(({ theme }) => ({
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing(3),
  minWidth: 0,
}));

/** Snapshot and demographics share one panel, spaced like separate cards, and
 * sized to its content rather than the left column's height. */
export const Overview = styled(Panel)(({ theme }) => ({
  gap: theme.spacing(2),
  alignSelf: "start",
}));

export const ButtonLayout = styled(Box)(({ theme }) => ({
  display: "flex",
  justifyContent: "center",
  marginTop: theme.spacing(2),
}));
