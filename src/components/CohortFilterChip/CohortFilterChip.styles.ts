import { Chip, styled } from "@mui/material";

type ChipStateProps = { isOpen: boolean; applied: boolean };

export const StyledChip = styled(Chip, {
  shouldForwardProp: (prop) => prop !== "isOpen" && prop !== "applied",
})<ChipStateProps>(({ theme, isOpen, applied }) => ({
  maxWidth: 320,
  backgroundColor: applied
    ? theme.palette.grey[100]
    : theme.palette.background.paper,
  borderColor: isOpen ? theme.palette.primary.main : theme.palette.grey[300],
  "&.MuiChip-clickable:hover, &.Mui-focusVisible": {
    backgroundColor: applied
      ? theme.palette.grey[200]
      : theme.palette.action.hover,
  },
  "& .MuiChip-label": {
    display: "flex",
    alignItems: "baseline",
    gap: theme.spacing(0.75),
    overflow: "hidden",
  },
}));

export const ChipTitle = styled("span")(({ theme }) => ({
  fontWeight: 600,
  color: theme.palette.text.primary,
}));

export const ChipValue = styled("span")(({ theme }) => ({
  color: theme.palette.text.secondary,
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
}));
