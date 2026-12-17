import { styled, Typography } from "@mui/material";

export const LINE = 24; // label line = icon height
export const GAP = 6; // label → bar
export const BAR = 8;
export const ROW_GAP = 12; // bar → next label
export const ROW_HEIGHT = LINE + GAP + BAR + ROW_GAP; // 50
export const GRID_TOP = LINE + GAP + BAR / 2 - ROW_HEIGHT / 2; // 9

export const BarArea = styled("div", {
  shouldForwardProp: (prop) => prop !== "rows",
})<{ rows: number }>(({ rows }) => ({
  height: rows * ROW_HEIGHT,
}));

export const RowsWrap = styled("div")({
  display: "flex",
  flexDirection: "column", // gap 0: each row carries its own ROW_GAP
});

export const HiddenRow = styled("div")({
  display: "flex",
  flexDirection: "column",
  gap: GAP,
  paddingBottom: ROW_GAP, // replaces height: 48 — a 2-line label grows instead of overflowing
});

export const RowHead = styled("div")({
  minHeight: LINE,
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: 12,
});

export const Legend = styled("div")(({ theme }) => ({
  display: "grid",
  gridTemplateColumns: "auto minmax(0, 1fr)",
  columnGap: theme.spacing(1.5),
  rowGap: theme.spacing(1),
  alignItems: "center",
  justifyItems: "start",
  paddingTop: theme.spacing(2),
  borderTop: `1px solid ${theme.palette.divider}`,
}));

export const EmptyTrack = styled("div", {
  shouldForwardProp: (p) => p !== "tone",
})<{
  tone: "warning" | "neutral";
}>(({ tone }) => ({
  height: 8,
  flexShrink: 0,
  borderRadius: 4,
  boxSizing: "border-box",
  ...(tone === "warning"
    ? { border: "1px dashed #D9A066" }
    : {
        background:
          "repeating-linear-gradient(135deg, #EDEFF0 0 4px, #F7F8F8 4px 8px)",
      }),
}));

export const LegendNote = styled(Typography)(({ theme }) => ({
  ...theme.typography.caption,
  color: theme.palette.text.secondary,
  gridColumn: "1 / -1",
}));
