import PageHeader from "../components/PageHeader";
import {
  PageColumn,
  PageContainer,
  PageLayout,
  PageSide,
} from "../components/PageContainer/PageContainer.styles";
import { useId } from "react";
import AdditionalFilters from "../components/AdditionalFilters/AdditionalFilters";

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
          <AdditionalFilters />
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
