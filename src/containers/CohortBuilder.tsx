import { useCallback, useId, useState } from "react";
import { Alert, Button, Divider, Tab, Tabs, Tooltip } from "@mui/material";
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
import { useAuth } from "../contexts/AuthContext";
/**
 * For migrating to other environment, remove the above line and add this line:
 * import { useAuth } from "@nhlbi/bdcp-frontend";
 */

const ANON_MAX_INCLUDE = 2;

export default function CohortBuilder() {
  const titleId = useId();
  const tabId = useId();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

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
            {!isAuthenticated && (
              <Alert severity="info">
                You're browsing as a guest. Log in to unlock all cohort-building
                features and refine your cohort.
              </Alert>
            )}
            <ConceptSearch
              onInclude={include}
              onExclude={exclude}
              criteria={criteria}
              onRemove={remove}
              canExclude={isAuthenticated}
              maxInclude={isAuthenticated ? undefined : ANON_MAX_INCLUDE}
            />
            <CohortCriteria
              criteria={criteria}
              onRemove={remove}
              onMatchChange={setMatch}
              allowAnyMatch={isAuthenticated}
            />
          </PageColumn>

          <PageSide>
            <PageOverview aria-label="Cohort overview">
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
              <Tooltip
                title={isAuthenticated ? "" : "Log in to refine your cohort"}
              >
                <span>
                  <Button
                    variant="contained"
                    fullWidth
                    endIcon={<ArrowForward />}
                    onClick={handleRefine}
                    disabled={!isAuthenticated}
                  >
                    Review & Refine Cohort
                  </Button>
                </span>
              </Tooltip>
            )}
          </PageSide>
        </PageLayout>
      </TabPanel>
    </PageContainer>
  );
}
