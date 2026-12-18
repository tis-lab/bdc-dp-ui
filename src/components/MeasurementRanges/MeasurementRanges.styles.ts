import { styled } from "@mui/material";

export const BAR_THICKNESS = 10;
// Each bar plus the 25% gap ECharts leaves before the next
const BAR_PITCH = BAR_THICKNESS * 1.25;
// Padding above and below each measurement's bars
const ROW_PADDING = 22;
// Room for the percentage axis
const AXIS_HEIGHT = 24;

/** Grows with the measurements and their ranges. */
export const ChartArea = styled("div", {
  shouldForwardProp: (prop) => prop !== "rows" && prop !== "bars",
})<{ rows: number; bars: number }>(({ rows, bars }) => ({
  height: rows * (bars * BAR_PITCH + ROW_PADDING) + AXIS_HEIGHT,
}));

/** Lower to higher values, read across the ramp. */
export const Scale = styled("div")(({ theme }) => ({
  ...theme.typography.caption,
  display: "flex",
  alignItems: "center",
  justifyContent: "flex-end",
  gap: theme.spacing(1),
  color: theme.palette.text.secondary,
}));

export const ScaleSteps = styled("span")({
  display: "flex",
  gap: 2,
});

export const ScaleStep = styled("span", {
  shouldForwardProp: (prop) => prop !== "color",
})<{ color: string }>(({ color }) => ({
  width: 16,
  height: 10,
  borderRadius: 2,
  backgroundColor: color,
}));

export const SkeletonArea = styled(ChartArea)({
  display: "flex",
  flexDirection: "column",
});

/** One measurement while loading: its label beside its bars. */
export const SkeletonRow = styled("div")(({ theme }) => ({
  flex: 1,
  display: "flex",
  alignItems: "center",
  gap: theme.spacing(2),
}));

export const SkeletonBars = styled("div")({
  flex: 1,
  display: "flex",
  flexDirection: "column",
  gap: 2,
});
