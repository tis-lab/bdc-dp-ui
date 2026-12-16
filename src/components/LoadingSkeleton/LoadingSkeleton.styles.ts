import { Skeleton, styled } from "@mui/material";

/** Lighter than the Skeleton default, to match the tinted empty states. */
export const MutedSkeleton = styled(Skeleton)(({ theme, variant }) => ({
  backgroundColor: theme.palette.action.hover,
  // A circle must keep its aspect ratio; in a flex column it would otherwise
  // shrink in height only and render as an oval.
  ...(variant === "circular" && { flexShrink: 0 }),
}));
