import { styled } from "@mui/material";

export type Tone = "warning" | "neutral";

const TONE_COLORS: Record<Tone, { bg: string; fg: string }> = {
  warning: { bg: "#FFF1E0", fg: "#8A4500" },
  neutral: { bg: "#EDEFF0", fg: "#3D4551" },
};

export const ICON_SIZE = 24;

export const IconBadge = styled("span", {
  shouldForwardProp: (prop) => prop !== "tone",
})<{ tone: Tone }>(({ tone }) => ({
  flexShrink: 0,
  width: ICON_SIZE,
  height: ICON_SIZE,
  borderRadius: "50%",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  backgroundColor: TONE_COLORS[tone].bg,
  color: TONE_COLORS[tone].fg,
  "& .MuiSvgIcon-root": { fontSize: 16 },
}));
