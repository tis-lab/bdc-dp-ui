import { styled } from "@mui/material";

export const ChartArea = styled("div")({
  height: 280,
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
