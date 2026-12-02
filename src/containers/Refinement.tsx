import {
  PageColumn,
  PageContainer,
  PageLayout,
  PageOverview,
  PageSide,
} from "../components/PageContainer/PageContainer.styles";
import { useId } from "react";
import AdditionalFilters from "../components/AdditionalFilters/AdditionalFilters";
import { Button, Divider } from "@mui/material";
import { ArrowForward } from "@mui/icons-material";
import CohortSnapshot from "../components/CohortSnapshot";
import Demographics from "../components/Demographics";
import { useCriteria } from "../contexts/CriteriaContext";
import { useAvailableParticipants } from "../hooks/useAvailableParticipants";
import { useCohortSummary } from "../hooks/useCohortSummary";
import { Navigate } from "react-router";
import PageHeader from "../components/PageHeader";

export default function Refinement() {
  const titleId = useId();

  const { criteria, hasCriteria } = useCriteria();
  const availableTotal = useAvailableParticipants();
  const filteredSummary = useCohortSummary(criteria);

  if (!hasCriteria) return <Navigate to="../build" replace />;

  return (
    <PageContainer>
      <PageHeader
        id={titleId}
        title="Refine Cohort"
        subtitle="Set operators and values for each criterion"
      />
      <PageLayout>
        <PageColumn>
          <div>Cohort Definition</div>
          <AdditionalFilters />
        </PageColumn>

        <PageSide>
          <PageOverview aria-label="Cohort overview">
            <CohortSnapshot
              filteredSummary={filteredSummary.data}
              availableTotal={availableTotal.data ?? null}
              isLoading={availableTotal.isLoading || filteredSummary.isLoading}
              error={availableTotal.error ?? filteredSummary.error}
            />
            <Divider />
            <Demographics
              filteredSummary={filteredSummary.data}
              isLoading={filteredSummary.isLoading}
              error={filteredSummary.error}
            />
          </PageOverview>

          <Button variant="contained" fullWidth endIcon={<ArrowForward />}>
            Continue to Visualizations
          </Button>
        </PageSide>
      </PageLayout>
    </PageContainer>
  );
}
