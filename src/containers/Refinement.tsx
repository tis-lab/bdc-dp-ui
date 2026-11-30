import PageHeader from "../components/PageHeader";
import {
  PageColumn,
  PageContainer,
  PageLayout,
  PageSide,
} from "../components/PageContainer/PageContainer.styles";
import { useId } from "react";
import { Chip } from "@mui/material";

export default function Refinement() {
  const titleId = useId();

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
          <div>Additional Filters</div>
          <Chip label="+ Age" variant="outlined" />
        </PageColumn>

        <PageSide>
          {/* <Overview aria-label="Cohort overview">
              <CohortSnapshot
                filteredSummary={filteredSummary.data}
                availableTotal={availableTotal.data ?? null}
                isLoading={
                  availableTotal.isLoading || filteredSummary.isLoading
                }
                error={availableTotal.error ?? filteredSummary.error}
              />
              <Divider />
              <Demographics
                filteredSummary={filteredSummary.data}
                isLoading={filteredSummary.isLoading}
                error={filteredSummary.error}
              />
            </Overview>
            {hasCriteria && (
              <ButtonLayout>
                <Button
                  variant="contained"
                  fullWidth
                  endIcon={<ArrowForward />}
                  onClick={handleRefine}
                >
                  Continue to Visualization
                </Button>
              </ButtonLayout>
            )} */}
        </PageSide>
      </PageLayout>
    </PageContainer>
  );
}
