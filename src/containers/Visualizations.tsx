import { useId, useMemo } from "react";
import { Alert } from "@mui/material";
import { Navigate } from "react-router";
import ConceptDonut from "../components/ConceptDonut";
import EmptyState from "../components/EmptyState";
import { SkeletonRows } from "../components/LoadingSkeleton";
import MeasurementHistogram from "../components/MeasurementHistogram";
import CohortBreadcrumbs from "../components/PageBreadcrumbs";
import { PageContainer } from "../components/PageContainer/PageContainer.styles";
import PageHeader from "../components/PageHeader";
import { PanelTitle } from "../components/Panel/Panel.styles";
import { useCriteria } from "../contexts/CriteriaContext";
import { useVisualizationSummary } from "../hooks/useVisualizationSummary";
import { SUMMED_TOTALS_NOTE } from "../utils/summary";
import {
  cohortSize,
  measurementCharts,
  TOP_COUNT,
  topConditions,
  topProcedures,
} from "../utils/visualizations";
import {
  ChartGrid,
  Footnote,
  MeasurementGrid,
  MeasurementsPanel,
} from "./Visualizations.styles";

// ----------------------------------------------------------------------

export default function Visualizations() {
  const titleId = useId();
  const measurementsId = useId();
  const { criteria, hasCriteria } = useCriteria();
  const { data, isLoading, error } = useVisualizationSummary(criteria);

  const charts = useMemo(
    () =>
      data && {
        total: cohortSize(data),
        conditions: topConditions(data),
        procedures: topProcedures(data),
        measurements: measurementCharts(data),
      },
    [data],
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

      <Alert severity="info">
        Charts show sample data until cohort visualizations are available.
      </Alert>

      {error ? (
        <Alert severity="error">Couldn't load visualizations.</Alert>
      ) : isLoading ? (
        <SkeletonRows count={3} height={160} label="Loading visualizations" />
      ) : !charts ? (
        <EmptyState description="No visualizations are available for this cohort." />
      ) : (
        <ChartGrid>
          <ConceptDonut
            title={`Top ${TOP_COUNT} conditions`}
            noun="conditions"
            rows={charts.conditions}
            total={charts.total}
          />
          <ConceptDonut
            title={`Top ${TOP_COUNT} procedures`}
            noun="procedures"
            rows={charts.procedures}
            total={charts.total}
          />
          <MeasurementsPanel as="section" aria-labelledby={measurementsId}>
            <PanelTitle id={measurementsId}>Measurements</PanelTitle>
            {charts.measurements.length > 0 ? (
              <MeasurementGrid>
                {charts.measurements.map((chart) => (
                  <MeasurementHistogram key={chart.id} chart={chart} />
                ))}
              </MeasurementGrid>
            ) : (
              <EmptyState description="No data for this cohort." />
            )}
          </MeasurementsPanel>
        </ChartGrid>
      )}

      <Footnote>{SUMMED_TOTALS_NOTE}</Footnote>
    </PageContainer>
  );
}
