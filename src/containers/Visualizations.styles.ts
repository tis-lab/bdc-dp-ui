import { styled } from "@mui/material";

export const ChartGrid = styled("div")(({ theme }) => ({
  display: "grid",
  gap: theme.spacing(3),
  marginTop: theme.spacing(2),
  [theme.breakpoints.up("md")]: {
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  },
}));

export const FullWidth = styled("div")(({ theme }) => ({
  [theme.breakpoints.up("md")]: {
    gridColumn: "1 / -1",
  },
}));
