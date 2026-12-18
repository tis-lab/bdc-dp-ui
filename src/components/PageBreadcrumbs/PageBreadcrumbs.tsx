import { Link, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router";
import { NavigateNext } from "@mui/icons-material";
import { StyledBreadcrumbs } from "./PageBreadcrumbs.styles";

const STEPS = [
  { key: "home", label: "Cohort Builder", to: "." },
  { key: "build", label: "Build a Cohort", to: "build" },
  { key: "refine", label: "Refine Cohort", to: "refine" },
  { key: "visualize", label: "Visualize Cohort", to: "visualize" },
] as const;

export type CohortStep = Exclude<(typeof STEPS)[number]["key"], "home">;

interface Props {
  current: CohortStep;
}

export default function PageBreadcrumbs({ current }: Props) {
  const end = STEPS.findIndex((s) => s.key === current);
  const trail = STEPS.slice(0, end + 1);

  return (
    <StyledBreadcrumbs
      aria-label="breadcrumb"
      separator={<NavigateNext fontSize="small" />}
    >
      {trail.map((step, i) =>
        i === trail.length - 1 ? (
          <Typography key={step.key} color="text.primary" aria-current="page">
            {step.label}
          </Typography>
        ) : (
          <Link
            key={step.key}
            component={RouterLink}
            to={`../${step.to}`}
            underline="hover"
            color="inherit"
          >
            {step.label}
          </Link>
        ),
      )}
    </StyledBreadcrumbs>
  );
}
