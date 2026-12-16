import { useCallback, useId, useState } from "react";
import { Button, Divider, Tab, Tabs } from "@mui/material";
import ConceptSearch from "../components/ConceptSearch";
import CohortSnapshot from "../components/CohortSnapshot";
import Demographics from "../components/Demographics";
import { useCohortSummary } from "../hooks/useCohortSummary";
import { useAvailableParticipants } from "../hooks/useAvailableParticipants";
import PageHeader from "../components/PageHeader/PageHeader";
import {
  PageColumn,
  PageContainer,
  PageLayout,
  PageOverview,
  PageSide,
} from "../components/PageContainer/PageContainer.styles";
import TabPanel, { tabProps } from "../components/TabPanel/TabPanel";
import { TabLayout } from "../components/Tab/Tab.styles";
import { ArrowForward } from "@mui/icons-material";
import { useNavigate } from "react-router";
import CohortCriteria from "../components/CohortCriteria";
import { useCriteria } from "../contexts/CriteriaContext";
import CohortBreadcrumbs from "../components/PageBreadcrumbs";

export default function CohortBuilder() {
  const titleId = useId();
  const tabId = useId();
  const navigate = useNavigate();
  const [tab, setTab] = useState("concept");
  const { criteria, hasCriteria, include, exclude, remove, setMatch } =
    useCriteria();

  const availableTotal = useAvailableParticipants();
  const filteredSummary = useCohortSummary(criteria);

  const handleRefine = useCallback(() => {
    navigate("../refine");
  }, [navigate]);

  return (
    <PageContainer>
      <CohortBreadcrumbs current="build" />
      <PageHeader
        id={titleId}
        title="Build a Cohort"
        subtitle="Search for concepts or start from an existing cohort definition"
      />
      <TabLayout>
        <Tabs
          value={tab}
          onChange={(_, v: string) => setTab(v)}
          aria-labelledby={titleId}
        >
          <Tab label="Search Concepts" {...tabProps(tabId, "concept")} />
        </Tabs>
      </TabLayout>
      <TabPanel tabId={tabId} value="concept" current={tab}>
        <PageLayout>
          <PageColumn>
            <ConceptSearch
              onInclude={include}
              onExclude={exclude}
              criteria={criteria}
              onRemove={remove}
            />
            <CohortCriteria
              criteria={criteria}
              onRemove={remove}
              onMatchChange={setMatch}
            />
          </PageColumn>

          <PageSide>
            <PageOverview
              aria-label="Cohort overview"
              aria-busy={filteredSummary.isPlaceholderData}
              sx={{
                opacity: filteredSummary.isPlaceholderData ? 0.6 : 1,
                transition: "opacity 150ms",
              }}
            >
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
            </PageOverview>
            {hasCriteria && (
              <Button
                variant="contained"
                fullWidth
                endIcon={<ArrowForward />}
                onClick={handleRefine}
              >
                Review & Refine Cohort
              </Button>
            )}
          </PageSide>
        </PageLayout>
      </TabPanel>
    </PageContainer>
  );
}
