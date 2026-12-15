import { styled } from "@mui/material";

export const Header = styled("div")(({ theme }) => ({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: theme.spacing(1),
  minHeight: 30,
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
  height: 240,
});

export const Legend = styled("ul")(({ theme }) => ({
  listStyle: "none",
  margin: 0,
  padding: 0,
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing(1),
}));

export const LegendItem = styled("li")(({ theme }) => ({
  ...theme.typography.body2,
  display: "flex",
  alignItems: "center",
  gap: theme.spacing(1),
  minWidth: 0,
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
  padding: 0,
  border: 0,
  background: "none",
  color: theme.palette.primary.main,
  cursor: "pointer",
  textAlign: "left",
  "&:hover": { textDecoration: "underline" },
}));
