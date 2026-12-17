import { useId, useMemo } from "react";
import { Alert } from "@mui/material";
import { Navigate } from "react-router";
import ConceptDonut, { ConceptDonutSkeleton } from "../components/ConceptDonut";
import EmptyState from "../components/EmptyState";
import MeasurementRanges, {
  MeasurementRangesSkeleton,
} from "../components/MeasurementRanges";
import CohortBreadcrumbs from "../components/PageBreadcrumbs";
import { PageContainer } from "../components/PageContainer/PageContainer.styles";
import PageHeader from "../components/PageHeader";
import { useCriteria } from "../contexts/CriteriaContext";
import { useVisualizationSummary } from "../hooks/useVisualizationSummary";
import {
  cohortSize,
  measurementCharts,
  topConditions,
  topProcedures,
} from "../utils/visualizations";
import { ChartGrid, FullWidth } from "./Visualizations.styles";

// "Top 7 procedures": the count returned, up to TOP_COUNT
const topTitle = (count: number, noun: string) =>
  count > 0 ? `Top ${count} ${noun}` : `Top ${noun}`;

// ----------------------------------------------------------------------

export default function Visualizations() {
  const titleId = useId();
  const { criteria, hasCriteria, filters, refinements } = useCriteria();
  const { data, isLoading, error, onHold } = useVisualizationSummary(
    criteria,
    filters,
    refinements,
  );
  const total = data ? cohortSize(data) : null;

  const charts = useMemo(
    () =>
      data &&
      total !== null && {
        total,
        conditions: topConditions(data),
        procedures: topProcedures(data),
        measurements: measurementCharts(data),
      },
    [data, total],
  );

  if (!hasCriteria) return <Navigate to="../build" replace />;

  return (
    <PageContainer>
      <CohortBreadcrumbs current="visualize" />
      <PageHeader
        id={titleId}
        title="Visualize Cohort"
        subtitle="Conditions, procedures and measurements across the cohort"
      />

      {onHold ? (
        <EmptyState description="Finish or clear the value refinements to see charts for this cohort." />
      ) : error ? (
        <Alert severity="error">Couldn't load visualizations.</Alert>
      ) : isLoading ? (
        <ChartGrid role="progressbar" aria-label="Loading visualizations">
          <ConceptDonutSkeleton />
          <ConceptDonutSkeleton />
          <FullWidth>
            <MeasurementRangesSkeleton />
          </FullWidth>
        </ChartGrid>
      ) : !charts ? (
        <EmptyState
          description={
            data?.count_status === "BELOW_MIN_COUNT"
              ? "This cohort is below the reporting threshold, so charts aren't shown."
              : "No visualizations are available for this cohort."
          }
        />
      ) : (
        <ChartGrid>
          <ConceptDonut
            title={topTitle(charts.conditions.length, "conditions")}
            noun="conditions"
            rows={charts.conditions}
            total={charts.total}
          />
          <ConceptDonut
            title={topTitle(charts.procedures.length, "procedures")}
            noun="procedures"
            rows={charts.procedures}
            total={charts.total}
          />
          <FullWidth>
            <MeasurementRanges charts={charts.measurements} />
          </FullWidth>
        </ChartGrid>
      )}
    </PageContainer>
  );
}
