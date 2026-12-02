import {
  PageColumn,
  PageContainer,
  PageLayout,
  PageOverview,
  PageSide,
} from "../components/PageContainer/PageContainer.styles";
import { useId } from "react";
import AdditionalFilters from "../components/AdditionalFilters/AdditionalFilters";
import { ArrowForward } from "@mui/icons-material";
import { Button, Divider } from "@mui/material";
import PageHeader from "../components/PageHeader";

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
          <PageOverview aria-label="Cohort overview">
            {/* <CohortSnapshot
                filteredSummary={filteredSummary.data}
                availableTotal={availableTotal.data ?? null}
                isLoading={
                  availableTotal.isLoading || filteredSummary.isLoading
                }
                error={availableTotal.error ?? filteredSummary.error}
              /> */}
            <Divider />
            {/* <Demographics
                filteredSummary={filteredSummary.data}
                isLoading={filteredSummary.isLoading}
                error={filteredSummary.error}
              /> */}
          </PageOverview>

          <Button
            variant="contained"
            fullWidth
            endIcon={<ArrowForward />}
            // onClick={handleRefine}
          >
            Continue to Visualizations
          </Button>
        </PageSide>
      </PageLayout>
    </PageContainer>
  );
}
