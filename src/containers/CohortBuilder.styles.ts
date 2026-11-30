import { styled } from "@mui/material";
import { Panel } from "../components/Panel/Panel.styles";

// ----------------------------------------------------------------------

/** Snapshot and demographics share one panel, spaced like separate cards, and
 * sized to its content rather than the left column's height. */
export const Overview = styled(Panel)(({ theme }) => ({
  gap: theme.spacing(2),
  alignSelf: "start",
}));
