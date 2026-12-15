import { styled } from "@mui/material";
import { Panel } from "../components/Panel/Panel.styles";

export const ChartGrid = styled("div")(({ theme }) => ({
  display: "grid",
  gap: theme.spacing(3),
  marginTop: theme.spacing(2),
  [theme.breakpoints.up("md")]: {
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  },
}));

export const MeasurementsPanel = styled(Panel)(({ theme }) => ({
  gap: theme.spacing(2),
  [theme.breakpoints.up("md")]: {
    gridColumn: "1 / -1",
  },
}));

export const Footnote = styled("p")(({ theme }) => ({
  ...theme.typography.caption,
  color: theme.palette.text.secondary,
  marginTop: theme.spacing(2),
  marginBottom: 0,
}));

export const MeasurementGrid = styled("div")(({ theme }) => ({
  display: "grid",
  gap: theme.spacing(3),
  [theme.breakpoints.up("sm")]: {
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  },
  [theme.breakpoints.up("lg")]: {
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
  },
}));
