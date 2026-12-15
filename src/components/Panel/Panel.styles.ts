import { styled } from "@mui/material";

export const Panel = styled("aside")(({ theme }) => ({
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing(1),
  padding: theme.spacing(2),
  border: `1px solid ${theme.palette.divider}`,
  borderRadius: theme.shape.borderRadius,
  backgroundColor: theme.palette.background.paper,
}));

/** A titled part of a panel, laid out like one but without its own border. */
export const PanelSection = styled("section")(({ theme }) => ({
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing(1),
}));

export const PanelTitle = styled("h2")(({ theme }) => ({
  ...theme.typography.overline,
  margin: 0,
}));

/** Card title for a chart panel. */
export const PanelHeading = styled("h2")(({ theme }) => ({
  ...theme.typography.subtitle1,
  fontWeight: theme.typography.fontWeightBold,
  margin: 0,
}));

/** How to read a chart, under a rule at the foot of its panel. */
export const PanelNote = styled("p")(({ theme }) => ({
  ...theme.typography.caption,
  display: "flex",
  alignItems: "flex-start",
  gap: theme.spacing(1),
  margin: theme.spacing(2, 0, 0),
  paddingTop: theme.spacing(1.5),
  borderTop: `1px solid ${theme.palette.divider}`,
  color: theme.palette.text.secondary,
}));
