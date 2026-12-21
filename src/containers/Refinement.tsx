import {
  PageColumn,
  PageContainer,
  PageLayout,
  PageOverview,
  PageSide,
} from "../components/PageContainer/PageContainer.styles";
import { useCallback, useId } from "react";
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
import { useNavigate } from "react-router";
import CohortBreadcrumbs from "../components/PageBreadcrumbs";
import CohortCriteria from "../components/CohortCriteria";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { useAuth } from "../contexts/AuthContext";
/**
 * For migrating to other environment, remove the above line and add this line:
 * import { useAuth } from "@nhlbi/bdcp-frontend";
 */

export default function Refinement() {
  const titleId = useId();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const {
    criteria,
    hasCriteria,
    remove,
    setMatch,
    refinements,
    setRefinement,
    filters,
    setFilters,
  } = useCriteria();
  const availableTotal = useAvailableParticipants();
  const debouncedRefinements = useDebouncedValue(refinements, 400);
  const filteredSummary = useCohortSummary(
    criteria,
    filters,
    debouncedRefinements,
  );

  const handleVisualize = useCallback(() => {
    navigate("../visualize");
  }, [navigate]);

  if (!hasCriteria) return <Navigate to="../build" replace />;

  return (
    <PageContainer>
      <CohortBreadcrumbs current="refine" />
      <PageHeader
        id={titleId}
        title="Refine Cohort"
        subtitle="Set operators and values for each criterion"
      />
      <PageLayout>
        <PageColumn>
          <CohortCriteria
            criteria={criteria}
            onRemove={remove}
            onMatchChange={setMatch}
            description="Review the criteria added in the previous step and set their values."
            showRefinement
            refinements={refinements}
            onRefinementChange={setRefinement}
            allowAnyMatch={isAuthenticated}
          />
          <AdditionalFilters value={filters} onChange={setFilters} />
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

          <Button
            variant="contained"
            fullWidth
            endIcon={<ArrowForward />}
            onClick={handleVisualize}
          >
            Continue to Visualizations
          </Button>
        </PageSide>
      </PageLayout>
    </PageContainer>
  );
}
