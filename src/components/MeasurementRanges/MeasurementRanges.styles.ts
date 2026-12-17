import { styled } from "@mui/material";

export const ChartArea = styled("div")({
  height: 560,
});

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

/** The chart's height, split evenly between the loading rows. */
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
