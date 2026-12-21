import { Box, Container, styled } from "@mui/material";
import { Panel } from "../Panel/Panel.styles";

export const PageContainer = styled(Container)(({ theme }) => ({
  alignSelf: "center",
  paddingTop: theme.spacing(9),
  paddingBottom: theme.spacing(9),
}));

export const PageLayout = styled("div")(({ theme }) => ({
  display: "grid",
  gap: theme.spacing(3),
  [theme.breakpoints.up("md")]: {
    gridTemplateColumns: "minmax(0, 2fr) minmax(280px, 1fr)",
  },
  marginTop: theme.spacing(2),
}));

export const PageColumn = styled("div")(({ theme }) => ({
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing(3),
  minWidth: 0,
}));

export const PageSide = styled(Box)(({ theme }) => ({
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing(2),
}));

export const PageOverview = styled(Panel)(({ theme }) => ({
  gap: theme.spacing(2),
}));
