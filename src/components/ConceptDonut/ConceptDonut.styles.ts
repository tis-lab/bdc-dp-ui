import { alpha, styled } from "@mui/material";

export const Header = styled("div")(({ theme }) => ({
  display: "flex",
  alignItems: "flex-start",
  justifyContent: "space-between",
  gap: theme.spacing(1),
}));

export const CardTitle = styled("h2")(({ theme }) => ({
  ...theme.typography.subtitle1,
  fontWeight: theme.typography.fontWeightBold,
  margin: 0,
}));

export const CardSubtitle = styled("p")(({ theme }) => ({
  ...theme.typography.body2,
  color: theme.palette.text.secondary,
  margin: 0,
}));

/** Pie and legend in two balanced columns; stacked on narrow screens. */
export const Layout = styled("div")(({ theme }) => ({
  display: "grid",
  gap: theme.spacing(2),
  alignItems: "center",
  [theme.breakpoints.up("sm")]: {
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  },
}));

export const ChartArea = styled("div")({
  height: 300,
});

export const Legend = styled("ul")(({ theme }) => ({
  listStyle: "none",
  margin: 0,
  padding: 0,
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing(1),
}));

/** Dimmed while another entry or slice is highlighted. */
export const LegendItem = styled("li", {
  shouldForwardProp: (prop) => prop !== "dimmed",
})<{ dimmed?: boolean }>(({ theme, dimmed }) => ({
  ...theme.typography.body2,
  display: "flex",
  alignItems: "center",
  gap: theme.spacing(1),
  minWidth: 0,
  opacity: dimmed ? 0.4 : 1,
  transition: theme.transitions.create("opacity", {
    duration: theme.transitions.duration.shortest,
  }),
}));

export const Swatch = styled("span", {
  shouldForwardProp: (prop) => prop !== "color",
})<{ color: string }>(({ color }) => ({
  flexShrink: 0,
  width: 10,
  height: 10,
  borderRadius: "50%",
  backgroundColor: color,
}));

export const LegendName = styled("span")({
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

/** The Other entry: drills into the items it groups. */
export const LegendButton = styled("button")(({ theme }) => ({
  ...theme.typography.body2,
  display: "inline-flex",
  alignItems: "center",
  gap: theme.spacing(0.25),
  padding: theme.spacing(0.25, 0.5, 0.25, 1),
  border: 0,
  borderRadius: theme.shape.borderRadius,
  backgroundColor: alpha(theme.palette.primary.main, 0.08),
  color: theme.palette.primary.main,
  fontWeight: theme.typography.fontWeightMedium,
  cursor: "pointer",
  "&:hover": { backgroundColor: alpha(theme.palette.primary.main, 0.16) },
  "&:focus-visible": {
    outline: `2px solid ${theme.palette.primary.main}`,
    outlineOffset: 2,
  },
}));

export const Note = styled("p")(({ theme }) => ({
  ...theme.typography.caption,
  display: "flex",
  alignItems: "flex-start",
  gap: theme.spacing(1),
  margin: theme.spacing(2, 0, 0),
  paddingTop: theme.spacing(1.5),
  borderTop: `1px solid ${theme.palette.divider}`,
  color: theme.palette.text.secondary,
}));
