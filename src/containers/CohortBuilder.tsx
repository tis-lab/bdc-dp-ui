import { useCallback, useId, useState } from "react";
import { Box, Button, Divider, Tab, Tabs } from "@mui/material";
import ConceptSearch from "../components/ConceptSearch";
import CohortCriteria from "../components/CohortCriteria";
import CohortSnapshot from "../components/CohortSnapshot";
import Demographics from "../components/Demographics";
import {
  useCohortSummary,
  type Criteria,
  type CriteriaKind,
  type CriteriaMatch,
} from "../hooks/useCohortSummary";
import { useAvailableParticipants } from "../hooks/useAvailableParticipants";
import {
  getSearchItemKey,
  type SearchItem,
} from "../api/graphql/queries/resolveTerms";
import {
  ButtonLayout,
  CohortBuilderLayout,
  Column,
  Overview,
} from "./CohortBuilder.styles";
import PageHeader from "../components/PageHeader/PageHeader";
import { PageContainer } from "../components/PageContainer/PageContainer.styles";
import TabPanel, { tabProps } from "../components/TabPanel/TabPanel";
import { TabLayout } from "../components/Tab/Tab.styles";
import { ArrowForward } from "@mui/icons-material";
import { useNavigate } from "react-router";

// ----------------------------------------------------------------------

const without = (items: SearchItem[], item: SearchItem) =>
  items.filter((i) => getSearchItemKey(i) !== getSearchItemKey(item));

// An item is in at most one list, at most once
const addTo =
  (kind: CriteriaKind, item: SearchItem) =>
  (prev: Criteria): Criteria => ({
    ...prev,
    include: without(prev.include, item),
    exclude: without(prev.exclude, item),
    [kind]: [...without(prev[kind], item), item],
  });

export default function CohortBuilder() {
  const titleId = useId();
  const tabId = useId();
  const navigate = useNavigate();
  const [tab, setTab] = useState("concept");
  const [criteria, setCriteria] = useState<Criteria>({
    include: [],
    exclude: [],
    match: "all",
  });

  const availableTotal = useAvailableParticipants();
  const filteredSummary = useCohortSummary(criteria);
  const hasCriteria = criteria.include.length + criteria.exclude.length > 0;

  const handleInclude = useCallback(
    (item: SearchItem) => setCriteria(addTo("include", item)),
    [],
  );
  const handleExclude = useCallback(
    (item: SearchItem) => setCriteria(addTo("exclude", item)),
    [],
  );
  const remove = useCallback(
    (kind: CriteriaKind) => (item: SearchItem) =>
      setCriteria((prev) => ({ ...prev, [kind]: without(prev[kind], item) })),
    [],
  );
  const handleMatchChange = useCallback(
    (match: CriteriaMatch) => setCriteria((prev) => ({ ...prev, match })),
    [],
  );

  const handleRefine = useCallback(() => {
    navigate("../refine");
  }, [navigate]);

  return (
    <PageContainer>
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
          {/* <Tab
            label="Existing Definitions"
            {...tabProps(tabId, "definitions")}
          /> */}
        </Tabs>
      </TabLayout>
      <TabPanel tabId={tabId} value="concept" current={tab}>
        <CohortBuilderLayout>
          <Column>
            <ConceptSearch
              onInclude={handleInclude}
              onExclude={handleExclude}
              criteria={criteria}
              onRemove={remove}
            />
            <CohortCriteria
              criteria={criteria}
              onRemove={remove}
              onMatchChange={handleMatchChange}
            />
          </Column>

          <Box>
            <Overview aria-label="Cohort overview">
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
                  Review & Refine Cohort
                </Button>
              </ButtonLayout>
            )}
          </Box>
        </CohortBuilderLayout>
      </TabPanel>
    </PageContainer>
  );
}
